import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

/* ================================================================== */
/*  CORS helpers                                                       */
/* ================================================================== */
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
/*  JWT decode                                                         */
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
/*  Admin Supabase client                                              */
/* ================================================================== */
function getAdminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/* ================================================================== */
/*  Admin authorization check                                          */
/* ================================================================== */
const ADMIN_ROLES = ["owner", "main_admin", "admin", "super_admin"];

// Hardcoded admin UUIDs as fallback (mirrors frontend config/admins.ts)
const ADMIN_UUIDS: Record<string, string> = {
  "018eeeb8-80d5-40c7-b8da-a9998d58679f": "owner", // Ayakiro
  "e5462812-787f-41df-bf24-15953a0feb16": "main_admin", // Юккоан
  "ab3d05e1-45e0-4191-9aa0-22a24ecf0806": "admin", // Thaelen
};

async function verifyAdmin(
  userId: string,
  adminClient: ReturnType<typeof getAdminClient>
): Promise<boolean> {
  // Check hardcoded UUIDs first
  const hardcodedRole = ADMIN_UUIDS[userId];
  if (
    hardcodedRole &&
    ["owner", "main_admin", "admin", "super_admin"].includes(hardcodedRole)
  ) {
    return true;
  }

  // Check database role
  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profile && ADMIN_ROLES.includes(profile.role)) {
    return true;
  }

  return false;
}

/* ================================================================== */
/*  Main handler                                                       */
/* ================================================================== */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    // --- Auth ---
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return errorResponse("Missing authorization token", 401);

    let adminUserId: string;
    try {
      const payload = decodeJwtPayload(token);
      adminUserId = payload.sub as string;
      if (!adminUserId)
        return errorResponse("Invalid token: missing sub", 401);
    } catch {
      return errorResponse("Invalid token", 401);
    }

    const adminClient = getAdminClient();

    // --- Verify admin role ---
    const isAdmin = await verifyAdmin(adminUserId, adminClient);
    if (!isAdmin) {
      console.warn(
        `Admin access denied for user ${adminUserId}`
      );
      return errorResponse("Forbidden: admin access required", 403);
    }

    // --- Rate limiting: 60 requests per minute for admin ---
    const { data: rateLimitOk } = await adminClient.rpc("rate_limit_check", {
      p_key: `admin_sub:${adminUserId}`,
      p_max_requests: 60,
      p_window_seconds: 60,
    });

    if (rateLimitOk === false) {
      return errorResponse("Too many requests", 429);
    }

    const url = new URL(req.url);

    // ============================================================
    //  GET: List subscriptions
    // ============================================================
    if (req.method === "GET") {
      const page = parseInt(url.searchParams.get("page") || "1", 10);
      const limit = Math.min(
        parseInt(url.searchParams.get("limit") || "20", 10),
        100
      );
      const search = url.searchParams.get("search") || "";
      const offset = (page - 1) * limit;

      // Build query — join subscriptions with profiles for username
      let query = adminClient
        .from("subscriptions")
        .select(
          `
          id, user_id, plan, billing_period, status,
          current_period_start, current_period_end,
          cancel_at_period_end, created_at, updated_at, source,
          profiles!inner(username, avatar_url, role)
        `,
          { count: "exact" }
        )
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      // Search by username if provided
      if (search) {
        query = query.ilike("profiles.username", `%${search}%`);
      }

      const { data: subscriptions, count, error } = await query;

      if (error) {
        console.error("Failed to list subscriptions:", error);
        return errorResponse("Failed to list subscriptions", 500);
      }

      return json({
        subscriptions: subscriptions || [],
        total: count || 0,
        page,
        limit,
      });
    }

    // ============================================================
    //  POST: Admin actions
    // ============================================================
    if (req.method === "POST") {
      let body: {
        action?: string;
        user_id?: string;
        subscription_id?: string;
        days?: number;
      };
      try {
        body = await req.json();
      } catch {
        return errorResponse("Invalid JSON body", 400);
      }

      const { action, subscription_id } = body;
      const targetUserId = body.user_id;

      if (!action) return errorResponse("Missing action", 400);
      if (!subscription_id && !targetUserId) {
        return errorResponse(
          "Missing subscription_id or user_id",
          400
        );
      }

      // Find subscription
      let subQuery = adminClient
        .from("subscriptions")
        .select("id, user_id, status, current_period_end, billing_period");

      if (subscription_id) {
        subQuery = subQuery.eq("id", subscription_id);
      } else if (targetUserId) {
        subQuery = subQuery.eq("user_id", targetUserId);
      }

      const { data: sub } = await subQuery.maybeSingle();

      if (!sub) {
        return errorResponse("Subscription not found", 404);
      }

      // --- EXTEND ---
      if (action === "extend") {
        const days = body.days;
        if (!days || days < 1 || days > 365) {
          return errorResponse(
            "Invalid days: must be between 1 and 365",
            400
          );
        }

        const currentEnd = new Date(sub.current_period_end);
        const now = new Date();
        const baseDate = currentEnd > now ? currentEnd : now;
        const newEnd = new Date(baseDate);
        newEnd.setDate(newEnd.getDate() + days);

        const { error: updateError } = await adminClient
          .from("subscriptions")
          .update({
            status: "active",
            current_period_end: newEnd.toISOString(),
          })
          .eq("id", sub.id);

        if (updateError) {
          return errorResponse("Failed to extend subscription", 500);
        }

        await adminClient.from("subscription_audit_logs").insert({
          user_id: sub.user_id,
          subscription_id: sub.id,
          action: "admin_extended",
          actor_type: "admin",
          actor_id: adminUserId,
          details: {
            days,
            previous_end: sub.current_period_end,
            new_end: newEnd.toISOString(),
          },
        });

        return json({
          status: "ok",
          action: "extended",
          new_period_end: newEnd.toISOString(),
        });
      }

      // --- CANCEL ---
      if (action === "cancel") {
        const { error: updateError } = await adminClient
          .from("subscriptions")
          .update({ cancel_at_period_end: true })
          .eq("id", sub.id);

        if (updateError) {
          return errorResponse("Failed to cancel subscription", 500);
        }

        await adminClient.from("subscription_audit_logs").insert({
          user_id: sub.user_id,
          subscription_id: sub.id,
          action: "admin_cancelled",
          actor_type: "admin",
          actor_id: adminUserId,
          details: { cancel_at_period_end: true },
        });

        return json({ status: "ok", action: "cancelled" });
      }

      // --- EXPIRE (force) ---
      if (action === "expire") {
        const { error: updateError } = await adminClient
          .from("subscriptions")
          .update({ status: "expired" })
          .eq("id", sub.id);

        if (updateError) {
          return errorResponse("Failed to expire subscription", 500);
        }

        await adminClient.from("subscription_audit_logs").insert({
          user_id: sub.user_id,
          subscription_id: sub.id,
          action: "admin_expired",
          actor_type: "admin",
          actor_id: adminUserId,
          details: {
            previous_status: sub.status,
            forced: true,
          },
        });

        return json({ status: "ok", action: "expired" });
      }

      return errorResponse(
        "Invalid action. Use 'extend', 'cancel', or 'expire'.",
        400
      );
    }

    return errorResponse("Method not allowed", 405);
  } catch (err) {
    console.error("Unhandled admin error:", err);
    return errorResponse("Internal server error", 500);
  }
});
