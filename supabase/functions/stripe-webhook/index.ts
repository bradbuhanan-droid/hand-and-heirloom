// Receives payment confirmations from Stripe. This is the ONLY place a
// commission becomes 'active' — the moment the provider is allowed to see the
// client's name, contact details and address.
//
// Every request is verified with the webhook signing secret, so nobody can
// fake a "paid" message. Turn OFF "Verify JWT" for this function
// (Stripe has no user sign-in token; the signature check replaces it).
//
// Self-contained so it can be pasted into the Supabase dashboard editor.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.

import Stripe from "npm:stripe@17.7.0";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  httpClient: Stripe.createFetchHttpClient(),
});
// Service-role client: bypasses Row Level Security. Server-side only.
const admin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false } },
);

// Stripe sends platform events (payments) and Connect events (artisan
// accounts) from two separate webhook endpoints, each with its own secret.
const secrets = [
  Deno.env.get("STRIPE_WEBHOOK_SECRET"),
  Deno.env.get("STRIPE_CONNECT_WEBHOOK_SECRET"),
].filter((s): s is string => Boolean(s));
const crypto = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  const signature = req.headers.get("Stripe-Signature");
  if (!signature || !secrets.length) return new Response("Missing signature", { status: 400 });

  const payload = await req.text();
  let event: Stripe.Event | null = null;
  for (const secret of secrets) {
    try {
      event = await stripe.webhooks.constructEventAsync(payload, signature, secret, undefined, crypto);
      break;
    } catch { /* try the next secret */ }
  }
  if (!event) return new Response("Invalid signature", { status: 400 });

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.payment_status !== "paid") break;
        const paymentId = s.metadata?.payment_id;
        const commissionId = s.metadata?.commission_id;
        if (!paymentId || !commissionId) break;

        // Only complete a payment that matches this exact checkout session.
        const { data: updated } = await admin.from("payments")
          .update({ status: "paid", paid_at: new Date().toISOString(), stripe_payment_intent: String(s.payment_intent ?? "") })
          .eq("id", paymentId).eq("stripe_checkout_session", s.id).neq("status", "paid")
          .select("kind").maybeSingle();

        if (updated?.kind === "deposit") {
          await admin.from("commissions")
            .update({ status: "active", activated_at: new Date().toISOString() })
            .eq("id", commissionId).in("status", ["proposed", "awaiting_deposit"]);
          // The client has committed: close the request to other artisans.
          const { data: c } = await admin.from("commissions").select("request_id").eq("id", commissionId).single();
          if (c) await admin.from("requests").update({ status: "closed" }).eq("id", c.request_id);
        }
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const s = event.data.object as Stripe.Checkout.Session;
        await admin.from("payments").update({ status: "failed" })
          .eq("stripe_checkout_session", s.id).eq("status", "pending");
        break;
      }
      case "account.updated": {
        const acct = event.data.object as Stripe.Account;
        await admin.from("provider_private")
          .update({ payouts_enabled: Boolean(acct.charges_enabled && acct.payouts_enabled) })
          .eq("stripe_account_id", acct.id);
        break;
      }
    }
  } catch (e) {
    console.error(e);
    return new Response("Handler error", { status: 500 }); // Stripe will retry
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
