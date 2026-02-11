import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

/* ================================================================== */
/*  Response helpers                                                    */
/* ================================================================== */
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

/* ================================================================== */
/*  Proper CIDR IP range checking                                      */
/*  Source: https://yookassa.ru/developers/using-api/webhooks          */
/* ================================================================== */
interface CidrRange {
  networkLong: number;
  maskLong: number;
}

function ipToLong(ip: string): number {
  const parts = ip.split(".").map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function parseCidr(cidr: string): CidrRange {
  const [ip, bits] = cidr.split("/");
  const networkLong = ipToLong(ip);
  const maskLong = bits ? (~0 << (32 - parseInt(bits))) >>> 0 : 0xffffffff;
  return { networkLong, maskLong };
}

function isIpInCidr(ip: string, cidr: CidrRange): boolean {
  const ipLong = ipToLong(ip);
  return (ipLong & cidr.maskLong) === (cidr.networkLong & cidr.maskLong);
}

// YooKassa allowed IP ranges (exact CIDR from documentation)
const YOOKASSA_CIDR_RANGES: CidrRange[] = [
  "185.71.76.0/27",
  "185.71.77.0/27",
  "77.75.153.0/25",
  "77.75.154.128/25",
  "77.75.155.0/24",
  "77.75.156.0/24",
].map(parseCidr);

function isYooKassaIp(ip: string | null): boolean {
  if (!ip) return false;

  // Clean the IP: remove port, CIDR suffix, whitespace
  const cleanIp = ip
    .trim()
    .replace(/\/\d+$/, "")
    .replace(/:\d+$/, "");

  // Skip IPv6 for now (YooKassa primarily uses IPv4)
  if (cleanIp.includes(":")) return false;

  // Validate IPv4 format
  const parts = cleanIp.split(".");
  if (parts.length !== 4) return false;
  if (!parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)) return false;

  return YOOKASSA_CIDR_RANGES.some((range) => isIpInCidr(cleanIp, range));
}

/* ================================================================== */
/*  Environment-based IP check guard                                   */
/* ================================================================== */
function shouldEnforceIpCheck(): boolean {
  const env = Deno.env.get("ENVIRONMENT");
  if (env === "production") {
    // ALWAYS enforce in production, no exceptions
    return true;
  }
  // In development/staging, log warning but allow bypass
  console.warn(
    `[SECURITY WARNING] ENVIRONMENT=${env || "unset"}. ` +
      "IP check can be bypassed in non-production. " +
      "Set ENVIRONMENT=production for live deployment."
  );
  return false;
}

/* ================================================================== */
/*  Email via Resend                                                   */
/* ================================================================== */
async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<void> {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.warn("RESEND_API_KEY not set, skipping email");
    return;
  }

  const fromDomain = Deno.env.get("EMAIL_FROM") || "Aetheris <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromDomain,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`Resend API error (${res.status}):`, body);
    } else {
      console.log(`Email sent to ${to}: ${subject}`);
    }
  } catch (err) {
    console.error("Failed to send email:", err);
  }
}

/* ================================================================== */
/*  Period calculation helpers                                         */
/* ================================================================== */
type BillingPeriod = "month" | "quarter" | "year";

function calculatePeriodEnd(from: Date, period: BillingPeriod): Date {
  const end = new Date(from);
  switch (period) {
    case "month":
      end.setMonth(end.getMonth() + 1);
      break;
    case "quarter":
      end.setMonth(end.getMonth() + 3);
      break;
    case "year":
      end.setFullYear(end.getFullYear() + 1);
      break;
  }
  return end;
}

