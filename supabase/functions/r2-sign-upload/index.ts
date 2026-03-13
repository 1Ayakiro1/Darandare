import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// We don't need Supabase client here yet; JWT is validated by Supabase gateway.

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
/*  R2 signing via aws4fetch (SigV4 presigned URL)                    */
/* ================================================================== */

const R2_ACCESS_KEY_ID = Deno.env.get("R2_ACCESS_KEY_ID");
const R2_SECRET_ACCESS_KEY = Deno.env.get("R2_SECRET_ACCESS_KEY");
const R2_BUCKET_NAME = Deno.env.get("R2_BUCKET_NAME");
const R2_ENDPOINT = Deno.env.get("R2_ENDPOINT"); // e.g. https://<ACCOUNT_ID>.r2.cloudflarestorage.com
const R2_PUBLIC_URL = Deno.env.get("R2_PUBLIC_URL"); // e.g. https://pub-xxx.r2.dev

console.log("[r2-sign-upload] Environment variables:", {
  hasAccessKey: !!R2_ACCESS_KEY_ID,
  hasSecretKey: !!R2_SECRET_ACCESS_KEY,
  hasBucketName: !!R2_BUCKET_NAME,
  hasEndpoint: !!R2_ENDPOINT,
  hasPublicUrl: !!R2_PUBLIC_URL,
  endpoint: R2_ENDPOINT?.substring(0, 20) + "...",
  bucket: R2_BUCKET_NAME,
  publicUrl: R2_PUBLIC_URL?.substring(0, 20) + "..."
});

// Simple check for R2 configuration
if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_ENDPOINT) {
  console.warn(
    "[r2-sign-upload] R2 configuration is incomplete. Function will return 500 for upload requests.",
  );
}

// AWS client will be initialized lazily to avoid import issues
let awsClient: any = null;

async function getAwsClient() {
  if (!awsClient && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY) {
    try {
      const { AwsClient } = await import("https://deno.land/x/aws4fetch@0.0.2/mod.ts");
      awsClient = new AwsClient({
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
        service: "s3",
        region: "auto",
      });
      console.log("[r2-sign-upload] AWS client initialized successfully");
    } catch (error) {
      console.error("[r2-sign-upload] Failed to initialize AWS client:", error);
      throw error;
    }
  }
  return awsClient;
}

type UploadFolder = "avatars" | "covers" | "articles" | "blogs" | "blog-banners";

