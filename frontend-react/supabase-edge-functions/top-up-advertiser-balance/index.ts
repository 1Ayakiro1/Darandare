import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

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

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWT");
  const payload = parts[1];
  const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
  const decoded = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(decoded);
}

function getAdminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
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

    // Verify user is an advertiser
    const { data: advertiser } = await adminClient
      .from("advertisers")
      .select("id, company_name")
      .eq("user_id", userId)
      .maybeSingle();

    if (!advertiser) {
      return errorResponse("You are not registered as an advertiser", 403);
    }

    // Parse request body
    let body: { amount?: number; return_url?: string };
    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON body", 400);
    }

    const amount = body.amount;
    const returnUrl = body.return_url;

    if (!amount || amount < 100) {
      return errorResponse("Minimum top-up amount is 100 RUB", 400);
    }

    if (amount > 500000) {
      return errorResponse("Maximum top-up amount is 500 000 RUB", 400);
    }

    if (!returnUrl) {
      return errorResponse("Missing return_url", 400);
    }

    // Rate limit: max 3 top-ups per hour
    const { data: rateLimitOk } = await adminClient.rpc("rate_limit_check", {
      p_key: `top_up_advertiser:${userId}`,
      p_max_requests: 3,
      p_window_seconds: 3600,
    });

    if (rateLimitOk === false) {
      return errorResponse("Too many top-up requests. Try again later.", 429);
    }

    // Get Platega credentials
    const merchantId = Deno.env.get("PLATEGA_MERCHANT_ID");
    const secretKey = Deno.env.get("PLATEGA_SECRET_KEY");
    if (!merchantId || !secretKey) {
      console.error("Missing Platega credentials in secrets");
      return errorResponse("Payment service not configured", 500);
    }

    // Create pending top-up record
    const { data: topUpRecord, error: dbError } = await adminClient
      .from("advertiser_top_ups")
      .insert({
        advertiser_id: advertiser.id,
        user_id: userId,
        amount,
        currency: "RUB",
        status: "pending",
      })
      .select("id")
      .single();

    if (dbError || !topUpRecord) {
      console.error("Failed to create top-up record:", dbError);
      return errorResponse("Failed to create top-up record", 500);
    }

    // Build return URLs
    const paymentReturnUrl = `${returnUrl}?top_up_id=${topUpRecord.id}&status=pending&provider=platega`;
    const failedUrl = `${returnUrl}?top_up_id=${topUpRecord.id}&status=failed&provider=platega`;

    // Call Platega API
    const plategaPayload = {
      paymentDetails: { amount, currency: "RUB" },
      description: `UserId:${userId} Top-up advertiser balance ${amount} RUB`,
      return: paymentReturnUrl,
      failedUrl,
      payload: JSON.stringify({
        type: "advertiser_top_up",
        user_id: userId,
        advertiser_id: advertiser.id,
        top_up_db_id: topUpRecord.id,
        amount,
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
      console.error("Platega API error:", plategaResponse.status, errorBody);

      await adminClient
        .from("advertiser_top_ups")
        .update({ status: "canceled" })
        .eq("id", topUpRecord.id);

      return errorResponse(
        "Payment service error. Please try again later.",
        502
      );
    }

    const plategaData = await plategaResponse.json();

    // Update top-up record with Platega transaction ID
    await adminClient
      .from("advertiser_top_ups")
      .update({
        platega_transaction_id: plategaData.transactionId,
        metadata: { ...plategaData, platega_url: plategaData.url, provider: "platega" },
      })
      .eq("id", topUpRecord.id);

    const confirmationUrl = plategaData.url;
    if (!confirmationUrl) {
      console.error("No url in Platega response:", plategaData);
      return errorResponse("Payment created but no redirect URL received", 500);
    }

    return json({
      confirmation_url: confirmationUrl,
      top_up_id: topUpRecord.id,
    });
  } catch (err) {
    console.error("Unhandled error:", err);
    return errorResponse("Internal server error", 500);
  }
});