const PERIOD_LABELS: Record<string, string> = {
  month: "1 month",
  quarter: "3 months",
  year: "1 year",
};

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
/*  Main handler                                                       */
/* ================================================================== */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    // --- IP verification ---
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip");

    const ipAllowed = isYooKassaIp(clientIp);

    if (!ipAllowed) {
      if (shouldEnforceIpCheck()) {
        console.warn(`Webhook REJECTED: unauthorized IP ${clientIp}`);
        return json({ error: "Forbidden" }, 403);
      }
      console.warn(
        `Webhook IP ${clientIp} not in YooKassa range — allowed in non-production mode`
      );
    }

    // --- Parse webhook body ---
    let webhook: {
      type: string;
      event: string;
      object: {
        id: string;
        status: string;
        amount: { value: string; currency: string };
        metadata?: {
          user_id?: string;
          billing_period?: string;
          payment_db_id?: string;
          plan?: string;
        };
        payment_id?: string;
      };
    };

    try {
      webhook = await req.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const event = webhook.event;
    const paymentObj = webhook.object;

    console.log(
      `Webhook received: event=${event}, object_id=${paymentObj.id}, status=${paymentObj.status}`
    );

    const adminClient = getAdminClient();

    // --- Webhook deduplication ---
    const dedupKey = `${paymentObj.id}:${event}`;

    const { data: existingEvent } = await adminClient
      .from("webhook_events")
      .select("id")
      .eq("yookassa_object_id", paymentObj.id)
      .eq("event_type", event)
      .maybeSingle();

    if (existingEvent) {
      console.log(`Duplicate webhook ignored: ${dedupKey}`);
      return json({ status: "ok", duplicate: true });
    }

    // Record this event BEFORE processing (to prevent race conditions)
    const { error: dedupInsertError } = await adminClient
      .from("webhook_events")
      .insert({
        event_type: event,
        yookassa_object_id: paymentObj.id,
        raw_payload: webhook,
      });

    if (dedupInsertError) {
      // Unique constraint violation = another instance already processing
      if (dedupInsertError.code === "23505") {
        console.log(`Concurrent duplicate webhook: ${dedupKey}`);
        return json({ status: "ok", duplicate: true });
      }
      console.error("Failed to insert webhook event:", dedupInsertError);
      // Continue processing — dedup failure shouldn't block payment
    }

    // ============================================================
    //  payment.succeeded
    // ============================================================
    if (event === "payment.succeeded") {
      const metadata = paymentObj.metadata;
      if (
        !metadata?.user_id ||
        !metadata?.billing_period ||
        !metadata?.payment_db_id
      ) {
        console.error("Missing metadata in payment.succeeded:", metadata);
        return json({ error: "Missing metadata" }, 400);
      }

      const userId = metadata.user_id;
      const billingPeriod = metadata.billing_period as BillingPeriod;
      const paymentDbId = metadata.payment_db_id;

      // Update payment status
      const { error: paymentUpdateError } = await adminClient
        .from("payments")
        .update({
          status: "succeeded",
          yookassa_payment_id: paymentObj.id,
          metadata: paymentObj,
        })
        .eq("id", paymentDbId);

      if (paymentUpdateError) {
        console.error("Failed to update payment:", paymentUpdateError);
        // Return 500 so YooKassa retries
        return json({ error: "Database error" }, 500);
      }

      // Calculate subscription period
      const now = new Date();

      const { data: existingSub } = await adminClient
        .from("subscriptions")
        .select("id, current_period_end, status")
        .eq("user_id", userId)
        .maybeSingle();

      let periodStart = now;
      let isRenewal = false;

      if (
        existingSub &&
        existingSub.status === "active" &&
        new Date(existingSub.current_period_end) > now
      ) {
        periodStart = new Date(existingSub.current_period_end);
        isRenewal = true;
      }

      const periodEnd = calculatePeriodEnd(periodStart, billingPeriod);

      if (existingSub) {
        const { error: subUpdateError } = await adminClient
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

        if (subUpdateError) {
          console.error("Failed to update subscription:", subUpdateError);
          return json({ error: "Failed to update subscription" }, 500);
        }

        await adminClient
          .from("payments")
          .update({ subscription_id: existingSub.id })
          .eq("id", paymentDbId);

        // Audit log
        await adminClient.from("subscription_audit_logs").insert({
          user_id: userId,
          subscription_id: existingSub.id,
          action: isRenewal ? "renewed" : "activated",
          actor_type: "webhook",
          actor_id: "yookassa",
          details: {
            payment_id: paymentDbId,
            yookassa_payment_id: paymentObj.id,
            billing_period: billingPeriod,
            amount: paymentObj.amount.value,
            currency: paymentObj.amount.currency,
            period_start: periodStart.toISOString(),
            period_end: periodEnd.toISOString(),
          },
        });
      } else {
        const { data: newSub, error: subInsertError } = await adminClient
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

        if (subInsertError || !newSub) {
          console.error("Failed to create subscription:", subInsertError);
          return json({ error: "Failed to create subscription" }, 500);
        }

        await adminClient
          .from("payments")
          .update({ subscription_id: newSub.id })
          .eq("id", paymentDbId);

        // Audit log
        await adminClient.from("subscription_audit_logs").insert({
          user_id: userId,
          subscription_id: newSub.id,
          action: "activated",
          actor_type: "webhook",
          actor_id: "yookassa",
          details: {
            payment_id: paymentDbId,
            yookassa_payment_id: paymentObj.id,
            billing_period: billingPeriod,
            amount: paymentObj.amount.value,
            currency: paymentObj.amount.currency,
            period_start: periodStart.toISOString(),
            period_end: periodEnd.toISOString(),
          },
        });
      }

      // --- Send confirmation email ---
      try {
        // Fetch user email from auth.users (service_role can access this)
        const { data: authUser } = await adminClient.auth.admin.getUserById(
          userId
        );
        const email = authUser?.user?.email;

        if (email) {
          const periodLabel = PERIOD_LABELS[billingPeriod] || billingPeriod;
          await sendEmail(
            email,
            isRenewal
              ? "Voyager subscription renewed — Aetheris"
              : "Welcome to Voyager — Aetheris",
            `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 16px;">
              <h2 style="margin: 0 0 16px; font-size: 20px; color: #1a1a1a;">
                ${isRenewal ? "Subscription Renewed" : "Welcome to Voyager!"}
              </h2>
              <p style="margin: 0 0 12px; color: #4a4a4a; line-height: 1.6;">
                ${
                  isRenewal
                    ? `Your Voyager subscription has been renewed for ${periodLabel}.`
                    : `Your Voyager subscription is now active for ${periodLabel}.`
                }
              </p>
              <p style="margin: 0 0 12px; color: #4a4a4a; line-height: 1.6;">
                <strong>Period:</strong> ${periodStart.toLocaleDateString("en-US")} — ${periodEnd.toLocaleDateString("en-US")}<br/>
                <strong>Amount:</strong> ${paymentObj.amount.value} ${paymentObj.amount.currency}
              </p>
              <p style="margin: 0; color: #888; font-size: 13px;">
                Manage your subscription in Settings → Billing.
              </p>
            </div>
            `
          );
        }
      } catch (emailErr) {
        // Email failure should NOT affect payment processing
        console.error("Failed to send confirmation email:", emailErr);
      }

      console.log(
        `Subscription ${isRenewal ? "renewed" : "activated"} for user ${userId}, ` +
          `period: ${billingPeriod}, expires: ${periodEnd.toISOString()}`
      );

      return json({ status: "ok" });
    }

    // ============================================================
    //  payment.canceled
    // ============================================================
    if (event === "payment.canceled") {
      const metadata = paymentObj.metadata;
      if (metadata?.payment_db_id) {
        const { error } = await adminClient
          .from("payments")
          .update({
            status: "canceled",
            metadata: paymentObj,
          })
          .eq("id", metadata.payment_db_id);

        if (error) {
          console.error("Failed to update canceled payment:", error);
          return json({ error: "Database error" }, 500);
        }

        // Audit log
        await adminClient.from("subscription_audit_logs").insert({
          user_id: metadata.user_id || null,
          action: "cancelled",
          actor_type: "webhook",
          actor_id: "yookassa",
          details: {
            payment_id: metadata.payment_db_id,
            yookassa_payment_id: paymentObj.id,
            reason: "payment_canceled",
          },
        });

        console.log(`Payment ${metadata.payment_db_id} canceled`);
      }

      return json({ status: "ok" });
    }

    // ============================================================
    //  refund.succeeded
    // ============================================================
    if (event === "refund.succeeded") {
      const originalPaymentId = paymentObj.payment_id;
      if (originalPaymentId) {
        const { data: payment } = await adminClient
          .from("payments")
          .select("id, subscription_id, user_id")
          .eq("yookassa_payment_id", originalPaymentId)
          .maybeSingle();

        if (payment) {
          const { error: refundError } = await adminClient
            .from("payments")
            .update({ status: "refunded" })
            .eq("id", payment.id);

          if (refundError) {
            console.error("Failed to update refunded payment:", refundError);
            return json({ error: "Database error" }, 500);
          }

          if (payment.subscription_id) {
            const { error: subError } = await adminClient
              .from("subscriptions")
              .update({ status: "expired" })
              .eq("id", payment.subscription_id);

            if (subError) {
              console.error("Failed to expire subscription:", subError);
              return json({ error: "Database error" }, 500);
            }
          }

          // Audit log
          await adminClient.from("subscription_audit_logs").insert({
            user_id: payment.user_id,
            subscription_id: payment.subscription_id,
            action: "refunded",
            actor_type: "webhook",
            actor_id: "yookassa",
            details: {
              payment_id: payment.id,
              yookassa_refund_id: paymentObj.id,
              yookassa_payment_id: originalPaymentId,
              amount: paymentObj.amount.value,
              currency: paymentObj.amount.currency,
            },
          });

          // Send refund email
          try {
            if (payment.user_id) {
              const { data: authUser } =
                await adminClient.auth.admin.getUserById(payment.user_id);
              const email = authUser?.user?.email;
              if (email) {
                await sendEmail(
                  email,
                  "Payment refunded — Aetheris",
                  `
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 16px;">
                    <h2 style="margin: 0 0 16px; font-size: 20px; color: #1a1a1a;">Payment Refunded</h2>
                    <p style="margin: 0 0 12px; color: #4a4a4a; line-height: 1.6;">
                      Your payment of ${paymentObj.amount.value} ${paymentObj.amount.currency} has been refunded.
                      Your Voyager subscription has been deactivated.
                    </p>
                    <p style="margin: 0; color: #888; font-size: 13px;">
                      If you have questions, contact support.
                    </p>
                  </div>
                  `
                );
              }
            }
          } catch (emailErr) {
            console.error("Failed to send refund email:", emailErr);
          }

          console.log(
            `Payment ${payment.id} refunded, subscription expired`
          );
        }
      }

      return json({ status: "ok" });
    }

    // Unknown event — acknowledge
    console.log(`Unhandled webhook event: ${event}`);
    return json({ status: "ok" });
  } catch (err) {
    console.error("Unhandled webhook error:", err);
    // Return 500 so YooKassa retries on unhandled errors
    return json({ error: "Internal error" }, 500);
  }
});