interface SignUploadRequest {
  folder?: UploadFolder;
  articleId?: string | number;
  blogId?: string;
  contentType?: string;
  size?: number;
  fileName?: string;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB — adjust as needed

function buildObjectKey(
  folder: UploadFolder,
  userId: string,
  body: SignUploadRequest,
): string {
  const now = Date.now();
  const randomPart = Math.random().toString(36).substring(7);
  const extension = body.fileName?.split(".").pop() || "bin";

  if (folder === "articles" && body.articleId) {
    return `${userId}/articles/${body.articleId}/${now}-${randomPart}.${extension}`;
  }

  if (folder === "blogs" && body.blogId) {
    return `blogs/${body.blogId}/${now}-${randomPart}.${extension}`;
  }

  return `${folder}/${userId}/${now}-${randomPart}.${extension}`;
}

/* ================================================================== */
/*  Main handler                                                       */
/* ================================================================== */

Deno.serve(async (req: Request) => {
  console.log("[r2-sign-upload] Request received:", {
    method: req.method,
    url: req.url,
    headers: Object.fromEntries(req.headers.entries())
  });

  if (req.method === "OPTIONS") {
    console.log("[r2-sign-upload] OPTIONS request - returning 204");
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (req.method !== "POST") {
    console.log("[r2-sign-upload] Method not allowed:", req.method);
    return errorResponse("Method not allowed", 405);
  }

  const client = await getAwsClient();
  if (!client || !R2_BUCKET_NAME || !R2_ENDPOINT) {
    console.log("[r2-sign-upload] R2 not configured:", {
      hasClient: !!client,
      hasBucketName: !!R2_BUCKET_NAME,
      hasEndpoint: !!R2_ENDPOINT,
    });
    return errorResponse(
      "R2 upload is not configured on the server. Missing R2 credentials.",
      500,
    );
  }

  try {
    // --- Extract and decode JWT ---
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    console.log("[r2-sign-upload] JWT token info:", {
      hasAuthHeader: !!authHeader,
      tokenLength: token.length,
      tokenPrefix: token.substring(0, 20) + "..."
    });
    
    if (!token) {
      console.log("[r2-sign-upload] Missing authorization token");
      return errorResponse("Missing authorization token", 401);
    }

    let userId: string;
    try {
      const payload = decodeJwtPayload(token);
      console.log("[r2-sign-upload] JWT payload decoded:", {
        hasSub: !!payload.sub,
        sub: payload.sub,
        email: payload.email,
        exp: payload.exp
      });
      userId = payload.sub as string;
      if (!userId) {
        console.log("[r2-sign-upload] Invalid token: missing sub");
        return errorResponse("Invalid token: missing sub", 401);
      }
    } catch (err) {
      console.log("[r2-sign-upload] JWT decode error:", err);
      return errorResponse("Invalid token", 401);
    }

    // --- Parse request body ---
    let body: SignUploadRequest;
    try {
      const bodyText = await req.text();
      console.log("[r2-sign-upload] Request body raw:", bodyText);
      body = JSON.parse(bodyText);
      console.log("[r2-sign-upload] Request body parsed:", {
        folder: body.folder,
        articleId: body.articleId,
        blogId: body.blogId,
        contentType: body.contentType,
        size: body.size,
        fileName: body.fileName,
      });
    } catch (err) {
      console.log("[r2-sign-upload] JSON parse error:", err);
      return errorResponse("Invalid JSON body", 400);
    }

    const folder = body.folder || "articles";
    console.log("[r2-sign-upload] Using folder:", folder);
    
    if (
      folder !== "avatars" &&
      folder !== "covers" &&
      folder !== "articles" &&
      folder !== "blogs" &&
      folder !== "blog-banners"
    ) {
      console.log("[r2-sign-upload] Invalid folder:", folder);
      return errorResponse("Invalid folder", 400);
    }

    if (folder === "articles" && !body.articleId) {
      console.log("[r2-sign-upload] articleId is required for articles folder, but not provided:", body.articleId);
      return errorResponse("articleId is required for articles folder", 400);
    }

    if (folder === "blogs" && !body.blogId) {
      console.log("[r2-sign-upload] blogId is required for blogs folder, but not provided:", body.blogId);
      return errorResponse("blogId is required for blogs folder", 400);
    }

    if (body.size != null && body.size > MAX_UPLOAD_BYTES) {
      console.log("[r2-sign-upload] File too large:", body.size, "max:", MAX_UPLOAD_BYTES);
      return errorResponse(
        `File too large. Max allowed size is ${MAX_UPLOAD_BYTES} bytes`,
        413,
      );
    }

    const objectKey = buildObjectKey(folder, userId, body);
    console.log("[r2-sign-upload] Generated object key:", objectKey);
    
    const baseEndpoint = R2_ENDPOINT.replace(/\/$/, "");
    const s3Url = `${baseEndpoint}/${R2_BUCKET_NAME}/${objectKey}`;
    console.log("[r2-sign-upload] S3 URL:", s3Url);

    const contentType = body.contentType || "application/octet-stream";

    // Generate signed URL for PUT request
    const signed = await client.sign(s3Url, {
      method: "PUT",
      headers: {
        "content-type": contentType,
      },
      // Place signature in query string so browser doesn't need Authorization header.
      signQuery: true,
    });

    const uploadUrl = signed.url;
    const uploadHeaders: Record<string, string> = {
      "Content-Type": contentType,
    };
    const publicBase = R2_PUBLIC_URL ? R2_PUBLIC_URL.replace(/\/$/, "") : null;
    const publicUrl = publicBase ? `${publicBase}/${objectKey}` : null;

    console.log("[r2-sign-upload] Success:", {
      uploadUrl: uploadUrl.substring(0, 100) + "...",
      objectKey,
      publicUrl,
      contentType
    });

    return json({
      uploadUrl,
      method: "PUT",
      headers: uploadHeaders,
      objectKey,
      publicUrl,
    });
  } catch (err) {
    console.error("[r2-sign-upload] Unhandled error:", err);
    return errorResponse("Internal server error", 500);
  }
});

