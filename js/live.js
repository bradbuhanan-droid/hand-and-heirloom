/*
 * Hand & Heirloom Co.: connection to Supabase (sign-in, data, files, server
 * functions). A small built-in client so the site loads no outside scripts.
 *
 * If js/config.js is empty, HH.live is false and the site runs in preview
 * mode with the sample data in js/data.js.
 */
(function () {
  "use strict";

  const cfg = window.HH_CONFIG || {};
  const URL_BASE = (cfg.supabaseUrl || "").replace(/\/$/, "");
  const KEY = cfg.supabaseAnonKey || "";
  HH.live = Boolean(URL_BASE && KEY);

  // Preview mode shows invented sample studios and reviews. Say so to
  // visitors, and keep search engines from indexing them as real businesses.
  if (!HH.live) {
    const page = location.pathname.split("/").pop();
    const showsSamples = ["clients.html", "providers.html", "provider.html"].includes(page);
    if (page === "providers.html" || page === "provider.html") {
      const m = document.createElement("meta");
      m.name = "robots";
      m.content = "noindex";
      document.head.appendChild(m);
    }
    if (showsSamples) {
      document.addEventListener("DOMContentLoaded", () => {
        const main = document.querySelector("main");
        if (!main) return;
        const note = document.createElement("p");
        note.className = "preview-banner";
        note.textContent = "Preview: the studios, photos and reviews shown here are samples. Real, vetted studios will appear at launch.";
        main.prepend(note);
      });
    }
  }

  const SESSION_KEY = "hh.session";
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } },
    set(s) { try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }
  };

  class ApiError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }

  function friendly(body, status) {
    const msg = (body && (body.error_description || body.msg || body.message || body.error)) || "";
    if (status === 401 || /JWT|token/i.test(msg)) return "Please sign in again.";
    if (/Invalid login credentials/i.test(msg)) return "That email and password don't match.";
    if (/already registered/i.test(msg)) return "An account with that email already exists. Try signing in.";
    if (/not allowed|permission|row-level security|42501/i.test(msg)) return "You don't have access to that.";
    return msg || "Something went wrong. Please try again.";
  }

  async function request(path, { method = "GET", body, headers = {}, auth = true, raw = false } = {}) {
    const h = { apikey: KEY, ...headers };
    if (auth) {
      const s = await sb.session();
      h.Authorization = "Bearer " + (s ? s.access_token : KEY);
    }
    if (body !== undefined && !(body instanceof Blob) && !h["Content-Type"]) h["Content-Type"] = "application/json";
    const res = await fetch(URL_BASE + path, {
      method, headers: h,
      body: body === undefined ? undefined : (body instanceof Blob ? body : JSON.stringify(body))
    });
    if (raw) return res;
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) throw new ApiError(friendly(data, res.status), res.status);
    return data;
  }

  const sb = {
    url: URL_BASE,

    /* ---------- auth ---------- */
    async session() {
      let s = store.get();
      if (!s) return null;
      if (s.expires_at && Date.now() / 1000 > s.expires_at - 60) {
        try { s = await sb._refresh(s.refresh_token); } catch (e) { store.set(null); return null; }
      }
      return s;
    },
    _save(data) {
      const s = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
        user: data.user || null
      };
      store.set(s);
      return s;
    },
    async _refresh(token) {
      const data = await request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: token }, auth: false });
      return sb._save(data);
    },
    async user() {
      const s = await sb.session();
      if (!s) return null;
      if (!s.user) { s.user = await request("/auth/v1/user"); store.set(s); }
      return s.user;
    },
    async signUp(email, password, meta) {
      const data = await request("/auth/v1/signup", {
        method: "POST", auth: false,
        body: { email, password, data: meta },
        headers: { "Content-Type": "application/json" }
      });
      if (data && data.access_token) { sb._save(data); return { signedIn: true }; }
      return { signedIn: false }; // email confirmation required
    },
    async signIn(email, password) {
      const data = await request("/auth/v1/token?grant_type=password", { method: "POST", auth: false, body: { email, password } });
      sb._save(data);
    },
    async signOut() {
      try { await request("/auth/v1/logout", { method: "POST" }); } catch (e) { /* already signed out */ }
      store.set(null);
    },
    async sendReset(email, redirectTo) {
      await request("/auth/v1/recover?redirect_to=" + encodeURIComponent(redirectTo), { method: "POST", auth: false, body: { email } });
    },
    async setPassword(password) {
      await request("/auth/v1/user", { method: "PUT", body: { password } });
    },
    // Links in sign-up / reset emails come back with tokens in the #hash.
    takeSessionFromUrl() {
      if (!location.hash.includes("access_token=")) return null;
      const p = new URLSearchParams(location.hash.slice(1));
      sb._save({
        access_token: p.get("access_token"),
        refresh_token: p.get("refresh_token"),
        expires_in: Number(p.get("expires_in") || 3600)
      });
      history.replaceState(null, "", location.pathname + location.search);
      return p.get("type"); // "signup", "recovery", "magiclink"...
    },

    /* ---------- data ---------- */
    get(table, query = "") { return request(`/rest/v1/${table}?${query}`); },
    insert(table, row) {
      return request(`/rest/v1/${table}`, { method: "POST", body: row, headers: { Prefer: "return=representation" } });
    },
    update(table, query, patch) {
      return request(`/rest/v1/${table}?${query}`, { method: "PATCH", body: patch, headers: { Prefer: "return=representation" } });
    },
    remove(table, query) { return request(`/rest/v1/${table}?${query}`, { method: "DELETE" }); },
    rpc(fn, args = {}) { return request(`/rest/v1/rpc/${fn}`, { method: "POST", body: args }); },

    /* ---------- files ---------- */
    upload(bucket, path, blob) {
      return request(`/storage/v1/object/${bucket}/${path}`, {
        method: "POST", body: blob, headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "false" }
      });
    },
    removeFile(bucket, path) {
      return request(`/storage/v1/object/${bucket}`, { method: "DELETE", body: { prefixes: [path] } });
    },
    publicUrl(bucket, path) { return `${URL_BASE}/storage/v1/object/public/${bucket}/${path}`; },
    async signedUrl(bucket, path, seconds = 600) {
      const d = await request(`/storage/v1/object/sign/${bucket}/${path}`, { method: "POST", body: { expiresIn: seconds } });
      return URL_BASE + "/storage/v1" + d.signedURL;
    },

    /* ---------- server functions ---------- */
    fn(name, body) { return request(`/functions/v1/${name}`, { method: "POST", body }); }
  };
  HH.sb = sb;

  /* ---------- helpers shared by pages ---------- */

  // Shrinks a photo to at most 1600px and re-encodes it as JPEG. This also
  // strips hidden metadata such as the GPS location the photo was taken at.
  HH.shrinkImage = function (file, max = 1600) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("unreadable"))), "image/jpeg", 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
      img.src = url;
    });
  };

  HH.randomName = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)) + ".jpg";

  // Creates a client's request, uploads its photos, and (optionally)
  // introduces one artisan. Returns the request id.
  HH.createRequest = async function ({ piece_type, description, area_label, files = [], providerId = null }) {
    const [req] = await sb.insert("requests", { piece_type, description, area_label });
    for (const f of files) {
      const blob = await HH.shrinkImage(f);
      const path = `${req.id}/${HH.randomName()}`;
      await sb.upload("request-photos", path, blob);
      await sb.insert("request_photos", { request_id: req.id, path });
    }
    if (providerId) await sb.rpc("introduce_provider", { p_request: req.id, p_provider: providerId });
    return req.id;
  };

  HH.myAccount = async function () {
    const u = await sb.user();
    if (!u) return null;
    const rows = await sb.get("accounts", `select=role&id=eq.${u.id}`);
    return { user: u, role: rows[0] ? rows[0].role : null };
  };

  /* ---------- load public artisan data in live mode ---------- */
  const fabrics = ["f-velvet", "f-linen", "f-leather", "f-sage", "f-navy", "f-damask", "f-boucle", "f-mohair"];
  const hashIndex = (s, n) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % n;
  const monthYear = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });

  async function loadPublicArtisans() {
    const [providers, photos, reviews] = await Promise.all([
      sb.get("public_providers", "select=*"),
      sb.get("provider_photos", "select=provider_id,path,caption,position,kind&order=position.asc,created_at.asc"),
      sb.get("reviews", "select=provider_id,rating,body,author_display,piece_label,created_at&order=created_at.desc")
    ]);
    return providers.map((p) => {
      const metro = HH.metros.find((m) => m.key === p.metro);
      return {
        id: p.id,
        name: p.display_name || p.studio,
        studio: p.studio || p.display_name,
        city: p.city,
        metro: p.metro,
        lat: p.lat != null ? Number(p.lat) : (metro ? metro.lat : null),
        lng: p.lng != null ? Number(p.lng) : (metro ? metro.lng : null),
        since: p.since,
        leadWeeks: p.lead_weeks,
        pieces: p.pieces || 0,
        rating: p.rating != null ? Number(p.rating) : 0,
        fabric: fabrics[hashIndex(p.id, fabrics.length)],
        specialties: p.specialties || [],
        bio: p.bio || "",
        phone: p.phone, email: p.email, website: p.website,
        process: photos.filter((x) => x.provider_id === p.id && x.kind === "process")
          .map((x) => ({ src: sb.publicUrl("portfolio", x.path), caption: x.caption })),
        gallery: photos.filter((x) => x.provider_id === p.id && x.kind !== "process")
          .map((x) => ({ src: sb.publicUrl("portfolio", x.path), caption: x.caption })),
        reviews: reviews.filter((r) => r.provider_id === p.id).map((r) => ({
          author: r.author_display, piece: r.piece_label, text: r.body, rating: r.rating, date: monthYear(r.created_at)
        }))
      };
    });
  }

  // Pages run their code through HH.whenReady so that, in live mode, the
  // real artisans are loaded first.
  let ready;
  HH.whenReady = function (fn) {
    if (!HH.live) { fn(); return; }
    if (!ready) {
      ready = loadPublicArtisans()
        .then((list) => { HH.artisans = list; HH.commissions = {}; })
        .catch((e) => { console.error(e); HH.artisans = []; HH.commissions = {}; HH.loadError = true; });
    }
    ready.then(fn);
  };
})();
