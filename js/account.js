/*
 * Hand & Heirloom Co.: account page — sign in / sign up, and the private
 * dashboards for clients, artisans and the admin.
 *
 * Everything shown here is fetched with the signed-in user's own token, so
 * the database's privacy rules decide what each person can see. This page
 * never decides that on its own.
 */
HH.whenReady(async function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (cents, cur = "usd") => (cents / 100).toLocaleString("en-US", { style: "currency", currency: cur.toUpperCase() });
  const day = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const toast = (m) => HH.toast(m);
  let root = $("#account");
  const sb = HH.sb;
  const params = new URLSearchParams(location.search);

  if (!HH.live) {
    root.innerHTML = `
      <div class="section-head">
        <p class="eyebrow">My Account</p>
        <h1 class="page-title">Accounts open <em>soon.</em></h1>
        <p class="section-sub">This is a preview of Hand &amp; Heirloom Co. Client and artisan accounts will be available when the site launches.</p>
      </div>`;
    return;
  }

  const providerName = (id) => {
    const a = HH.artisans.find((x) => x.id === id);
    return a ? a.studio || a.name : "Your artisan";
  };

  // Only allow returning to one of our own pages after sign-in.
  function safeNext() {
    const n = params.get("next") || "";
    return /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(n) ? n : null;
  }

  async function busy(btn, label, fn) {
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = label;
    try { return await fn(); }
    catch (e) { toast(e.message || "Something went wrong."); }
    finally { btn.disabled = false; btn.textContent = old; }
  }

  /* =========================================================
     Sign in / create account
     ========================================================= */
  function renderAuth(mode) {
    const role = params.get("role") === "provider" ? "provider" : "client";
    root.innerHTML = `
      <div class="auth">
        <div class="section-head">
          <p class="eyebrow">My Account</p>
          <h1 class="page-title">${mode === "signup" ? "Create <em>your account.</em>" : "Welcome <em>back.</em>"}</h1>
        </div>
        <div class="auth-tabs" role="tablist">
          <button class="chip" role="tab" data-mode="signin" aria-pressed="${mode === "signin"}">Sign in</button>
          <button class="chip" role="tab" data-mode="signup" aria-pressed="${mode === "signup"}">Create account</button>
        </div>
        ${mode === "signup" ? `
        <form class="auth-form" id="signup-form">
          <fieldset class="role-pick">
            <legend>I am</legend>
            <label class="check"><input type="radio" name="role" value="client" ${role === "client" ? "checked" : ""}><span>Restoring a piece</span></label>
            <label class="check"><input type="radio" name="role" value="provider" ${role === "provider" ? "checked" : ""}><span>An upholsterer</span></label>
          </fieldset>
          <div class="field"><label for="su-name">Full name</label><input id="su-name" autocomplete="name" maxlength="160" required></div>
          <div class="field"><label for="su-email">Email</label><input id="su-email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="su-pass">Password (at least 10 characters)</label><input id="su-pass" type="password" autocomplete="new-password" minlength="10" required></div>
          <p class="privacy-note">Your name and contact details are private. Artisans see them only after you choose one and pay the deposit. Artisans' private details are never shown unless they choose to share them.</p>
          <button class="btn btn-solid" type="submit">Create account</button>
        </form>` : `
        <form class="auth-form" id="signin-form">
          <div class="field"><label for="si-email">Email</label><input id="si-email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="si-pass">Password</label><input id="si-pass" type="password" autocomplete="current-password" required></div>
          <button class="btn btn-solid" type="submit">Sign in</button>
          <button class="btn btn-link" type="button" id="forgot">Forgot your password?</button>
        </form>`}
      </div>`;

    $$("[data-mode]", root).forEach((b) => b.addEventListener("click", () => renderAuth(b.dataset.mode)));

    const signup = $("#signup-form");
    if (signup) signup.addEventListener("submit", (e) => {
      e.preventDefault();
      busy($('button[type="submit"]', signup), "Creating…", async () => {
        const res = await sb.signUp($("#su-email").value.trim(), $("#su-pass").value, {
          name: $("#su-name").value.trim(),
          role: $('input[name="role"]:checked', signup).value
        });
        if (res.signedIn) return start();
        root.innerHTML = `
          <div class="section-head">
            <p class="eyebrow">Almost there</p>
            <h1 class="page-title">Check <em>your email.</em></h1>
            <p class="section-sub">We've sent a link to confirm your address. Open it on this device to finish creating your account.</p>
          </div>`;
      });
    });

    const signin = $("#signin-form");
    if (signin) {
      signin.addEventListener("submit", (e) => {
        e.preventDefault();
        busy($('button[type="submit"]', signin), "Signing in…", async () => {
          await sb.signIn($("#si-email").value.trim(), $("#si-pass").value);
          const next = safeNext();
          if (next) location.href = next; else start();
        });
      });
      $("#forgot").addEventListener("click", () => {
        const email = $("#si-email").value.trim();
        if (!email) return toast("Enter your email first, then choose “Forgot your password?”.");
        busy($("#forgot"), "Sending…", async () => {
          await sb.sendReset(email, location.origin + location.pathname);
          toast("If that email has an account, a reset link is on its way.");
        });
      });
    }
  }

  function renderSetPassword() {
    root.innerHTML = `
      <div class="auth">
        <div class="section-head"><p class="eyebrow">My Account</p><h1 class="page-title">Choose a <em>new password.</em></h1></div>
        <form class="auth-form" id="newpass-form">
          <div class="field"><label for="np">New password (at least 10 characters)</label><input id="np" type="password" autocomplete="new-password" minlength="10" required></div>
          <button class="btn btn-solid" type="submit">Save password</button>
        </form>
      </div>`;
    $("#newpass-form").addEventListener("submit", (e) => {
      e.preventDefault();
      busy($('button[type="submit"]', e.target), "Saving…", async () => {
        await sb.setPassword($("#np").value);
        toast("Your password has been changed.");
        start();
      });
    });
  }

  /* =========================================================
     Shared pieces
     ========================================================= */
  function shell(me, title, inner) {
    const label = { client: "Client", provider: "Artisan", admin: "Admin" }[me.role] || "";
    root.innerHTML = `
      <div class="acct-head">
        <div>
          <p class="eyebrow">My Account &nbsp;·&nbsp; ${label}</p>
          <h1 class="page-title">${title}</h1>
          <p class="acct-email">${esc(me.user.email)}</p>
        </div>
        <button class="btn btn-ghost" id="sign-out">Sign out</button>
      </div>
      ${inner}`;
    $("#sign-out").addEventListener("click", async () => { await sb.signOut(); location.href = "index.html"; });
  }

  async function photoThumbs(bucket, paths) {
    if (!paths.length) return "";
    const urls = await Promise.all(paths.map((p) => sb.signedUrl(bucket, p).catch(() => null)));
    return `<div class="thumbs">${urls.filter(Boolean).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Photo of the piece" loading="lazy"></a>`).join("")}</div>`;
  }

  // A private conversation between a client and one introduced artisan.
  function threadHTML(requestId, providerId, title) {
    return `
      <details class="thread" data-request="${esc(requestId)}" data-provider="${esc(providerId)}">
        <summary>${esc(title)}</summary>
        <ol class="thread-list"><li class="thread-empty">Loading…</li></ol>
        <form class="thread-form">
          <label class="sr-only" for="m-${esc(requestId)}-${esc(providerId)}">Message</label>
          <textarea id="m-${esc(requestId)}-${esc(providerId)}" rows="2" maxlength="4000" placeholder="Write a message…" required></textarea>
          <button class="btn btn-ghost" type="submit">Send</button>
        </form>
      </details>`;
  }
  function wireThreads(myId, otherLabel) {
    $$(".thread", root).forEach((t) => {
      const q = `request_id=eq.${t.dataset.request}&provider_id=eq.${t.dataset.provider}`;
      const load = async () => {
        const msgs = await sb.get("messages", `select=sender_id,body,created_at&${q}&order=created_at.asc`);
        $(".thread-list", t).innerHTML = msgs.length ? msgs.map((m) => `
          <li class="${m.sender_id === myId ? "mine" : ""}"><span>${m.sender_id === myId ? "You" : esc(otherLabel)} · ${day(m.created_at)}</span><p>${esc(m.body)}</p></li>`).join("")
          : `<li class="thread-empty">No messages yet.</li>`;
      };
      t.addEventListener("toggle", () => { if (t.open) load().catch((e) => toast(e.message)); });
      $(".thread-form", t).addEventListener("submit", (e) => {
        e.preventDefault();
        const ta = $("textarea", e.target);
        busy($("button", e.target), "Sending…", async () => {
          await sb.insert("messages", { request_id: t.dataset.request, provider_id: t.dataset.provider, body: ta.value.trim() });
          ta.value = "";
          await load();
        });
      });
    });
  }

  const STATUS = {
    proposed: "Quote received", awaiting_deposit: "Awaiting deposit", active: "In progress",
    delivered: "Delivered", cancelled: "Cancelled", open: "Open", closed: "Closed"
  };
  const pill = (s) => `<span class="status-pill s-${esc(s)}">${esc(STATUS[s] || s)}</span>`;

  /* =========================================================
     Client dashboard
     ========================================================= */
  async function renderClient(me) {
    const [mine, requests, commissions] = await Promise.all([
      sb.get("clients", `select=*&id=eq.${me.user.id}`),
      sb.get("requests", "select=*,request_photos(path),introductions(provider_id)&order=created_at.desc"),
      sb.get("commissions", "select=*,payments(kind,status,client_total_cents)&order=created_at.desc")
    ]);
    const deliveredIds = commissions.filter((c) => c.status === "delivered").map((c) => c.id);
    const myReviews = deliveredIds.length
      ? await sb.get("reviews", `select=commission_id&commission_id=in.(${deliveredIds.join(",")})`)
      : [];
    const self = mine[0] || {};
    const reviewed = new Set(myReviews.map((r) => r.commission_id));

    const commissionCard = async (c) => {
      const paid = (kind) => (c.payments || []).some((p) => p.kind === kind && p.status === "paid");
      const feeNote = c.fee_payer === "client" ? ` plus a ${c.fee_bps / 100}% service fee at checkout` : "";
      let actions = "";
      if (c.status === "proposed" || c.status === "awaiting_deposit") {
        actions = `
          <p class="privacy-note">Paying the deposit is how you move forward. Only then will ${esc(providerName(c.provider_id))} see your name, contact details and address, so they can arrange collection.</p>
          <div class="home-actions">
            <button class="btn btn-solid" data-pay="deposit" data-c="${esc(c.id)}">Move forward: pay ${money(c.deposit_cents, c.currency)} deposit</button>
            <button class="btn btn-link" data-cancel="${esc(c.id)}">Decline this quote</button>
          </div>`;
      } else if (c.status === "active" || c.status === "delivered") {
        let contact = "";
        try {
          const [pc] = await sb.rpc("provider_contact_for", { p_commission: c.id });
          if (pc) contact = `<p class="acct-contact"><strong>${esc(pc.studio)}</strong>${pc.phone ? " · " + esc(pc.phone) : ""}${pc.email ? " · " + esc(pc.email) : ""}</p>`;
        } catch (e) { /* not available */ }
        actions = contact;
        if (c.status === "delivered" && !paid("balance") && c.quote_cents > c.deposit_cents) {
          actions += `<button class="btn btn-solid" data-pay="balance" data-c="${esc(c.id)}">Pay balance: ${money(c.quote_cents - c.deposit_cents, c.currency)}</button>`;
        }
        if (c.status === "delivered" && !reviewed.has(c.id)) {
          actions += `
            <form class="review-form" data-c="${esc(c.id)}">
              <h4>How did it go?</h4>
              <div class="stars-pick" role="radiogroup" aria-label="Rating">
                ${[5, 4, 3, 2, 1].map((n) => `<label class="check"><input type="radio" name="rating-${esc(c.id)}" value="${n}" ${n === 5 ? "checked" : ""}><span>${"★".repeat(n)}</span></label>`).join("")}
              </div>
              <div class="field"><label for="rv-${esc(c.id)}">Your review (shown with your first name and last initial)</label><textarea id="rv-${esc(c.id)}" rows="3" maxlength="1500" required></textarea></div>
              <button class="btn btn-ghost" type="submit">Post review</button>
            </form>`;
        }
      }
      return `
        <div class="acct-sub">
          <div class="acct-row"><strong>${esc(providerName(c.provider_id))}</strong>${pill(c.status)}</div>
          <p>${esc(c.description)}</p>
          <p class="acct-money">Quote ${money(c.quote_cents, c.currency)} &nbsp;·&nbsp; Deposit ${money(c.deposit_cents, c.currency)}${feeNote}</p>
          ${actions}
        </div>`;
    };

    const requestCards = await Promise.all(requests.map(async (r) => {
      const mineC = commissions.filter((c) => c.request_id === r.id);
      const intros = r.introductions || [];
      return `
        <article class="acct-card">
          <div class="acct-row"><h3>${esc(r.piece_type)}</h3>${pill(r.status)}</div>
          <p class="acct-meta">${esc(r.area_label)} &nbsp;·&nbsp; Sent ${day(r.created_at)}</p>
          ${r.description ? `<p>${esc(r.description)}</p>` : ""}
          ${await photoThumbs("request-photos", (r.request_photos || []).map((p) => p.path))}
          <h4>Artisans</h4>
          ${intros.length ? intros.map((i) => threadHTML(r.id, i.provider_id, `Messages with ${providerName(i.provider_id)}`)).join("")
            : `<p class="acct-meta">Our concierge will introduce you to artisans suited to this piece, usually within one business day.</p>`}
          ${mineC.length ? `<h4>Quotes</h4>${(await Promise.all(mineC.map(commissionCard))).join("")}` : ""}
          ${r.status === "open" ? `<button class="btn btn-link" data-close="${esc(r.id)}">Close this request</button>` : ""}
        </article>`;
    }));

    shell(me, `Welcome, <em>${esc((self.full_name || "").split(" ")[0] || "friend")}.</em>`, `
      <section class="acct-section">
        <h2>Your pieces</h2>
        ${requestCards.join("") || `<p class="acct-meta">You haven't sent a request yet.</p>`}
      </section>

      <section class="acct-section">
        <h2>Send a new request</h2>
        <form class="acct-card acct-form" id="new-request">
          <div class="field"><label for="nr-piece">The piece</label>
            <select id="nr-piece">${["Sofa or settee", "Armchair or wingback", "Dining chairs (set)", "Chaise or daybed", "Ottoman or bench", "Headboard", "Something else"].map((o) => `<option>${o}</option>`).join("")}</select></div>
          <div class="field"><label for="nr-loc">Where is the piece?</label><input id="nr-loc" placeholder="City or ZIP" maxlength="80" required></div>
          <div class="field field-wide"><label for="nr-story">What should we know?</label><textarea id="nr-story" rows="3" maxlength="3000"></textarea></div>
          <div class="field field-wide"><label for="nr-photos">Photos (up to 8)</label><input id="nr-photos" type="file" accept="image/*" multiple></div>
          <p class="privacy-note field-wide">Artisans see the piece and its general area only. Please don't put contact details in the description.</p>
          <button class="btn btn-solid" type="submit">Send request</button>
        </form>
      </section>

      <section class="acct-section">
        <h2>Your details</h2>
        <p class="privacy-note">Private. Shared only with the artisan you choose, after you pay their deposit, so they can collect and deliver your piece.</p>
        <form class="acct-card acct-form" id="client-details">
          <div class="field"><label for="cd-name">Full name</label><input id="cd-name" maxlength="160" value="${esc(self.full_name)}"></div>
          <div class="field"><label for="cd-phone">Phone</label><input id="cd-phone" type="tel" maxlength="40" value="${esc(self.phone)}"></div>
          <div class="field field-wide"><label for="cd-street">Street address (for collection)</label><input id="cd-street" maxlength="200" autocomplete="street-address" value="${esc(self.street_address)}"></div>
          <div class="field"><label for="cd-city">City</label><input id="cd-city" maxlength="80" value="${esc(self.city)}"></div>
          <div class="field"><label for="cd-zip">ZIP</label><input id="cd-zip" maxlength="20" autocomplete="postal-code" value="${esc(self.postal_code)}"></div>
          <button class="btn btn-solid" type="submit">Save details</button>
        </form>
      </section>`);

    wireThreads(me.user.id, "Artisan");

    root.addEventListener("click", async (e) => {
      const pay = e.target.closest("[data-pay]");
      const cancel = e.target.closest("[data-cancel]");
      const close = e.target.closest("[data-close]");
      if (pay) {
        busy(pay, "Opening secure checkout…", async () => {
          const { url } = await sb.fn("create-checkout", { commission_id: pay.dataset.c, kind: pay.dataset.pay });
          if (!/^https:\/\/checkout\.stripe\.com\//.test(url)) throw new Error("Checkout couldn't be opened.");
          location.href = url;
        });
      } else if (cancel) {
        if (!confirm("Decline this quote?")) return;
        busy(cancel, "Declining…", async () => { await sb.rpc("cancel_commission", { p_commission: cancel.dataset.cancel }); start(); });
      } else if (close) {
        if (!confirm("Close this request? Artisans will no longer be able to quote on it.")) return;
        busy(close, "Closing…", async () => { await sb.update("requests", `id=eq.${close.dataset.close}`, { status: "closed" }); start(); });
      }
    });

    $$(".review-form", root).forEach((f) => f.addEventListener("submit", (e) => {
      e.preventDefault();
      busy($('button[type="submit"]', f), "Posting…", async () => {
        await sb.rpc("leave_review", {
          p_commission: f.dataset.c,
          p_rating: Number($('input[type="radio"]:checked', f).value),
          p_body: $("textarea", f).value.trim()
        });
        toast("Thank you. Your review is posted.");
        start();
      });
    }));

    $("#new-request").addEventListener("submit", (e) => {
      e.preventDefault();
      const loc = $("#nr-loc").value.trim();
      const place = HH.resolveLocation(loc);
      busy($('button[type="submit"]', e.target), "Sending…", async () => {
        await HH.createRequest({
          piece_type: $("#nr-piece").value,
          description: $("#nr-story").value.trim(),
          area_label: place ? (place.near || place.label) + " area" : loc,
          files: Array.from($("#nr-photos").files || []).slice(0, 8)
        });
        toast("Your request is sent. Our concierge will introduce you to artisans soon.");
        start();
      });
    });

    $("#client-details").addEventListener("submit", (e) => {
      e.preventDefault();
      busy($('button[type="submit"]', e.target), "Saving…", async () => {
        await sb.update("clients", `id=eq.${me.user.id}`, {
          full_name: $("#cd-name").value.trim(), phone: $("#cd-phone").value.trim(),
          street_address: $("#cd-street").value.trim(), city: $("#cd-city").value.trim(),
          postal_code: $("#cd-zip").value.trim()
        });
        toast("Your details are saved.");
      });
    });
  }

  /* =========================================================
     Artisan (provider) dashboard
     ========================================================= */
  async function renderProvider(me) {
    const [pRows, settingsRows] = await Promise.all([
      sb.get("providers", `select=*&owner_id=eq.${me.user.id}`),
      sb.get("platform_settings", "select=fee_bps,fee_payer,deposit_bps")
    ]);
    const p = pRows[0];
    const settings = settingsRows[0] || { fee_bps: 1500, fee_payer: "provider", deposit_bps: 5000 };
    const [privRows, photos, intros, commissions] = await Promise.all([
      sb.get("provider_private", `select=*&provider_id=eq.${p.id}`),
      sb.get("provider_photos", `select=*&provider_id=eq.${p.id}&order=position.asc,created_at.asc`),
      sb.get("introductions", `select=request_id,created_at,requests(id,piece_type,description,area_label,status,created_at,request_photos(path))&provider_id=eq.${p.id}&order=created_at.desc`),
      sb.get("commissions", `select=*,payments(kind,status,amount_cents,platform_fee_cents)&provider_id=eq.${p.id}&order=created_at.desc`)
    ]);
    const priv = privRows[0] || {};
    // RLS returns only clients this artisan is engaged with (deposit paid).
    const clientIds = [...new Set(commissions.filter((c) => ["active", "delivered"].includes(c.status)).map((c) => c.client_id))];
    const clients = clientIds.length ? await sb.get("clients", `select=*&id=in.(${clientIds.join(",")})`) : [];
    const clientOf = (id) => clients.find((c) => c.id === id);

    const youKeep = (cents) => settings.fee_payer === "provider" ? cents - Math.round(cents * settings.fee_bps / 10000) : cents;
    const earned = commissions.flatMap((c) => c.payments || []).filter((x) => x.status === "paid")
      .reduce((s, x) => s + x.amount_cents - (settings.fee_payer === "provider" ? x.platform_fee_cents : 0), 0);

    const steps = [
      [p.approved, "Studio visit and approval", "Our artisan relations team will arrange a visit."],
      [p.published, "Profile published", "Fill in your profile below and switch on “Published”."],
      [priv.payouts_enabled, "Payouts set up", "Connect a bank account with Stripe so you can be paid."]
    ];

    const requestCards = await Promise.all(intros.map(async (i) => {
      const r = i.requests;
      if (!r) return "";
      const mineC = commissions.filter((c) => c.request_id === r.id);
      const live = mineC.find((c) => c.status !== "cancelled");
      return `
        <article class="acct-card">
          <div class="acct-row"><h3>${esc(r.piece_type)}</h3>${pill(r.status)}</div>
          <p class="acct-meta">${esc(r.area_label)} &nbsp;·&nbsp; Introduced ${day(i.created_at)}</p>
          ${r.description ? `<p>${esc(r.description)}</p>` : ""}
          ${await photoThumbs("request-photos", (r.request_photos || []).map((x) => x.path))}
          ${threadHTML(r.id, p.id, "Messages with the client")}
          ${mineC.map((c) => {
            // Client details belong only on commissions the client has paid into.
            const cl = ["active", "delivered"].includes(c.status) ? clientOf(c.client_id) : null;
            return `
              <div class="acct-sub">
                <div class="acct-row"><strong>Your quote</strong>${pill(c.status)}</div>
                <p>${esc(c.description)}</p>
                <p class="acct-money">Quote ${money(c.quote_cents, c.currency)} &nbsp;·&nbsp; Deposit ${money(c.deposit_cents, c.currency)}</p>
                ${cl ? `
                  <div class="acct-contact">
                    <p class="eyebrow eyebrow-tight">Client, for collection and delivery only</p>
                    <p><strong>${esc(cl.full_name)}</strong><br>${esc(cl.phone)}${cl.phone && cl.email ? " · " : ""}${esc(cl.email)}<br>${esc(cl.street_address)}${cl.city ? ", " + esc(cl.city) : ""} ${esc(cl.postal_code)}</p>
                  </div>` : (c.status === "proposed" || c.status === "awaiting_deposit")
                    ? `<p class="privacy-note">The client's name, contact details and address appear here once they pay the deposit.</p>` : ""}
                ${c.status === "active" ? `<button class="btn btn-solid" data-deliver="${esc(c.id)}">Mark as delivered</button>` : ""}
                ${c.status === "proposed" ? `<button class="btn btn-link" data-cancel="${esc(c.id)}">Withdraw quote</button>` : ""}
              </div>`;
          }).join("")}
          ${!live && r.status === "open" ? `
            <form class="quote-form acct-form" data-request="${esc(r.id)}">
              <div class="field field-wide"><label for="q-d-${esc(r.id)}">Scope of work</label><textarea id="q-d-${esc(r.id)}" rows="3" maxlength="3000" required placeholder="What you'll do, fabric, timing, collection…"></textarea></div>
              <div class="field"><label for="q-a-${esc(r.id)}">Quote (USD)</label><input id="q-a-${esc(r.id)}" type="number" min="10" step="1" required></div>
              <p class="acct-meta q-calc field-wide"></p>
              <button class="btn btn-solid" type="submit">Send quote</button>
            </form>` : ""}
        </article>`;
    }));

    const metroOpts = HH.metros.map((m) => `<option value="${m.key}" ${p.metro === m.key ? "selected" : ""}>${esc(m.name)}</option>`).join("");
    const specs = HH.specialties.map((s) => `<label class="check"><input type="checkbox" name="spec" value="${esc(s)}" ${(p.specialties || []).includes(s) ? "checked" : ""}><span>${esc(s)}</span></label>`).join("");
    const toggle = (id, on, label) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span>${label}</span></label>`;

    shell(me, `Welcome, <em>${esc((p.display_name || "").split(" ")[0] || "artisan")}.</em>`, `
      <section class="acct-section">
        <ol class="acct-steps">
          ${steps.map(([done, t, hint]) => `<li class="${done ? "done" : ""}"><strong>${t}</strong><span>${done ? "Done" : hint}</span></li>`).join("")}
        </ol>
        ${priv.payouts_enabled ? "" : `<button class="btn btn-solid" id="payouts">Set up payouts with Stripe</button>`}
        ${p.published && p.approved ? `<a class="btn btn-link" href="provider.html?id=${encodeURIComponent(p.id)}">View your public profile →</a>` : ""}
        <p class="acct-money">Paid to you so far: <strong>${money(earned)}</strong> &nbsp;·&nbsp; Hand &amp; Heirloom Co. fee: ${settings.fee_bps / 100}%${settings.fee_payer === "client" ? " (paid by the client)" : ""}</p>
      </section>

      <section class="acct-section">
        <h2>Requests for you</h2>
        ${requestCards.join("") || `<p class="acct-meta">No requests yet. Once your studio is approved and published, clients and our concierge can introduce you to pieces.</p>`}
      </section>

      <section class="acct-section" id="profile">
        <h2>Public profile</h2>
        <p class="privacy-note">Everything in this section appears on your public page once you publish and your studio is approved.</p>
        <form class="acct-card acct-form" id="profile-form">
          <div class="field"><label for="pf-name">Your name</label><input id="pf-name" maxlength="80" value="${esc(p.display_name)}" required></div>
          <div class="field"><label for="pf-studio">Studio name</label><input id="pf-studio" maxlength="120" value="${esc(p.studio)}" required></div>
          <div class="field"><label for="pf-city">City, as shown</label><input id="pf-city" maxlength="80" value="${esc(p.city)}" placeholder="e.g. Charleston, SC" required></div>
          <div class="field"><label for="pf-metro">Nearest of our cities (for distance search)</label><select id="pf-metro"><option value="">Choose…</option>${metroOpts}</select></div>
          <div class="field"><label for="pf-since">At the bench since</label><input id="pf-since" type="number" min="1940" max="2100" value="${esc(p.since)}"></div>
          <div class="field"><label for="pf-lead">Lead time (weeks)</label><input id="pf-lead" type="number" min="1" max="104" value="${esc(p.lead_weeks)}"></div>
          <div class="field"><label for="pf-pieces">Pieces restored</label><input id="pf-pieces" type="number" min="0" max="100000" value="${esc(p.pieces)}"></div>
          <div class="field field-wide"><label for="pf-bio">About your studio</label><textarea id="pf-bio" rows="4" maxlength="2000">${esc(p.bio)}</textarea></div>
          <fieldset class="field-wide edit-specs"><legend>Specialties</legend><div>${specs}</div></fieldset>
          <fieldset class="field-wide edit-specs"><legend>Show on my public page</legend>
            <div>${toggle("pf-show-phone", p.show_phone, "My phone number")}${toggle("pf-show-email", p.show_email, "My email")}${toggle("pf-show-web", p.show_website, "My website")}</div>
          </fieldset>
          <div class="field-wide">${toggle("pf-published", p.published, "<strong>Published</strong>: show my profile to clients")}</div>
          <button class="btn btn-solid" type="submit">Save profile</button>
        </form>
      </section>

      <section class="acct-section">
        <h2>Photos of your work</h2>
        <p class="privacy-note">Clients choose an artisan by their hands as much as their finished pieces. Show the craft in progress (tying springs, stitching, tufting, refinishing) as well as the piece returned. Your first workmanship photo is your cover.</p>
        ${[
          ["process", "At the bench", "Workmanship: your hands, tools and the piece in progress.", "No workmanship photos yet."],
          ["finished", "Finished pieces", "The piece returned to its home.", "No finished pieces yet."]
        ].map(([kind, title, hint, empty]) => {
          const set = photos.filter((ph) => (ph.kind || "finished") === kind);
          return `
          <div class="acct-card">
            <div class="acct-row"><h3>${title}</h3>
              <label class="btn btn-ghost upload-btn">Add photos<input type="file" class="pp-upload" data-kind="${kind}" accept="image/*" multiple hidden></label>
            </div>
            <p class="acct-meta">${hint}</p>
            <ol class="edit-photos pp-list" data-kind="${kind}">
              ${set.map((ph, i) => `
                <li class="edit-photo" data-id="${esc(ph.id)}" data-path="${esc(ph.path)}">
                  <img src="${esc(sb.publicUrl("portfolio", ph.path))}" alt="">
                  ${i === 0 && kind === "process" ? `<span class="cover-tag">Cover</span>` : ""}
                  <input type="text" value="${esc(ph.caption)}" maxlength="200" aria-label="Caption" data-caption>
                  <div class="edit-photo-actions">
                    <button type="button" data-up ${i === 0 ? "disabled" : ""} aria-label="Move earlier">↑</button>
                    <button type="button" data-down ${i === set.length - 1 ? "disabled" : ""} aria-label="Move later">↓</button>
                    <button type="button" data-switch="${kind === "process" ? "finished" : "process"}">${kind === "process" ? "Move to finished" : "Move to bench"}</button>
                    <button type="button" data-del aria-label="Remove photo">Remove</button>
                  </div>
                </li>`).join("") || `<li class="edit-empty">${empty}</li>`}
            </ol>
          </div>`;
        }).join("")}
      </section>

      <section class="acct-section">
        <h2>Private details</h2>
        <p class="privacy-note">Never shown publicly. Your phone, email and website appear on your page only if you switch them on above. Bank details are held by Stripe, not by us.</p>
        <form class="acct-card acct-form" id="private-form">
          <div class="field"><label for="pv-legal">Legal name</label><input id="pv-legal" maxlength="160" value="${esc(priv.legal_name)}"></div>
          <div class="field"><label for="pv-phone">Phone</label><input id="pv-phone" type="tel" maxlength="40" value="${esc(priv.phone)}"></div>
          <div class="field"><label for="pv-email">Contact email</label><input id="pv-email" type="email" maxlength="254" value="${esc(priv.email)}"></div>
          <div class="field"><label for="pv-web">Website (https://…)</label><input id="pv-web" type="url" maxlength="300" pattern="https://.*" value="${esc(priv.website)}"></div>
          <div class="field field-wide"><label for="pv-street">Studio street address</label><input id="pv-street" maxlength="200" value="${esc(priv.street_address)}"></div>
          <div class="field"><label for="pv-zip">ZIP</label><input id="pv-zip" maxlength="20" value="${esc(priv.postal_code)}"></div>
          <button class="btn btn-solid" type="submit">Save private details</button>
        </form>
      </section>`);

    wireThreads(me.user.id, "Client");

    const payouts = $("#payouts");
    if (payouts) payouts.addEventListener("click", () => busy(payouts, "Opening Stripe…", async () => {
      const { url } = await sb.fn("connect-onboarding", {});
      if (!/^https:\/\/connect\.stripe\.com\//.test(url)) throw new Error("Stripe couldn't be opened.");
      location.href = url;
    }));

    $$(".quote-form", root).forEach((f) => {
      const amount = $('input[type="number"]', f);
      const calc = $(".q-calc", f);
      amount.addEventListener("input", () => {
        const cents = Math.round(Number(amount.value) * 100);
        if (!cents) { calc.textContent = ""; return; }
        const dep = Math.round(cents * settings.deposit_bps / 10000);
        calc.textContent = `Client pays a ${money(dep)} deposit to move forward. You receive ${money(youKeep(cents))} in total after the ${settings.fee_bps / 100}% platform fee${settings.fee_payer === "client" ? " (paid by the client)" : ""}.`;
      });
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        busy($('button[type="submit"]', f), "Sending…", async () => {
          await sb.rpc("propose_commission", {
            p_request: f.dataset.request,
            p_description: $("textarea", f).value.trim(),
            p_quote_cents: Math.round(Number(amount.value) * 100)
          });
          toast("Your quote is sent.");
          start();
        });
      });
    });

    root.addEventListener("click", (e) => {
      const deliver = e.target.closest("[data-deliver]");
      const cancel = e.target.closest("[data-cancel]");
      if (deliver) {
        if (!confirm("Mark this piece as delivered? The client will be asked to pay the balance and leave a review.")) return;
        busy(deliver, "Saving…", async () => { await sb.rpc("mark_delivered", { p_commission: deliver.dataset.deliver }); start(); });
      } else if (cancel) {
        if (!confirm("Withdraw this quote?")) return;
        busy(cancel, "Withdrawing…", async () => { await sb.rpc("cancel_commission", { p_commission: cancel.dataset.cancel }); start(); });
      }
    });

    $("#profile-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const metro = HH.metros.find((m) => m.key === $("#pf-metro").value);
      const num = (id) => ($(id).value === "" ? null : Number($(id).value));
      busy($('button[type="submit"]', e.target), "Saving…", async () => {
        await sb.update("providers", `id=eq.${p.id}`, {
          display_name: $("#pf-name").value.trim(), studio: $("#pf-studio").value.trim(),
          city: $("#pf-city").value.trim(), metro: metro ? metro.key : null,
          lat: metro ? metro.lat : null, lng: metro ? metro.lng : null,
          since: num("#pf-since"), lead_weeks: num("#pf-lead"), pieces: num("#pf-pieces"),
          bio: $("#pf-bio").value.trim(),
          specialties: $$('input[name="spec"]:checked', e.target).map((c) => c.value),
          show_phone: $("#pf-show-phone").checked, show_email: $("#pf-show-email").checked,
          show_website: $("#pf-show-web").checked, published: $("#pf-published").checked
        });
        toast(p.approved ? "Your profile is saved." : "Saved. It will appear publicly once your studio is approved.");
      });
    });

    $("#private-form").addEventListener("submit", (e) => {
      e.preventDefault();
      busy($('button[type="submit"]', e.target), "Saving…", async () => {
        await sb.update("provider_private", `provider_id=eq.${p.id}`, {
          legal_name: $("#pv-legal").value.trim() || null, phone: $("#pv-phone").value.trim() || null,
          email: $("#pv-email").value.trim() || null, website: $("#pv-web").value.trim() || null,
          street_address: $("#pv-street").value.trim() || null, postal_code: $("#pv-zip").value.trim() || null
        });
        toast("Private details saved.");
      });
    });

    // Portfolio photos: two sets, workmanship ("process") and finished pieces.
    $$(".pp-upload", root).forEach((input) => input.addEventListener("change", async (e) => {
      const kind = input.dataset.kind;
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      let pos = photos.filter((ph) => (ph.kind || "finished") === kind).length;
      for (const f of files) {
        try {
          const blob = await HH.shrinkImage(f);
          const path = `${p.id}/${HH.randomName()}`;
          await sb.upload("portfolio", path, blob);
          await sb.insert("provider_photos", { provider_id: p.id, path, caption: "", position: pos++, kind });
        } catch (err) { toast(`Couldn't add ${f.name}: ${err.message}`); }
      }
      start();
    }));
    $$(".pp-list", root).forEach((list) => {
    list.addEventListener("change", (e) => {
      const li = e.target.closest("[data-id]");
      if (li && e.target.matches("[data-caption]")) {
        sb.update("provider_photos", `id=eq.${li.dataset.id}`, { caption: e.target.value.trim() })
          .then(() => toast("Caption saved.")).catch((err) => toast(err.message));
      }
    });
    list.addEventListener("click", (e) => {
      const li = e.target.closest("[data-id]");
      if (!li) return;
      const items = $$("[data-id]", list);
      const i = items.indexOf(li);
      if (e.target.closest("[data-del]")) {
        if (!confirm("Remove this photo from your profile?")) return;
        busy(e.target, "Removing…", async () => {
          await sb.remove("provider_photos", `id=eq.${li.dataset.id}`);
          await sb.removeFile("portfolio", li.dataset.path).catch(() => {});
          start();
        });
        return;
      }
      const sw = e.target.closest("[data-switch]");
      if (sw) {
        const to = sw.dataset.switch;
        const end = photos.filter((ph) => (ph.kind || "finished") === to).length;
        busy(sw, "Moving…", async () => {
          await sb.update("provider_photos", `id=eq.${li.dataset.id}`, { kind: to, position: end });
          start();
        });
        return;
      }
      const j = e.target.closest("[data-up]") ? i - 1 : e.target.closest("[data-down]") ? i + 1 : null;
      if (j != null && items[j]) {
        busy(e.target, "…", async () => {
          await sb.update("provider_photos", `id=eq.${li.dataset.id}`, { position: j });
          await sb.update("provider_photos", `id=eq.${items[j].dataset.id}`, { position: i });
          start();
        });
      }
    });
    });
  }

  /* =========================================================
     Admin dashboard (concierge)
     ========================================================= */
  async function renderAdmin(me) {
    const [providers, requests, settings] = await Promise.all([
      sb.get("providers", "select=id,display_name,studio,city,approved,published,created_at,provider_private(email,phone,payouts_enabled)&order=created_at.desc"),
      sb.get("requests", "select=*,introductions(provider_id),request_photos(path)&status=eq.open&order=created_at.asc"),
      sb.get("platform_settings", "select=*")
    ]);
    const s = settings[0] || {};
    const publicOpts = HH.artisans.map((a) => `<option value="${esc(a.id)}">${esc(a.studio)} · ${esc(a.city)}</option>`).join("");
    const reqCards = await Promise.all(requests.map(async (r) => {
      const intro = (r.introductions || []).map((i) => providerName(i.provider_id));
      return `
        <article class="acct-card">
          <div class="acct-row"><h3>${esc(r.piece_type)}</h3><span class="acct-meta">${esc(r.area_label)} · ${day(r.created_at)}</span></div>
          ${r.description ? `<p>${esc(r.description)}</p>` : ""}
          ${await photoThumbs("request-photos", (r.request_photos || []).map((x) => x.path))}
          <p class="acct-meta">Introduced: ${intro.length ? intro.map(esc).join(", ") : "nobody yet"}</p>
          <form class="intro-form acct-row" data-request="${esc(r.id)}">
            <label class="sr-only" for="in-${esc(r.id)}">Artisan</label>
            <select id="in-${esc(r.id)}">${publicOpts}</select>
            <button class="btn btn-ghost" type="submit">Introduce</button>
          </form>
        </article>`;
    }));
    const pv = (x) => (Array.isArray(x.provider_private) ? x.provider_private[0] : x.provider_private) || {};

    shell(me, "Concierge", `
      <section class="acct-section">
        <h2>Open requests</h2>
        ${reqCards.join("") || `<p class="acct-meta">No open requests.</p>`}
      </section>
      <section class="acct-section">
        <h2>Studios</h2>
        <div class="acct-card table-wrap">
          <table class="acct-table">
            <thead><tr><th>Studio</th><th>City</th><th>Contact</th><th>Published</th><th>Payouts</th><th>Approved</th></tr></thead>
            <tbody>${providers.map((x) => `
              <tr>
                <td><strong>${esc(x.studio || "(no name yet)")}</strong><br><span class="acct-meta">${esc(x.display_name)}</span></td>
                <td>${esc(x.city)}</td>
                <td>${esc(pv(x).email)}<br>${esc(pv(x).phone)}</td>
                <td>${x.published ? "Yes" : "No"}</td>
                <td>${pv(x).payouts_enabled ? "Ready" : "Not set up"}</td>
                <td><button class="btn btn-ghost" data-approve="${esc(x.id)}" data-to="${x.approved ? "false" : "true"}">${x.approved ? "Revoke" : "Approve"}</button></td>
              </tr>`).join("")}</tbody>
          </table>
        </div>
      </section>
      <section class="acct-section">
        <h2>Fee settings</h2>
        <p class="acct-money">Platform fee ${s.fee_bps / 100}% paid by the ${esc(s.fee_payer)} &nbsp;·&nbsp; Deposit ${s.deposit_bps / 100}% of the quote</p>
        <p class="acct-meta">Change these in Supabase (Table editor → platform_settings). Quotes already sent keep the fee they were made with.</p>
      </section>`);

    $$(".intro-form", root).forEach((f) => f.addEventListener("submit", (e) => {
      e.preventDefault();
      busy($("button", f), "Introducing…", async () => {
        await sb.rpc("introduce_provider", { p_request: f.dataset.request, p_provider: $("select", f).value });
        toast("Introduced.");
        start();
      });
    }));
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-approve]");
      if (!b) return;
      busy(b, "Saving…", async () => {
        await sb.rpc("admin_set_provider_approved", { p_provider: b.dataset.approve, p_approved: b.dataset.to === "true" });
        start();
      });
    });
  }

  /* =========================================================
     Start
     ========================================================= */
  let rendering = false;
  async function start() {
    if (rendering) return;
    rendering = true;
    // Replace the page so old click handlers don't pile up.
    const fresh = root.cloneNode(false);
    root.replaceWith(fresh);
    root = fresh;
    try {
      const me = await HH.myAccount();
      if (!me) return renderAuth(params.get("role") ? "signup" : "signin");
      if (me.role === "provider") await renderProvider(me);
      else if (me.role === "admin") await renderAdmin(me);
      else await renderClient(me);
      HH.observe && HH.observe(document);
    } catch (e) {
      root.innerHTML = `<p class="track-hint">${esc(e.message || "We couldn't load your account.")}</p>
        <button class="btn btn-ghost" id="retry">Try again</button>`;
      $("#retry").addEventListener("click", start);
    } finally {
      rendering = false;
    }
  }
  const linkType = sb.takeSessionFromUrl();
  if (params.get("paid") === "deposit") toast("Thank you. Your deposit is being confirmed, and your artisan will be in touch to arrange collection.");
  if (params.get("paid") === "balance") toast("Thank you. Your balance is paid.");
  if (params.get("payouts") === "done") toast("Thanks. Stripe is confirming your payout details.");
  if (linkType === "recovery") renderSetPassword();
  else start();
});
