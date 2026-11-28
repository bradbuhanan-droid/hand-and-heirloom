/* Hand & Heirloom Co. — interactions */
HH.whenReady(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = (name) => String(name || "").split(/\s+/).map((w) => w[0] || "").slice(0, 2).join("");
  const byId = (id) => HH.artisans.find((a) => a.id === id);

  /* ---------- Profile edits made in preview mode (saved in this browser) ---------- */
  HH.PROFILE_STORE = "hh.profiles";
  HH.loadProfileEdits = function () {
    try { return JSON.parse(localStorage.getItem(HH.PROFILE_STORE)) || {}; } catch (e) { return {}; }
  };
  HH.originals = JSON.parse(JSON.stringify(HH.artisans));
  if (!HH.live) {
    const edits = HH.loadProfileEdits();
    HH.artisans.forEach((a) => { if (edits[a.id]) Object.assign(a, edits[a.id]); });
  }

  const fmtRating = (a) => (a.rating ? "★ " + a.rating.toFixed(2) : "New to the house");
  const yearsAt = (a) => (a.since ? new Date().getFullYear() - a.since + " years" : "—");
  HH.fmtRating = fmtRating;

  // An artisan is represented by their workmanship first (hands at the
  // bench), falling back to a finished piece.
  const coverPhoto = (a) => (a.process && a.process[0]) || (a.gallery && a.gallery[0]) || null;
  HH.coverPhoto = coverPhoto;

  // Cover photos are set from script (not inline style attributes) so the
  // page's Content-Security-Policy can block all inline styles.
  const coverStyle = (a) => coverPhoto(a) ? ` data-cover="${esc(coverPhoto(a).src)}"` : "";
  function applyCovers(root) {
    $$("[data-cover]", root).forEach((el) => {
      const src = el.dataset.cover;
      if (!/^(https:\/\/|data:image\/)/.test(src)) return; // only real image URLs
      el.style.backgroundImage = `url("${src.replace(/["\\\n]/g, "")}")`;
      el.classList.add("has-cover");
    });
  }
  HH.coverStyle = coverStyle;

  /* ---------- Large horizontal carousels ---------- */
  // items: [{ src, caption }]. With `set`, slides open in the page's photo viewer.
  HH.carouselHTML = function (items, { label = "Photos", set = "" } = {}) {
    if (!items || !items.length) return "";
    return `
      <div class="carousel" data-carousel role="region" aria-roledescription="carousel" aria-label="${esc(label)}">
        <div class="carousel-track" tabindex="0">
          ${items.map((p, i) => `
            <figure class="slide" aria-roledescription="slide" aria-label="${i + 1} of ${items.length}">
              ${set
                ? `<button type="button" class="slide-media" data-set="${esc(set)}" data-index="${i}" aria-label="View larger: ${esc(p.caption || "photo " + (i + 1))}">`
                : `<div class="slide-media">`}
                <img src="${esc(p.src)}" alt="${esc(p.caption || "")}" loading="${i < 2 ? "eager" : "lazy"}">
              ${set ? "</button>" : "</div>"}
              ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}
            </figure>`).join("")}
        </div>
        <div class="carousel-controls">
          <button type="button" class="carousel-prev" aria-label="Previous photo">←</button>
          <span class="carousel-count" aria-live="polite"></span>
          <button type="button" class="carousel-next" aria-label="Next photo">→</button>
        </div>
      </div>`;
  };

  HH.initCarousels = function (root = document) {
    $$("[data-carousel]:not([data-ready])", root).forEach((c) => {
      c.dataset.ready = "1";
      const track = $(".carousel-track", c);
      const slides = $$(".slide", c);
      const prev = $(".carousel-prev", c);
      const next = $(".carousel-next", c);
      const count = $(".carousel-count", c);
      if (slides.length < 2) { $(".carousel-controls", c).hidden = true; return; }

      const pad = () => parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
      const current = () => {
        let best = 0, dist = Infinity;
        slides.forEach((s, i) => {
          const d = Math.abs(s.offsetLeft - pad() - track.scrollLeft);
          if (d < dist) { dist = d; best = i; }
        });
        return best;
      };
      const go = (i) => {
        const n = Math.max(0, Math.min(slides.length - 1, i));
        track.scrollTo({ left: slides[n].offsetLeft - pad(), behavior: "smooth" });
      };
      const update = () => {
        const i = current();
        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
        count.textContent = `${atEnd ? slides.length : i + 1} / ${slides.length}`;
        prev.disabled = track.scrollLeft <= 4;
        next.disabled = atEnd;
      };
      prev.addEventListener("click", () => go(current() - 1));
      next.addEventListener("click", () => go(current() + 1));
      track.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(current() + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(current() - 1); }
      });
      let ticking = false;
      track.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { update(); ticking = false; });
      }, { passive: true });
      window.addEventListener("resize", update);
      update();
    });
  };

  const state = { origin: null, radius: 150, specialty: "All" };
  let openArtisanRef = null; // set by the modal block, used by the finder

  /* ---------- Storage (preview-mode commissions) ---------- */
  const STORE = "hh.commissions";
  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function save(ref, data) {
    const all = loadSaved();
    all[ref] = data;
    try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) { /* private mode: keep in memory only */ }
    HH.commissions[ref] = data;
  }
  if (!HH.live) Object.assign(HH.commissions, loadSaved());

  /* ---------- Nav ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toggle = $(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open);
    });
    $$(".nav-links a, a.nav-cta").forEach((a) => a.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }));
  }

  /* ---------- Reveal on scroll ---------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }), { threshold: 0, rootMargin: "0px 0px -60px 0px" })
    : null;
  function observe(root = document) {
    $$(".reveal:not(.in)", root).forEach((el, i) => {
      el.style.transitionDelay = (el.closest(".hero") ? i * 0.12 : 0) + "s";
      io ? io.observe(el) : el.classList.add("in");
    });
  }
  observe();
  HH.observe = observe;

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 4200);
  }
  HH.toast = toast;

  /* ---------- Location ---------- */
  function inRange(prefix, range) {
    const [lo, hi] = range.split("-").map(Number);
    return prefix >= lo && prefix <= (hi ?? lo);
  }
  function resolveLocation(text) {
    const q = text.trim().toLowerCase();
    if (!q) return null;
    const digits = q.replace(/\D/g, "");
    if (digits.length >= 3) {
      const p = Number(digits.slice(0, 3));
      const m = HH.metros.find((m) => m.zip.some((r) => inRange(p, r)));
      return m ? { lat: m.lat, lng: m.lng, label: `ZIP ${digits.slice(0, 5)}`, near: m.name } : null;
    }
    const m = HH.metros.find((m) => m.name.toLowerCase().includes(q) || q.includes(m.name.toLowerCase().split(",")[0]));
    if (m) return { lat: m.lat, lng: m.lng, label: m.name };
    const a = HH.artisans.find((a) => a.city && a.city.toLowerCase().includes(q) && a.lat != null);
    if (a) return { lat: a.lat, lng: a.lng, label: a.city };
    return null;
  }
  HH.resolveLocation = resolveLocation;
  function miles(a, b) {
    if (b.lat == null || b.lng == null) return Infinity; // studio hasn't set its city yet
    const R = 3958.8, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ---------- Finder (clients page) ---------- */
  const chipsEl = $("#chips");
  if (chipsEl) {
  ["All", ...HH.specialties].forEach((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = s;
    b.setAttribute("aria-pressed", s === state.specialty);
    b.addEventListener("click", () => {
      state.specialty = s;
      $$(".chip", chipsEl).forEach((c) => c.setAttribute("aria-pressed", c === b));
      render();
    });
    chipsEl.appendChild(b);
  });

  function cardHTML(a, dist) {
    const distLabel = dist == null || !isFinite(dist) ? "" : `<span class="card-distance">${dist < 1 ? "< 1" : Math.round(dist)} mi</span>`;
    return `
      <button class="card" data-artisan="${esc(a.id)}" aria-label="View ${esc(a.studio)}">
        <div class="card-swatch ${a.fabric}"${coverStyle(a)}>
          ${distLabel}
          <span class="card-initials">${esc(initials(a.name))}</span>
        </div>
        <div class="card-body">
          <span class="card-studio">${esc(a.studio)}</span>
          <h3>${esc(a.name)}</h3>
          <span class="card-city">${esc(a.city)}</span>
          <div class="card-tags">${a.specialties.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
          <div class="card-foot">
            <span>${a.since ? "Since " + a.since : ""}</span>
            <span>${fmtRating(a)}${a.pieces ? " · " + a.pieces.toLocaleString() + " pieces" : ""}</span>
          </div>
        </div>
      </button>`;
  }

  function render() {
    const results = $("#results");
    const status = $("#finder-status");
    let list = HH.artisans.filter((a) => state.specialty === "All" || a.specialties.includes(state.specialty));
    let note = "";

    if (state.origin && !list.length) {
      // Nobody to show at all, e.g. a brand-new live site, or a craft no studio offers yet.
      note = HH.artisans.length
        ? `No studios offer ${esc(state.specialty)} yet. Try another craft, or <a href="#" data-open-commission>send us your request</a> and our concierge will find the right hands.`
        : `Our studios are joining now. <a href="#" data-open-commission>Send us your request</a> and our concierge will find the right artisan for your piece.`;
      results.innerHTML = "";
    } else if (state.origin) {
      list = list.map((a) => ({ a, d: miles(state.origin, a) })).sort((x, y) => x.d - y.d);
      const within = list.filter((x) => x.d <= state.radius);
      const where = esc(state.origin.label) + (state.origin.near ? ` (near ${esc(state.origin.near)})` : "");
      if (within.length) {
        note = `<strong>${within.length}</strong> ${within.length === 1 ? "studio" : "studios"} within ${state.radius > 9999 ? "any distance" : state.radius + " miles"} of ${where}.`;
        list = within;
      } else {
        list = list.slice(0, 3);
        note = `No studios within ${state.radius} miles of ${where} yet. Here are the nearest. <strong>We collect and deliver nationwide.</strong>`;
      }
      results.innerHTML = list.map((x) => cardHTML(x.a, x.d)).join("");
    } else {
      note = `Showing all <strong>${list.length}</strong> studios${state.specialty !== "All" ? ` specializing in ${esc(state.specialty)}` : ""}. Enter a city or ZIP to see who is closest.`;
      results.innerHTML = list.length
        ? list.map((a) => cardHTML(a, null)).join("")
        : `<p class="empty">No studios match that craft yet.</p>`;
      if (!HH.artisans.length) {
        note = `Our studios are joining now. <a href="#" data-open-commission>Send us your request</a> and our concierge will find the right artisan for your piece.`;
        results.innerHTML = "";
      }
    }
    if (HH.loadError) note = "We couldn't load our artisans just now. Please refresh the page in a moment.";
    status.innerHTML = note;
    $$(".card", results).forEach((c, i) => (c.style.animationDelay = i * 0.06 + "s"));
    applyCovers(results);
  }

  function search(text) {
    const origin = resolveLocation(text);
    if (!origin) {
      state.origin = null;
      render();
      $("#finder-status").innerHTML = `We couldn't place “${esc(text)}”. Try a city such as <strong>Charleston</strong> or a 5-digit ZIP, or browse every studio below.`;
      return;
    }
    state.origin = origin;
    render();
  }

  $("#finder-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.radius = Number($("#finder-radius").value);
    // Already located by the browser: keep that position rather than reading the text.
    if ($("#finder-loc").value === "My location" && state.origin && state.origin.label === "your location") { render(); return; }
    search($("#finder-loc").value);
  });
  $("#finder-radius").addEventListener("change", (e) => {
    state.radius = Number(e.target.value);
    if (state.origin) render();
  });
  $("#use-location").addEventListener("click", () => {
    if (!navigator.geolocation) return toast("Location isn't available in this browser.");
    $("#finder-status").textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.origin = { lat: pos.coords.latitude, lng: pos.coords.longitude, label: "your location" };
        $("#finder-loc").value = "My location";
        render();
      },
      () => { render(); toast("We couldn't access your location. Try a city or ZIP instead."); },
      { timeout: 8000 }
    );
  });

  $("#results").addEventListener("click", (e) => {
    const card = e.target.closest("[data-artisan]");
    if (card && openArtisanRef) openArtisanRef(card.dataset.artisan);
  });
  render();
  }

  /* ---------- Modal (clients and profile pages) ---------- */
  const modal = $("#modal");
  if (modal) {
  const body = $("#modal-body");
  function openModal(html) {
    body.innerHTML = html;
    applyCovers(body);
    body.scrollTop = 0;
    if (!modal.open) modal.showModal();
  }
  $(".modal-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });

  const pieceOptions = ["Sofa or settee", "Armchair or wingback", "Dining chairs (set)", "Chaise or daybed", "Ottoman or bench", "Headboard", "Something else"].map((o) => `<option>${o}</option>`).join("");

  // Preview mode: the original demo form (nothing is sent).
  function previewFields(withLocation) {
    return `
      <div class="field"><label for="c-piece">The piece</label><select id="c-piece" required>${pieceOptions}</select></div>
      <div class="field"><label for="c-story">What should we know?</label><textarea id="c-story" rows="3" placeholder="Its age, its story, the fabric you're dreaming of…"></textarea></div>
      <div class="row">
        <div class="field"><label for="c-name">Your name</label><input id="c-name" required></div>
        <div class="field"><label for="c-email">Email</label><input id="c-email" type="email" required></div>
      </div>
      ${withLocation ? `<div class="field"><label for="c-loc">Where is the piece?</label><input id="c-loc" placeholder="City or ZIP" required></div>` : ""}
      <div class="field"><label for="c-ship">Logistics</label>
        <select id="c-ship">
          <option>Atelier Courier — local</option>
          <option selected>White-Glove Freight</option>
          <option>Museum Crate — by quote</option>
          <option>I'll bring it to the studio</option>
        </select>
      </div>
      <p class="preview-note"><strong>Preview site.</strong> Requests aren't sent to our concierge yet. Your details stay in this browser only.</p>
      <button class="btn btn-solid" type="submit">Request a consultation</button>`;
  }

  // Live site: requests come from a signed-in client account. The form asks
  // only about the piece. Name and contact details stay private until the
  // client chooses an artisan and pays the deposit.
  function liveFields() {
    return `
      <div class="field"><label for="c-piece">The piece</label><select id="c-piece" required>${pieceOptions}</select></div>
      <div class="field"><label for="c-story">What should we know?</label><textarea id="c-story" rows="3" maxlength="3000" placeholder="Its age, its story, the fabric you're dreaming of…"></textarea></div>
      <div class="field"><label for="c-loc">Where is the piece?</label><input id="c-loc" placeholder="City or ZIP" maxlength="80" required></div>
      <div class="field"><label for="c-photos">Photos of the piece (up to 8)</label><input id="c-photos" type="file" accept="image/*" multiple></div>
      <p class="privacy-note">Artisans see your piece and its general area. They never see your name, contact details or address until you choose one and pay the deposit. Please don't put contact details in the description.</p>
      <button class="btn btn-solid" type="submit">Send request</button>`;
  }

  let viewer; // undefined = not checked yet; null = signed out
  async function whoAmI() {
    if (viewer === undefined) {
      try { viewer = await HH.myAccount(); } catch (e) { viewer = null; }
    }
    return viewer;
  }
  function signInPrompt(role) {
    if (role) {
      return `<p class="privacy-note">Requests are made from a client account. You're signed in as ${role === "admin" ? "an admin" : "an artisan"}.</p>`;
    }
    const back = encodeURIComponent(location.pathname.split("/").pop() + location.search);
    return `
      <p class="privacy-note">To keep your details private, requests are made from your own client account.</p>
      <div class="home-actions">
        <a class="btn btn-solid" href="account.html?role=client&amp;next=${back}">Create a client account</a>
        <a class="btn btn-ghost" href="account.html?next=${back}">Sign in</a>
      </div>`;
  }
  // Puts the right content in a request form: the form itself for a signed-in
  // client, otherwise a prompt to sign in.
  async function fillForm(form, withLocation) {
    const slot = $(".form-slot", form);
    if (!HH.live) { slot.innerHTML = previewFields(withLocation); return; }
    slot.innerHTML = `<p class="privacy-note">Checking your account…</p>`;
    const me = await whoAmI();
    slot.innerHTML = me && me.role === "client" ? liveFields() : signInPrompt(me && me.role);
  }

  function openArtisan(id) {
    const a = byId(id);
    if (!a) return;
    openModal(`
      <div class="profile-hero ${a.fabric}"${coverStyle(a)}><span class="card-initials">${esc(initials(a.name))}</span></div>
      <div class="profile-grid">
        <div class="profile-main">
          <h2>${esc(a.name)}</h2>
          <span class="card-studio">${esc(a.studio)} · ${esc(a.city)}</span>
          <p>${esc(a.bio)}</p>
          <ul class="profile-facts">
            <li><span>At the bench</span><span>${yearsAt(a)}</span></li>
            <li><span>Pieces restored</span><span>${(a.pieces || 0).toLocaleString()}</span></li>
            <li><span>Client rating</span><span>${fmtRating(a)}</span></li>
            <li><span>Current lead time</span><span>${a.leadWeeks ? "about " + a.leadWeeks + " weeks" : "—"}</span></li>
            <li><span>Specialties</span><span>${a.specialties.map(esc).join(", ")}</span></li>
          </ul>
          <a class="profile-link" href="provider.html?id=${encodeURIComponent(a.id)}">See their work and client reviews →</a>
        </div>
        <div class="profile-side">
          <form class="commission-form" data-artisan="${esc(a.id)}">
            <p class="eyebrow eyebrow-tight">Begin with ${esc(a.name.split(" ")[0])}</p>
            <h3>Request a consultation</h3>
            <div class="form-slot"></div>
          </form>
        </div>
      </div>`);
    fillForm($(".commission-form", body), false);
  }

  openArtisanRef = openArtisan;
  HH.openArtisan = openArtisan;

  function openCommission() {
    openModal(`
      <div class="modal-pad">
        <p class="eyebrow">Begin a Commission</p>
        <h2>Tell us about <em>your piece.</em></h2>
        <p class="modal-intro">Our concierge will introduce you to two or three artisans suited to it, usually within one business day.</p>
        <form class="commission-form"><div class="form-slot"></div></form>
      </div>`);
    fillForm($(".commission-form", body), true);
  }
  // One listener for every "begin a commission" link, including ones added later.
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-open-commission]")) return;
    e.preventDefault();
    nav.classList.remove("open");
    openCommission();
  });

  async function submitLive(form) {
    const btn = form.querySelector('button[type="submit"]');
    const artisan = form.dataset.artisan ? byId(form.dataset.artisan) : null;
    const loc = $("#c-loc", form).value.trim();
    const place = resolveLocation(loc);
    btn.disabled = true;
    btn.textContent = "Sending…";
    try {
      await HH.createRequest({
        piece_type: $("#c-piece", form).value,
        description: $("#c-story", form).value.trim(),
        // a general area only, never the street address
        area_label: place ? (place.near || place.label) + " area" : loc,
        files: Array.from($("#c-photos", form).files || []).slice(0, 8),
        providerId: artisan ? artisan.id : null
      });
      openModal(`
        <div class="confirm">
          <p class="eyebrow">With gratitude</p>
          <h2>Your request <em>is sent.</em></h2>
          <p>${artisan ? `${esc(artisan.name)} can now see your piece` : "Our concierge will introduce you to two or three artisans suited to it, usually within one business day"}. They'll see the piece and its general area, not your name or contact details.</p>
          <a class="btn btn-solid" href="account.html">Go to my account</a>
        </div>`);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = "Send request";
      toast(err.message || "Your request couldn't be sent. Please try again.");
    }
  }

  body.addEventListener("submit", (e) => {
    const form = e.target.closest(".commission-form");
    if (!form) return;
    e.preventDefault();
    if (HH.live) { submitLive(form); return; }
    const ref = "HH-" + String(Math.floor(3000 + Math.random() * 6000));
    const artisan = form.dataset.artisan || null;
    const name = $("#c-name", form).value.trim();
    const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const a = artisan ? byId(artisan) : null;
    save(ref, {
      piece: $("#c-piece", form).value,
      artisan, eta: "To be scheduled",
      steps: [
        { label: "Request received", date: today, state: "done" },
        { label: a ? `Consultation with ${a.name}` : "Concierge introduces your artisans", date: "Within 1 business day", state: "now" },
        { label: "Commission confirmed", date: "", state: "todo" },
        { label: "White-glove collection", date: "", state: "todo" },
        { label: "In the atelier", date: "", state: "todo" },
        { label: "Delivered and placed", date: "", state: "todo" }
      ]
    });
    openModal(`
      <div class="confirm">
        <p class="eyebrow">With gratitude</p>
        <h2>Thank you, <em>${esc(name.split(" ")[0] || "friend")}.</em></h2>
        <p>${a ? `${esc(a.name)} and our concierge` : "Our concierge"} will be in touch within one business day to arrange a consultation.</p>
        <p class="preview-note"><strong>Preview site.</strong> This request was saved in this browser only and hasn't been sent to anyone yet.</p>
        <p>Your commission number:</p>
        <span class="ref">${ref}</span>
        <button class="btn btn-solid" data-track="${ref}">Open my commission journal</button>
      </div>`);
  });
  body.addEventListener("click", (e) => {
    const t = e.target.closest("[data-track]");
    if (!t) return;
    if (!$("#journal")) { location.href = `clients.html?track=${encodeURIComponent(t.dataset.track)}#logistics`; return; }
    modal.close();
    $("#track-code").value = t.dataset.track;
    track(t.dataset.track);
    $("#journal").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  /* ---------- Commission journal (preview-mode tracker) ---------- */
  function track(raw) {
    const code = raw.trim().toUpperCase().replace(/^HH-?/, "HH-");
    const out = $("#track-result");
    const c = HH.commissions[code];
    if (!c) {
      out.innerHTML = `<p class="track-hint">We couldn't find <em>${esc(raw || "that number")}</em>. Try the sample commission <a href="#" data-sample="HH-2041">HH-2041</a> or <a href="#" data-sample="HH-1187">HH-1187</a>.</p>`;
      return;
    }
    const a = c.artisan ? byId(c.artisan) : null;
    out.innerHTML = `
      <div class="track-meta">
        <div><h4>${esc(c.piece)}</h4><p>${a ? `${esc(a.studio)} · ${esc(a.city)}` : "Artisan to be introduced"}</p></div>
        <div class="eta">Expected home<strong>${esc(c.eta)}</strong></div>
      </div>
      <ol class="timeline">
        ${c.steps.map((s) => `<li class="${s.state}"><strong>${esc(s.label)}</strong><span>${esc(s.date)}</span></li>`).join("")}
      </ol>`;
  }
  if ($("#track-form") && HH.live) {
    // Real commissions are private: they're followed from the client's account.
    $("#track-form").hidden = true;
    $("#track-result").innerHTML = `<p class="track-hint">Your commissions are private to you and your artisan.</p>
      <a class="btn btn-solid" href="account.html">Sign in to follow your piece</a>`;
  } else if ($("#track-form")) {
    $("#track-form").addEventListener("submit", (e) => { e.preventDefault(); track($("#track-code").value); });
    $("#track-result").addEventListener("click", (e) => {
      const s = e.target.closest("[data-sample]");
      if (!s) return;
      e.preventDefault();
      $("#track-code").value = s.dataset.sample;
      track(s.dataset.sample);
    });
    const fromLink = new URLSearchParams(location.search).get("track");
    if (fromLink) {
      $("#track-code").value = fromLink;
      track(fromLink);
    } else {
      $("#track-result").innerHTML = `<p class="track-hint">Enter your commission number to see where your piece is, and whose hands it's in. Try <a href="#" data-sample="HH-2041">HH-2041</a>.</p>`;
    }
  }
  }

  /* ---------- Guild form (artisans page) ---------- */
  const guild = $("#guild-form");
  if (guild && HH.live) {
    guild.innerHTML = `
      <p class="field-wide">Create your artisan account to begin. You'll fill in your studio's profile, and our artisan relations team will arrange a studio visit before it goes live.</p>
      <a class="btn btn-solid field-wide" href="account.html?role=provider">Create your artisan account</a>`;
  } else if (guild) {
    guild.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#g-name").value.trim().split(" ")[0];
      e.target.reset();
      toast(`Thank you, ${name}. This is a preview, so your application wasn't sent. Applications open soon.`);
    });
  }

  /* ---------- Init ---------- */
  HH.initCarousels();
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
});
