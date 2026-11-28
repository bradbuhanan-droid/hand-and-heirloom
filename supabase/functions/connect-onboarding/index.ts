// Sends an artisan to Stripe to set up payouts (Stripe Connect Express).
// Bank details are entered on Stripe's own pages and never reach this system.
//
// POST (signed in as a provider) -> { url }

import { admin, HttpError, json, requireUser, serve, SITE_URL, stripe } from "../_shared/common.ts";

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
