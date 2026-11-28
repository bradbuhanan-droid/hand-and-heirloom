// Sends an artisan to Stripe to set up payouts (Stripe Connect Express).
// Bank details are entered on Stripe's own pages and never reach this system.
//
// POST (signed in as a provider) -> { url }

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

  const { data: provider } = await admin
    .from("providers").select("id, studio").eq("owner_id", user.id).maybeSingle();
  if (!provider) throw new HttpError(403, "Only artisan accounts can set up payouts.");

  const { data: priv } = await admin
    .from("provider_private").select("stripe_account_id, email").eq("provider_id", provider.id).single();

  let accountId = priv?.stripe_account_id as string | null;
  if (!accountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email: priv?.email ?? user.email ?? undefined,
      business_profile: { name: provider.studio || undefined, mcc: "7641" }, // 7641: furniture repair & refinishing
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      metadata: { provider_id: provider.id },
    });
    accountId = account.id;
    await admin.from("provider_private")
      .update({ stripe_account_id: accountId }).eq("provider_id", provider.id);
  }

  const link = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${SITE_URL}/account.html?payouts=retry`,
    return_url: `${SITE_URL}/account.html?payouts=done`,
  });
  return json({ url: link.url });
});
