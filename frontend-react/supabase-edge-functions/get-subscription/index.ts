import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

/* ================================================================== */
/*  CORS helpers — configurable origin                                 */
/* ================================================================== */
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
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
/*  JWT decode (payload only — verification done by Supabase gateway)  */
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
/*  Period calculation (for fallback verification)                     */
/* ================================================================== */
type BillingPeriod = "month" | "quarter" | "year";

// Fixed day periods (not calendar months) for predictable billing
const PERIOD_DAYS: Record<BillingPeriod, number> = {
  month: 30,
  quarter: 90,
  year: 365,
};

function calculatePeriodEnd(from: Date, period: BillingPeriod): Date {
  const end = new Date(from);
  end.setDate(end.getDate() + PERIOD_DAYS[period]);
  return end;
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
/*  Fallback: verify payment via YooKassa API                          */
/* ================================================================== */
async function verifyPaymentViaYooKassa(
  paymentDbId: string,
  userId: string,
  adminClient: ReturnType<typeof getAdminClient>
): Promise<{ verified: boolean; error?: string }> {
  // Find the payment in our DB
  const { data: payment } = await adminClient
    .from("payments")
    .select("id, yookassa_payment_id, status, billing_period, user_id")
    .eq("id", paymentDbId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!payment) {
    return { verified: false, error: "Payment not found" };
  }

  // Already processed
  if (payment.status === "succeeded") {
    return { verified: true };
  }

  // Only check pending payments
  if (payment.status !== "pending") {
    return { verified: false, error: `Payment status: ${payment.status}` };
  }

  // No YooKassa ID yet — cannot verify
  if (!payment.yookassa_payment_id) {
    return { verified: false, error: "Payment not yet sent to YooKassa" };
  }

  // Check with YooKassa API
  const shopId = Deno.env.get("YOOKASSA_SHOP_ID");
  const secretKey = Deno.env.get("YOOKASSA_SECRET_KEY");

  if (!shopId || !secretKey) {
    return { verified: false, error: "YooKassa credentials not configured" };
  }

  try {
    const response = await fetch(
      `https://api.yookassa.ru/v3/payments/${payment.yookassa_payment_id}`,
      {
        headers: {
          Authorization: "Basic " + btoa(`${shopId}:${secretKey}`),
        },
      }
    );

    if (!response.ok) {
      return { verified: false, error: `YooKassa API: ${response.status}` };
    }

    const ykPayment = await response.json();

    if (ykPayment.status === "succeeded") {
      // Payment succeeded but webhook didn't arrive — process it now
      console.log(
        `Fallback verification: payment ${paymentDbId} succeeded in YooKassa`
      );

      // Update payment status
      await adminClient
        .from("payments")
        .update({
          status: "succeeded",
          metadata: ykPayment,
        })
        .eq("id", paymentDbId);

      // Activate/renew subscription
      const billingPeriod = payment.billing_period as BillingPeriod;
      const now = new Date();

      const { data: existingSub } = await adminClient
        .from("subscriptions")
        .select("id, current_period_end, status")
        .eq("user_id", userId)
        .maybeSingle();

      let periodStart = now;
      if (
        existingSub?.status === "active" &&
        new Date(existingSub.current_period_end) > now
      ) {
        periodStart = new Date(existingSub.current_period_end);
      }

      const periodEnd = calculatePeriodEnd(periodStart, billingPeriod);

      if (existingSub) {
        await adminClient
          .from("subscriptions")
          .update({
            plan: "voyager",
            billing_period: billingPeriod,
            status: "active",
            current_period_start: periodStart.toISOString(),
            current_period_end: periodEnd.toISOString(),
            cancel_at_period_end: false,
          })
          .eq("id", existingSub.id);

        await adminClient
          .from("payments")
          .update({ subscription_id: existingSub.id })
          .eq("id", paymentDbId);
      } else {
        const { data: newSub } = await adminClient
          .from("subscriptions")
          .insert({
            user_id: userId,
            plan: "voyager",
            billing_period: billingPeriod,
            status: "active",
            current_period_start: periodStart.toISOString(),
            current_period_end: periodEnd.toISOString(),
          })
          .select("id")
          .single();

        if (newSub) {
          await adminClient
            .from("payments")
            .update({ subscription_id: newSub.id })
            .eq("id", paymentDbId);
        }
      }

      // Audit log
      await adminClient.from("subscription_audit_logs").insert({
        user_id: userId,
        subscription_id: existingSub?.id || null,
        action: "activated",
        actor_type: "system",
        actor_id: "fallback_verification",
        details: {
          payment_id: paymentDbId,
          yookassa_payment_id: payment.yookassa_payment_id,
          billing_period: billingPeriod,
          note: "Activated via fallback YooKassa API check (webhook not received)",
        },
      });

      return { verified: true };
    }

    if (ykPayment.status === "canceled") {
      await adminClient
        .from("payments")
        .update({ status: "canceled", metadata: ykPayment })
        .eq("id", paymentDbId);
      return { verified: false, error: "Payment was canceled" };
    }

    // Still pending at YooKassa
    return { verified: false, error: `YooKassa status: ${ykPayment.status}` };
  } catch (err) {
    console.error("Fallback verification error:", err);
    return { verified: false, error: "Failed to verify with YooKassa" };
  }
}

/* ================================================================== */
/*  Main handler                                                       */
/* ================================================================== */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders() });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    // --- Extract and decode JWT ---
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return errorResponse("Missing authorization token", 401);

    let userId: string;
    try {
      const payload = decodeJwtPayload(token);
      userId = payload.sub as string;
      if (!userId) return errorResponse("Invalid token: missing sub", 401);
    } catch {
      return errorResponse("Invalid token", 401);
    }

    const adminClient = getAdminClient();

    // --- Rate limiting ---
    const rateLimitKey =
      req.method === "POST"
        ? `sub_action:${userId}`
        : `sub_get:${userId}`;
    const maxRequests = req.method === "POST" ? 10 : 30;
    const windowSeconds = 60;

    const { data: rateLimitOk } = await adminClient.rpc("rate_limit_check", {
      p_key: rateLimitKey,
      p_max_requests: maxRequests,
      p_window_seconds: windowSeconds,
    });

    if (rateLimitOk === false) {
      return errorResponse("Too many requests. Try again later.", 429);
    }

    // --- Handle POST for cancel/reactivate ---
    if (req.method === "POST") {
      let body: { action?: string };
      try {
        body = await req.json();
      } catch {
        return errorResponse("Invalid JSON body", 400);
      }

      if (body.action === "cancel") {
        const { error } = await adminClient
          .from("subscriptions")
          .update({ cancel_at_period_end: true })
          .eq("user_id", userId)
          .eq("status", "active");

        if (error) {
          console.error("Failed to cancel subscription:", error);
          return errorResponse("Failed to cancel subscription", 500);
        }

        // Get subscription for audit log
        const { data: sub } = await adminClient
          .from("subscriptions")
          .select("id")
          .eq("user_id", userId)
          .maybeSingle();

        await adminClient.from("subscription_audit_logs").insert({
          user_id: userId,
          subscription_id: sub?.id || null,
          action: "cancelled",
          actor_type: "user",
          actor_id: userId,
          details: { cancel_at_period_end: true },
        });

        return json({ status: "ok", cancel_at_period_end: true });
      }

      if (body.action === "reactivate") {
        const { error } = await adminClient
          .from("subscriptions")
          .update({ cancel_at_period_end: false })
          .eq("user_id", userId)
          .eq("status", "active");

        if (error) {
          console.error("Failed to reactivate subscription:", error);
          return errorResponse("Failed to reactivate subscription", 500);
        }

        const { data: sub } = await adminClient
          .from("subscriptions")
          .select("id")
          .eq("user_id", userId)
          .maybeSingle();

        await adminClient.from("subscription_audit_logs").insert({
          user_id: userId,
          subscription_id: sub?.id || null,
          action: "reactivated",
          actor_type: "user",
          actor_id: userId,
          details: { cancel_at_period_end: false },
        });

        return json({ status: "ok", cancel_at_period_end: false });
      }

      return errorResponse(
        "Invalid action. Use 'cancel' or 'reactivate'.",
        400
      );
    }

    // --- GET: Fetch subscription and payments ---
    const url = new URL(req.url);
    const verifyPaymentId = url.searchParams.get("verify_payment");

    // Fallback payment verification
    if (verifyPaymentId) {
      const result = await verifyPaymentViaYooKassa(
        verifyPaymentId,
        userId,
        adminClient
      );
      if (!result.verified) {
        console.log(
          `Fallback verification for ${verifyPaymentId}: ${result.error}`
        );
      }
      // Continue to return subscription data regardless
    }

    // Fetch subscription
    const { data: subscription, error: subError } = await adminClient
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (subError) {
      console.error("Failed to fetch subscription:", subError);
      return errorResponse("Failed to fetch subscription", 500);
    }

    // Auto-expire if past current_period_end
    if (
      subscription &&
      subscription.status === "active" &&
      new Date(subscription.current_period_end) <= new Date()
    ) {
      await adminClient
        .from("subscriptions")
        .update({ status: "expired" })
        .eq("id", subscription.id);

      await adminClient.from("subscription_audit_logs").insert({
        user_id: userId,
        subscription_id: subscription.id,
        action: "expired",
        actor_type: "system",
        details: { reason: "period_ended", expired_at: new Date().toISOString() },
      });

      subscription.status = "expired";
    }

    // Fetch last 12 payments
    const { data: payments, error: paymentsError } = await adminClient
      .from("payments")
      .select(
        "id, amount, currency, status, billing_period, description, created_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(12);

    if (paymentsError) {
      console.error("Failed to fetch payments:", paymentsError);
      return errorResponse("Failed to fetch payments", 500);
    }

    return json({
      subscription: subscription
        ? {
            id: subscription.id,
            user_id: subscription.user_id,
            plan: subscription.plan,
            billing_period: subscription.billing_period,
            status: subscription.status,
            current_period_start: subscription.current_period_start,
            current_period_end: subscription.current_period_end,
            cancel_at_period_end: subscription.cancel_at_period_end,
            created_at: subscription.created_at,
          }
        : null,
      payments: payments || [],
    });
  } catch (err) {
    console.error("Unhandled error:", err);
    return errorResponse("Internal server error", 500);
  }
});
