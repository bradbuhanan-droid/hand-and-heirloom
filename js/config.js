/*
 * Connect the site to your Supabase project.
 *
 * Leave these empty and the site runs in PREVIEW mode: sample artisans,
 * nothing saved or sent. Fill them in (Supabase dashboard → Project Settings
 * → API) and the site goes live: real accounts, private data, payments.
 *
 * The "anon" key is designed to be public. Privacy is enforced by the
 * database rules, not by hiding this key. NEVER put the service_role key or
 * any Stripe secret key in this file.
 */
window.HH_CONFIG = {
  supabaseUrl: "",      // e.g. "https://abcdefghijkl.supabase.co"
  supabaseAnonKey: ""   // the "anon public" key
};
