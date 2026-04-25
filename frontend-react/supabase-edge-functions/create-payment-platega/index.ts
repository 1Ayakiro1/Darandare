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
/*  Price calculation (RUB)                                            */
/* ================================================================== */
type BillingPeriod = "month" | "quarter" | "year";

const PRICES_RUB: Record<BillingPeriod, number> = {
  month: 379,
  quarter: Math.round(379 * 3 * 0.8), // 909
  year: Math.round(379 * 12 * 0.7), // 3183
};

const PERIOD_DESCRIPTIONS: Record<BillingPeriod, string> = {
  month: "Voyager — 1 month",
  quarter: "Voyager — 3 months",
  year: "Voyager — 1 year",
};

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
/*  Main handler                                                       */
/* ================================================================== */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (req.method !== "POST") {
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

    // --- Rate limiting: max 5 payment creations per user per hour ---
    const { data: rateLimitOk } = await adminClient.rpc("rate_limit_check", {
      p_key: `create_payment_platega:${userId}`,
      p_max_requests: 5,
      p_window_seconds: 3600,
    });

    if (rateLimitOk === false) {
      return errorResponse("Too many payment requests. Try again later.", 429);
    }

    // --- Parse request body ---
    let body: { plan?: string; billing_period?: string; return_url?: string };
    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON body", 400);
    }

    const plan = body.plan;
    const billingPeriod = body.billing_period as BillingPeriod | undefined;
    const returnUrl = body.return_url;

    if (plan !== "voyager") {
      return errorResponse("Invalid plan. Only 'voyager' is supported.", 400);
    }

    if (!billingPeriod || !PRICES_RUB[billingPeriod]) {
      return errorResponse(
        "Invalid billing_period. Use 'month', 'quarter', or 'year'.",
        400
      );
    }

    if (!returnUrl) {
      return errorResponse("Missing return_url", 400);
    }

    // --- Check for existing active subscription ---
    const { data: existingSub } = await adminClient
      .from("subscriptions")
      .select("id, status, current_period_end")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (
      existingSub &&
      existingSub.status === "active" &&
      new Date(existingSub.current_period_end) > new Date()
    ) {
      return errorResponse(
        "You already have an active subscription until " +
          existingSub.current_period_end,
        409
      );
    }

    // --- Check for existing pending payment (dedup double-clicks) ---
    const thirtyMinutesAgo = new Date(
      Date.now() - 30 * 60 * 1000
    ).toISOString();

    const { data: pendingPayment } = await adminClient
      .from("payments")
      .select("id, platega_transaction_id, metadata")
      .eq("user_id", userId)
      .eq("status", "pending")
      .gte("created_at", thirtyMinutesAgo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (pendingPayment?.metadata?.platega_url) {
      console.log(
        `Returning existing pending payment ${pendingPayment.id} for user ${userId}`
      );
      return json({
        confirmation_url: pendingPayment.metadata.platega_url,
        payment_id: pendingPayment.id,
      });
    }

    // --- Get Platega credentials ---
    const merchantId = Deno.env.get("PLATEGA_MERCHANT_ID");
    const secretKey = Deno.env.get("PLATEGA_SECRET_KEY");
    if (!merchantId || !secretKey) {
      console.error("Missing Platega credentials in secrets");
      return errorResponse("Payment service not configured", 500);
    }

    // --- Calculate price ---
    const amount = PRICES_RUB[billingPeriod];

    // --- Create pending payment record ---
    const { data: paymentRecord, error: dbError } = await adminClient
      .from("payments")
      .insert({
        user_id: userId,
        amount,
        currency: "RUB",
        status: "pending",
        billing_period: billingPeriod,
        description: PERIOD_DESCRIPTIONS[billingPeriod],
      })
      .select("id")
      .single();

    if (dbError || !paymentRecord) {
      console.error("Failed to create payment record:", dbError);
      return errorResponse("Failed to create payment record", 500);
    }

    // --- Audit log ---
    await adminClient.from("subscription_audit_logs").insert({
      user_id: userId,
      action: "payment_created",
      actor_type: "user",
      actor_id: userId,
      details: {
        payment_id: paymentRecord.id,
        amount,
        currency: "RUB",
        billing_period: billingPeriod,
        provider: "platega",
      },
    });

    // --- Build return URLs ---
    const paymentReturnUrl = `${returnUrl}?payment_id=${paymentRecord.id}&payment_status=pending&provider=platega`;
    const failedUrl = `${returnUrl}?payment_id=${paymentRecord.id}&payment_status=failed&provider=platega`;

    // --- Call Platega API ---
    const plategaPayload = {
      paymentDetails: {
        amount,
        currency: "RUB",
      },
      description: `UserId:${userId} ${PERIOD_DESCRIPTIONS[billingPeriod]}`,
      return: paymentReturnUrl,
      failedUrl,
      payload: JSON.stringify({
        user_id: userId,
        billing_period: billingPeriod,
        payment_db_id: paymentRecord.id,
        plan: "voyager",
      }),
    };

    const plategaResponse = await fetch(
      "https://app.platega.io/v2/transaction/process",
      {
        method: "POST",
        headers: {
          "X-MerchantId": merchantId,
          "X-Secret": secretKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(plategaPayload),
      }
    );

    if (!plategaResponse.ok) {
      const errorBody = await plategaResponse.text();
      console.error(
        "Platega API error:",
        plategaResponse.status,
        errorBody
      );

      await adminClient
        .from("payments")
        .update({ status: "canceled" })
        .eq("id", paymentRecord.id);

      return errorResponse(
        "Payment service error. Please try again later.",
        502
      );
    }

    const plategaData = await plategaResponse.json();

    // --- Update payment record with Platega transaction ID and full response ---
    await adminClient
      .from("payments")
      .update({
        platega_transaction_id: plategaData.transactionId,
        metadata: {
          ...plategaData,
          platega_url: plategaData.url,
          provider: "platega",
        },
      })
      .eq("id", paymentRecord.id);

    // --- Return confirmation URL ---
    const confirmationUrl = plategaData.url;

    if (!confirmationUrl) {
      console.error(
        "No url in Platega response:",
        plategaData
      );
      return errorResponse(
        "Payment created but no redirect URL received",
        500
      );
    }

    return json({
      confirmation_url: confirmationUrl,
      payment_id: paymentRecord.id,
    });
  } catch (err) {
    console.error("Unhandled error:", err);
    return errorResponse("Internal server error", 500);
  }
});
