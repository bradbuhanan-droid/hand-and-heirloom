// Starts a Stripe Checkout payment for a commission: the deposit (which is
// how a client "moves forward") or the balance on delivery.
//
// Stripe splits the payment automatically: the platform fee goes to
// Hand & Heirloom Co. and the rest goes to the artisan's Stripe account.
// Amounts come from the database (checkout_amounts), never from the browser.
//
// POST { commission_id, kind: "deposit" | "balance" } (signed in as the client) -> { url }

// ---- shared setup (kept in each function so it can be pasted into the
// ---- Supabase dashboard editor as one file) -------------------------------
import Stripe from "npm:stripe@17.7.0";
import { createClient, type User } from "npm:@supabase/supabase-js@2.49.1";

// SITE_URL is the site's full address, e.g. https://you.github.io/hand-and-heirloom
const SITE_URL = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");
// Browsers send only the origin (scheme + host) for CORS, never the path.
const SITE_ORIGIN = SITE_URL ? new URL(SITE_URL).origin : "*";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", { httpClient: Stripe.createFetchHttpClient() });
// Service-role client: bypasses Row Level Security. Used only after the
// caller has been identified and checked. Supabase provides these variables.
const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });

const cors = {
  "Access-Control-Allow-Origin": SITE_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
async function requireUser(req: Request): Promise<User> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Please sign in.");
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Please sign in again.");
  return data.user;
}
function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    try { return await handler(req); }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  });
}
// ---------------------------------------------------------------------------

serve(async (req) => {
  const user = await requireUser(req);
  const { commission_id, kind } = await req.json().catch(() => ({}));
  if (typeof commission_id !== "string" || !["deposit", "balance"].includes(kind)) {
    throw new HttpError(400, "Missing commission or payment type.");
  }

  const { data: c } = await admin
    .from("commissions")
    .select("id, client_id, provider_id, status, currency, description")
    .eq("id", commission_id).maybeSingle();
  // Same answer whether it doesn't exist or isn't theirs: no fishing for IDs.
  if (!c || c.client_id !== user.id) throw new HttpError(404, "Commission not found.");

  const allowed = kind === "deposit" ? ["proposed", "awaiting_deposit"] : ["active", "delivered"];
  if (!allowed.includes(c.status)) throw new HttpError(409, "This payment isn't due right now.");

  if (kind === "balance") {
    const { data: paidBalance } = await admin.from("payments").select("id")
      .eq("commission_id", c.id).eq("kind", "balance").eq("status", "paid").maybeSingle();
    if (paidBalance) throw new HttpError(409, "The balance has already been paid.");
  }

  const { data: provider } = await admin
    .from("providers").select("studio, provider_private(stripe_account_id, payouts_enabled)")
    .eq("id", c.provider_id).single();
  const priv = Array.isArray(provider?.provider_private) ? provider.provider_private[0] : provider?.provider_private;
  if (!priv?.stripe_account_id || !priv.payouts_enabled) {
    throw new HttpError(409, "This artisan hasn't finished setting up payments yet. Our concierge has been notified.");
  }

  const { data: amounts, error } = await admin.rpc("checkout_amounts", { p_commission: c.id, p_kind: kind });
  const a = amounts?.[0];
  if (error || !a) throw new HttpError(409, "Nothing is due for this payment.");

  const label = kind === "deposit" ? "Deposit" : "Balance";
  const lineItems = [{
    quantity: 1,
    price_data: {
      currency: c.currency,
      unit_amount: a.amount_cents,
      product_data: { name: `${label}: ${provider?.studio ?? "Commission"}`, description: c.description.slice(0, 300) },
    },
  }];
  if (a.client_total_cents > a.amount_cents) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: c.currency,
        unit_amount: a.client_total_cents - a.amount_cents,
        product_data: { name: "Hand & Heirloom Co. service fee", description: "Concierge, vetting and payment protection" },
      },
    });
  }

  // Record the pending payment first so the webhook always has a row to complete.
  const { data: payment, error: payErr } = await admin.from("payments").insert({
    commission_id: c.id, kind,
    amount_cents: a.amount_cents,
    platform_fee_cents: a.platform_fee_cents,
    client_total_cents: a.client_total_cents,
  }).select("id").single();
  if (payErr) throw payErr;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email ?? undefined,
    line_items: lineItems,
    payment_intent_data: {
      application_fee_amount: a.platform_fee_cents,         // Hand & Heirloom Co.'s share
      transfer_data: { destination: priv.stripe_account_id }, // the rest goes to the artisan
      metadata: { commission_id: c.id, payment_id: payment.id, kind },
    },
    metadata: { commission_id: c.id, payment_id: payment.id, kind },
    success_url: `${SITE_URL}/account.html?paid=${kind}`,
    cancel_url: `${SITE_URL}/account.html?paid=cancelled`,
  }, { idempotencyKey: `checkout-${payment.id}` });

  await admin.from("payments").update({ stripe_checkout_session: session.id }).eq("id", payment.id);
  if (kind === "deposit" && c.status === "proposed") {
    await admin.from("commissions").update({ status: "awaiting_deposit" }).eq("id", c.id);
  }
  return json({ url: session.url });
});
