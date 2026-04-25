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
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });
}

/* ================================================================== */
/*  Admin Supabase client (singleton per request)                      */
/* ================================================================== */
function getAdminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/* ================================================================== */
/*  Main handler — receives Platega callback/webhook                   */
/*                                                                     */
/*  Platega sends:                                                     */
/*  Headers: X-MerchantId, X-Secret                                    */
/*  Body: { id, amount, currency, status, paymentMethod, payload }     */
/*  Status: CONFIRMED | CANCELED                                       */
/* ================================================================== */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    // --- Verify callback authenticity ---
    const merchantId = Deno.env.get("PLATEGA_MERCHANT_ID");
    const secretKey = Deno.env.get("PLATEGA_SECRET_KEY");

    const callbackMerchantId = req.headers.get("X-MerchantId");
    const callbackSecret = req.headers.get("X-Secret");

    if (!callbackMerchantId || !callbackSecret) {
      console.error("Missing X-MerchantId or X-Secret in callback");
      return json({ error: "Unauthorized" }, 401);
    }

    if (callbackMerchantId !== merchantId || callbackSecret !== secretKey) {
      console.error("Invalid X-MerchantId or X-Secret in callback");
      return json({ error: "Unauthorized" }, 401);
    }

    // --- Parse callback body ---
    const body = await req.json();
    const {
      id: transactionId,
      amount,
      currency,
      status,
      paymentMethod,
      payload,
    } = body;

    console.log("Platega callback received:", {
      transactionId,
      amount,
      currency,
      status,
      paymentMethod,
    });

    if (!transactionId || !status) {
      return json({ error: "Missing required fields" }, 400);
    }

    const adminClient = getAdminClient();

    // --- Find payment by Platega transaction ID ---
    const { data: payment, error: findError } = await adminClient
      .from("payments")
      .select("id, user_id, status, billing_period, metadata")
      .eq("platega_transaction_id", transactionId)
      .maybeSingle();

    if (!payment) {
      console.error("Payment not found for transaction:", transactionId);
      return json({ error: "Payment not found" }, 404);
    }

    // --- Idempotency: skip if already processed ---
    if (payment.status === "succeeded" || payment.status === "canceled") {
      console.log("Payment already processed:", payment.id, payment.status);
      return json({ ok: true });
    }

    // --- Handle CONFIRMED status ---
    if (status === "CONFIRMED") {
      // Update payment status
      const { error: updateError } = await adminClient
        .from("payments")
        .update({
          status: "succeeded",
          metadata: { ...payment.metadata, callback_status: status, paymentMethod },
        })
        .eq("id", payment.id);

      if (updateError) {
        console.error("Failed to update payment:", updateError);
        return json({ error: "Internal error" }, 500);
      }

      // --- Create or extend subscription ---
      const billingPeriod = payment.billing_period as string;
      const periodMonths: Record<string, number> = {
        month: 1,
        quarter: 3,
        year: 12,
      };
      const months = periodMonths[billingPeriod] || 1;

      const now = new Date();
      const periodEnd = new Date(now);
      periodEnd.setMonth(periodEnd.getMonth() + months);

      // Check if user has existing active subscription to extend
      const { data: existingSub } = await adminClient
        .from("subscriptions")
        .select("id, current_period_end")
        .eq("user_id", payment.user_id)
        .eq("status", "active")
        .maybeSingle();

      if (existingSub) {
        // Extend existing subscription
        const currentEnd = new Date(existingSub.current_period_end);
        const newEnd = currentEnd > now
          ? new Date(currentEnd.getTime() + months * 30 * 24 * 60 * 60 * 1000)
          : periodEnd;

        await adminClient
          .from("subscriptions")
          .update({
            current_period_end: newEnd.toISOString(),
            cancel_at_period_end: false,
          })
          .eq("id", existingSub.id);
      } else {
        // Create new subscription
        await adminClient.from("subscriptions").insert({
          user_id: payment.user_id,
          plan: "voyager",
          billing_period: billingPeriod,
          status: "active",
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          cancel_at_period_end: false,
        });
      }

      // Audit log
      await adminClient.from("subscription_audit_logs").insert({
        user_id: payment.user_id,
        action: "payment_confirmed",
        actor_type: "system",
        actor_id: "platega",
        details: {
          payment_id: payment.id,
          transaction_id: transactionId,
          amount,
          currency,
          billing_period: billingPeriod,
          provider: "platega",
        },
      });

      console.log("Subscription activated for user:", payment.user_id);
    }

    // --- Handle CANCELED status ---
    if (status === "CANCELED") {
      await adminClient
        .from("payments")
        .update({
          status: "canceled",
          metadata: { ...payment.metadata, callback_status: status, paymentMethod },
        })
        .eq("id", payment.id);

      // Audit log
      await adminClient.from("subscription_audit_logs").insert({
        user_id: payment.user_id,
        action: "payment_canceled",
        actor_type: "system",
        actor_id: "platega",
        details: {
          payment_id: payment.id,
          transaction_id: transactionId,
          amount,
          currency,
          provider: "platega",
        },
      });

      console.log("Payment canceled:", payment.id);
    }

    return json({ ok: true });
  } catch (err) {
    console.error("Unhandled error in platega-callback:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
