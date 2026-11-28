/* Hand & Heirloom Co.: artisan directory, profile pages and profile editor */
HH.whenReady(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const attr = (s) => esc(s).replace(/\(/g, "%28").replace(/\)/g, "%29");
  const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  const stars = (n) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
  const avg = (a) => a.reviews && a.reviews.length ? a.reviews.reduce((s, r) => s + r.rating, 0) / a.reviews.length : a.rating;
  const toast = (m) => HH.toast ? HH.toast(m) : alert(m);

  function revealAll(root) {
    // Content rendered after load: fade it in on the next frame.
    requestAnimationFrame(() => $$(".reveal", root).forEach((el) => el.classList.add("in")));
  }

  /* =========================================================
     Directory (providers.html)
     ========================================================= */
  const dir = $("#directory");
  if (dir) {
    let specialty = "All";
    const chips = $("#dir-chips");
    ["All", ...HH.specialties].forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = s;
      b.setAttribute("aria-pressed", s === specialty);
      b.addEventListener("click", () => {
        specialty = s;
        $$(".chip", chips).forEach((c) => c.setAttribute("aria-pressed", c === b));
        renderDir();
      });
      chips.appendChild(b);
    });

    function renderDir() {
      const q = $("#dir-search").value.trim().toLowerCase();
      const list = HH.artisans
        .filter((a) => specialty === "All" || a.specialties.includes(specialty))
        .filter((a) => !q || [a.name, a.studio, a.city].join(" ").toLowerCase().includes(q))
        .sort((x, y) => x.name.localeCompare(y.name));
      $("#dir-status").innerHTML = `<strong>${list.length}</strong> ${list.length === 1 ? "artisan" : "artisans"}`;
      dir.innerHTML = list.length ? list.map((a, i) => `
        <a class="dir-card" href="provider.html?id=${a.id}">
          <div class="dir-cover ${a.fabric}">
            ${a.gallery[0] ? `<img src="${attr(a.gallery[0].src)}" alt="${esc(a.gallery[0].caption || "")}" loading="lazy">` : ""}
            <span class="dir-count">${a.gallery.length} photos</span>
          </div>
          <div class="dir-body">
            <span class="card-studio">${esc(a.studio)}</span>
            <h3>${esc(a.name)}</h3>
            <span class="card-city">${esc(a.city)}</span>
            <div class="dir-foot">
              <span class="stars" aria-label="${avg(a).toFixed(1)} out of 5">${stars(avg(a))}</span>
              <span>${a.reviews.length} client ${a.reviews.length === 1 ? "review" : "reviews"}</span>
            </div>
          </div>
        </a>`).join("") : `<p class="empty">No artisans match that search.</p>`;
      $$(".dir-card", dir).forEach((c, i) => (c.style.animationDelay = i * 0.05 + "s"));
    }
    $("#dir-search").addEventListener("input", renderDir);
    renderDir();
  }

  /* =========================================================
     Profile (provider.html?id=...)
     ========================================================= */
  const root = $("#profile");
  if (!root) return;

  const id = new URLSearchParams(location.search).get("id");
  let a = HH.artisans.find((x) => x.id === id);

  if (!a) {
    root.innerHTML = `<section class="page-top"><div class="section-head"><p class="eyebrow">Our Artisans</p>
      <h1 class="page-title">We couldn't find <em>that studio.</em></h1>
      <p class="section-sub"><a href="providers.html">See all of our artisans →</a></p></div></section>`;
    $("#nav-request").hidden = true;
    return;
  }

  function renderProfile() {
    document.title = `${a.name}, ${a.studio} — Hand & Heirloom Co.`;
    const years = a.since ? new Date().getFullYear() - a.since : "—";
    const rating = avg(a);
    const cover = a.gallery[0];
    // Contact details appear only if the artisan chose to share them.
    const contact = [
      a.phone ? `<a href="tel:${attr(a.phone.replace(/[^\d+]/g, ""))}">${esc(a.phone)}</a>` : "",
      a.email ? `<a href="mailto:${attr(a.email)}">${esc(a.email)}</a>` : "",
      a.website && /^https:\/\//.test(a.website) ? `<a href="${attr(a.website)}" rel="noopener nofollow" target="_blank">Website</a>` : ""
    ].filter(Boolean);
    root.innerHTML = `
      <section class="pro-hero page-top">
        <div class="pro-hero-copy">
          <p class="eyebrow reveal">${esc(a.studio)} &nbsp;·&nbsp; ${esc(a.city)}</p>
          <h1 class="page-title reveal">${esc(a.name)}</h1>
          <p class="lede reveal">${esc(a.bio)}</p>
          <ul class="pro-facts reveal">
            <li><strong>${years}</strong><span>years at the bench</span></li>
            <li><strong>${(a.pieces || 0).toLocaleString()}</strong><span>pieces restored</span></li>
            <li><strong>${rating ? rating.toFixed(1) : "New"}</strong><span>${a.reviews.length} client reviews</span></li>
            <li><strong>${a.leadWeeks ? "~" + a.leadWeeks + " wks" : "—"}</strong><span>current lead time</span></li>
          </ul>
          <p class="pro-specs reveal">${a.specialties.map((s) => `<span>${esc(s)}</span>`).join("")}</p>
          ${contact.length ? `<p class="pro-contact reveal">${contact.join(" &nbsp;·&nbsp; ")}</p>` : ""}
          <div class="home-actions reveal">
            <button class="btn btn-solid" data-request>Request a consultation</button>
            <button class="btn btn-link" id="edit-open">Is this your studio? Edit profile</button>
          </div>
        </div>
        <figure class="pro-cover reveal ${a.fabric}">
          ${cover ? `<img src="${attr(cover.src)}" alt="${esc(cover.caption || "")}" data-photo="0">` : `<span class="card-initials">${initials(a.name)}</span>`}
        </figure>
      </section>

      <section class="pro-work" id="work">
        <header class="section-head reveal">
          <p class="eyebrow">The Work</p>
          <h2>From <em>the bench.</em></h2>
        </header>
        ${a.gallery.length ? `<div class="gallery">
          ${a.gallery.map((p, i) => `
            <figure class="gallery-item reveal">
              <button type="button" data-photo="${i}" aria-label="View larger: ${esc(p.caption || "photo " + (i + 1))}">
                <img src="${attr(p.src)}" alt="${esc(p.caption || "")}" loading="lazy">
              </button>
              ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}
            </figure>`).join("")}
        </div>` : `<p class="empty">Photos of ${esc(a.name.split(" ")[0])}'s work are coming soon.</p>`}
      </section>

      <section class="pro-reviews" id="reviews">
        <header class="section-head reveal">
          <p class="eyebrow">Client Reviews</p>
          <h2>In their <em>clients' words.</em></h2>
          <p class="section-sub"><span class="stars">${stars(rating)}</span> &nbsp;${rating.toFixed(1)} from ${a.reviews.length} completed commissions. Only clients whose commission has been delivered can leave a review.</p>
        </header>
        <div class="review-list">
          ${a.reviews.map((r) => `
            <figure class="review reveal">
              <span class="stars" aria-label="${r.rating} out of 5">${stars(r.rating)}</span>
              <blockquote>“${esc(r.text)}”</blockquote>
              <figcaption><strong>${esc(r.author)}</strong><span>${esc(r.piece)} &nbsp;·&nbsp; ${esc(r.date)}</span></figcaption>
            </figure>`).join("")}
        </div>
      </section>`;
    revealAll(root);
  }
  renderProfile();

  /* ---------- Consultation request ---------- */
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-request], #nav-request")) HH.openArtisan && HH.openArtisan(a.id);
  });

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox");
  let lbIndex = 0;
  function showPhoto(i) {
    const n = a.gallery.length;
    lbIndex = (i + n) % n;
    const p = a.gallery[lbIndex];
    $("#lb-img").src = p.src;
    $("#lb-img").alt = p.caption || "";
    $("#lb-cap").textContent = `${p.caption || ""}  ·  ${lbIndex + 1} of ${n}`;
    if (!lb.open) lb.showModal();
  }
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-photo]");
    if (t && a.gallery.length) showPhoto(Number(t.dataset.photo));
  });
  $(".lb-prev").addEventListener("click", () => showPhoto(lbIndex - 1));
  $(".lb-next").addEventListener("click", () => showPhoto(lbIndex + 1));
  $(".modal-close", lb).addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showPhoto(lbIndex - 1);
    if (e.key === "ArrowRight") showPhoto(lbIndex + 1);
  });

  /* =========================================================
     Profile editor
     ========================================================= */
  const ed = $("#editor");
  let draft = null; // working copy of the gallery while editing

  function openEditor() {
    $("#e-studio").value = a.studio;
    $("#e-city").value = a.city;
    $("#e-lead").value = a.leadWeeks;
    $("#e-since").value = a.since;
    $("#e-bio").value = a.bio;
    $("#e-specs").innerHTML = HH.specialties.map((s, i) => `
      <label class="check"><input type="checkbox" value="${esc(s)}" ${a.specialties.includes(s) ? "checked" : ""}><span>${esc(s)}</span></label>`).join("");
    draft = a.gallery.map((p) => ({ ...p }));
    renderPhotos();
    ed.showModal();
    $(".modal-body", ed).scrollTop = 0;
  }

  function renderPhotos() {
    $("#e-photos").innerHTML = draft.length ? draft.map((p, i) => `
      <li class="edit-photo">
        <img src="${attr(p.src)}" alt="">
        ${i === 0 ? `<span class="cover-tag">Cover</span>` : ""}
        <input type="text" value="${esc(p.caption || "")}" data-cap="${i}" placeholder="Caption, e.g. Louis XV bergère in silk velvet" aria-label="Caption for photo ${i + 1}">
        <div class="edit-photo-actions">
          <button type="button" data-move="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Move earlier">↑</button>
          <button type="button" data-move="${i}" data-dir="1" ${i === draft.length - 1 ? "disabled" : ""} aria-label="Move later">↓</button>
          <button type="button" data-remove="${i}" aria-label="Remove photo">Remove</button>
        </div>
      </li>`).join("") : `<li class="edit-empty">No photos yet. Add a few of your finest pieces.</li>`;
  }

  $("#e-photos").addEventListener("input", (e) => {
    const i = e.target.dataset.cap;
    if (i != null) draft[i].caption = e.target.value;
  });
  $("#e-photos").addEventListener("click", (e) => {
    const mv = e.target.closest("[data-move]");
    const rm = e.target.closest("[data-remove]");
    if (mv) {
      const i = Number(mv.dataset.move), j = i + Number(mv.dataset.dir);
      [draft[i], draft[j]] = [draft[j], draft[i]];
      renderPhotos();
    } else if (rm) {
      draft.splice(Number(rm.dataset.remove), 1);
      renderPhotos();
    }
  });

  // Shrink uploads so they fit in browser storage (about 1600px, JPEG).
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 1600;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
      img.src = url;
    });
  }
  $("#e-upload").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      try { draft.push({ src: await shrink(f), caption: "" }); }
      catch (err) { toast(`Couldn't read ${f.name}.`); }
    }
    e.target.value = "";
    renderPhotos();
  });

  function saveEdits(changes) {
    const all = HH.loadProfileEdits();
    all[a.id] = changes;
    try {
      localStorage.setItem(HH.PROFILE_STORE, JSON.stringify(all));
      return true;
    } catch (err) {
      return false;
    }
  }

  $("#edit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const specs = $$("#e-specs input:checked").map((c) => c.value);
    if (!specs.length) return toast("Choose at least one specialty.");
    const changes = {
      studio: $("#e-studio").value.trim(),
      city: $("#e-city").value.trim(),
      leadWeeks: Number($("#e-lead").value),
      since: Number($("#e-since").value),
      bio: $("#e-bio").value.trim(),
      specialties: specs,
      gallery: draft.filter((p) => p.src)
    };
    if (!saveEdits(changes)) {
      return toast("Those photos are too large to save in this browser. Try removing one or two.");
    }
    Object.assign(a, changes);
    ed.close();
    renderProfile();
    toast("Your profile has been saved.");
  });

  $("#e-reset").addEventListener("click", () => {
    if (!confirm("Remove your changes and restore the original profile?")) return;
    const all = HH.loadProfileEdits();
    delete all[a.id];
    try { localStorage.setItem(HH.PROFILE_STORE, JSON.stringify(all)); } catch (err) { /* ignore */ }
    Object.assign(a, JSON.parse(JSON.stringify(HH.originals.find((x) => x.id === a.id))));
    ed.close();
    renderProfile();
    toast("Original profile restored.");
  });

  root.addEventListener("click", (e) => {
    if (!e.target.closest("#edit-open")) return;
    // Live site: artisans edit their profile from their own signed-in account.
    if (HH.live) location.href = "account.html#profile";
    else openEditor();
  });
  $(".modal-close", ed).addEventListener("click", () => ed.close());
  if (!HH.live && new URLSearchParams(location.search).get("edit") === "1") openEditor();
});
