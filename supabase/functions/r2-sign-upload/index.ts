import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { AwsClient } from "https://esm.sh/aws4fetch@1.0.17";

/* ================================================================== */
/*  CORS helpers — configurable origin                                */
/* ================================================================== */

const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status = 400) {
  return json({ error: message }, status);
}

/* ================================================================== */
/*  JWT decode (payload only — verification done by Supabase gateway) */
/* ================================================================== */

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWT");
  const payload = parts[1];
  const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
  const decoded = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(decoded);
}

/* ================================================================== */
/*  R2 configuration                                                    */
/* ================================================================== */

const R2_ACCESS_KEY_ID = Deno.env.get("R2_ACCESS_KEY_ID");
const R2_SECRET_ACCESS_KEY = Deno.env.get("R2_SECRET_ACCESS_KEY");
const R2_BUCKET_NAME = Deno.env.get("R2_BUCKET_NAME");
const R2_ENDPOINT = Deno.env.get("R2_ENDPOINT");
const R2_PUBLIC_URL = Deno.env.get("R2_PUBLIC_URL");

console.log("[r2-sign-upload] Environment variables check:", {
  hasAccessKey: !!R2_ACCESS_KEY_ID,
  hasSecretKey: !!R2_SECRET_ACCESS_KEY,
  hasBucketName: !!R2_BUCKET_NAME,
  hasEndpoint: !!R2_ENDPOINT,
  accessKeyPrefix: R2_ACCESS_KEY_ID?.substring(0, 8) + "...",
  endpointPrefix: R2_ENDPOINT?.substring(0, 20) + "...",
  publicUrl: R2_PUBLIC_URL?.substring(0, 20) + "..."
});

if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_ENDPOINT) {
  console.warn(
    "[r2-sign-upload] R2 configuration is incomplete. Function will return 500 for upload requests.",
  );
}

const awsClient = new AwsClient({
  accessKeyId: R2_ACCESS_KEY_ID!,
  secretAccessKey: R2_SECRET_ACCESS_KEY!,
  region: "auto",
  service: "s3",
});

type UploadFolder = "avatars" | "covers" | "articles" | "blogs" | "blog-banners" | "profile-ads";

interface UploadMeta {
  folder?: UploadFolder;
  articleId?: string;
  blogId?: string;
  contentType?: string;
  size?: number;
  fileName?: string;
  deleteOld?: boolean;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function buildObjectKey(
  folder: UploadFolder,
  userId: string,
  meta: UploadMeta,
): string {
  const now = Date.now();
  const randomPart = Math.random().toString(36).substring(7);
  const extension = meta.fileName?.split(".").pop() || "bin";

  if (folder === "articles" && meta.articleId) {
    return `${userId}/articles/${meta.articleId}/${now}-${randomPart}.${extension}`;
  }

  if (folder === "blogs" && meta.blogId) {
    return `blogs/${meta.blogId}/${now}-${randomPart}.${extension}`;
  }

  return `${folder}/${userId}/${now}-${randomPart}.${extension}`;
}

/* ================================================================== */
/*  Main handler — accepts FormData with file + metadata              */
/*  Uploads to R2 server-side (no CORS issues for browser)            */
/* ================================================================== */

Deno.serve(async (req: Request) => {
  console.log("[r2-sign-upload] Request received:", {
    method: req.method,
    contentType: req.headers.get("content-type"),
  });

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_ENDPOINT) {
    return errorResponse(
      "R2 upload is not configured on the server. Missing R2 credentials.",
      500,
    );
  }

  try {
    // --- Extract and decode JWT ---
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");

    if (!token) {
      return errorResponse("Missing authorization token", 401);
    }

    let userId: string;
    try {
      const payload = decodeJwtPayload(token);
      userId = payload.sub as string;
      if (!userId) {
        return errorResponse("Invalid token: missing sub", 401);
      }
    } catch (err) {
      return errorResponse("Invalid token", 401);
    }

    // --- Parse FormData ---
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const metaStr = formData.get("meta") as string | null;

    if (!file) {
      return errorResponse("Missing file in FormData", 400);
    }

    let meta: UploadMeta = {};
    if (metaStr) {
      try {
        meta = JSON.parse(metaStr);
      } catch {
        return errorResponse("Invalid meta JSON", 400);
      }
    }

    const folder = meta.folder || "articles";

    if (
      folder !== "avatars" &&
      folder !== "covers" &&
      folder !== "articles" &&
      folder !== "blogs" &&
      folder !== "blog-banners" &&
      folder !== "profile-ads"
    ) {
      return errorResponse("Invalid folder", 400);
    }

    if (folder === "articles" && !meta.articleId) {
      return errorResponse("articleId is required for articles folder", 400);
    }

    if (folder === "blogs" && !meta.blogId) {
      return errorResponse("blogId is required for blogs folder", 400);
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return errorResponse(
        `File too large. Max allowed size is ${MAX_UPLOAD_BYTES} bytes`,
        413,
      );
    }

    const objectKey = buildObjectKey(folder, userId, { ...meta, fileName: meta.fileName || file.name });
    const contentType = meta.contentType || file.type || "application/octet-stream";

    console.log("[r2-sign-upload] Uploading to R2:", {
      objectKey,
      contentType,
      fileSize: file.size,
      folder,
    });

    // --- Upload to R2 server-side using aws4fetch signed PUT ---
    const baseEndpoint = R2_ENDPOINT.replace(/\/$/, "");
    const s3Url = `${baseEndpoint}/${R2_BUCKET_NAME}/${objectKey}`;

    const fileBuffer = await file.arrayBuffer();

    const signedReq = await awsClient.sign(
      new Request(s3Url, {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(fileBuffer.byteLength),
        },
        body: fileBuffer,
      }),
      { aws: { signQuery: false } },
    );

    const putResponse = await fetch(signedReq);

    if (!putResponse.ok) {
      const text = await putResponse.text().catch(() => "");
      console.error("[r2-sign-upload] R2 PUT failed:", {
        status: putResponse.status,
        statusText: putResponse.statusText,
        body: text,
      });
      return errorResponse(
        `Failed to upload to R2: ${putResponse.status} ${putResponse.statusText}`,
        502,
      );
    }

    const publicBase = R2_PUBLIC_URL ? R2_PUBLIC_URL.replace(/\/$/, "") : null;
    const publicUrl = publicBase ? `${publicBase}/${objectKey}` : null;

    console.log("[r2-sign-upload] Upload successful:", {
      objectKey,
      publicUrl,
    });

    return json({
      publicUrl,
      objectKey,
      expiresIn: 3600,
    });
  } catch (err) {
    console.error("[r2-sign-upload] Unhandled error:", err);
    return errorResponse("Internal server error", 500);
  }
});
