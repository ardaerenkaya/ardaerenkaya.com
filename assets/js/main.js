(function () {
  "use strict";
  const root = document.documentElement;
  const base = root.dataset.base || ".";
  const works = Array.isArray(window.WORKS) ? window.WORKS.filter((w) => w && w.title) : null;
  const contact = window.CONTACT || { email: "", links: [] };
  /* Motion is on unless the visitor asked their device for less of it. */
  const motionOk = matchMedia("(prefers-reduced-motion: no-preference)").matches && "animate" in Element.prototype;
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const safeUrl = (u) => (/^(https?:|mailto:)/i.test(u) ? u : "#");

  const slugify = (s) =>
    String(s).replace(/ı/g, "i").replace(/İ/g, "I").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  /* Turns a public link into an embeddable player. Returns null for services that can't be embedded. */
  function player(url) {
    const u = String(url || "").trim();
    let m;
    if ((m = u.match(/(?:youtu\.be\/|[?&]v=|youtube\.com\/(?:embed|shorts|live)\/)([\w-]{11})/)))
      return {
        name: "YouTube", kind: /\/shorts\//.test(u) ? "tall" : "video",
        src: `https://www.youtube.com/embed/${m[1]}?rel=0&playsinline=1`,
        thumb: `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg`, poster: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`,
        url: /\/shorts\//.test(u) ? `https://www.youtube.com/shorts/${m[1]}` : `https://www.youtube.com/watch?v=${m[1]}`
      };
    if ((m = u.match(/youtube\.com\/playlist\?.*?list=([\w-]+)/)))
      return { name: "YouTube", kind: "video", src: `https://www.youtube.com/embed/videoseries?list=${m[1]}`, url: `https://www.youtube.com/playlist?list=${m[1]}` };
    if ((m = u.match(/vimeo\.com\/(?:.*\/)?(\d{6,})(?:\/([0-9a-f]{8,}))?/))) {
      const h = m[2] || (u.match(/[?&]h=([0-9a-f]+)/) || [])[1];
      return { name: "Vimeo", kind: "video", src: `https://player.vimeo.com/video/${m[1]}?dnt=1${h ? `&h=${h}` : ""}`, url: `https://vimeo.com/${m[1]}${h ? `/${h}` : ""}` };
    }
    if ((m = u.match(/open\.spotify\.com\/(?:intl-[\w-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/(\w+)/)))
      return { name: "Spotify", kind: "audio", height: /track|episode|show/.test(m[1]) ? 152 : 352, src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, url: `https://open.spotify.com/${m[1]}/${m[2]}` };
    if (/^https?:\/\/(www\.|m\.)?soundcloud\.com\/[^/]+\/[^/]+/.test(u)) {
      const clean = u.split("?")[0].replace("//m.", "//");
      return { name: "SoundCloud", kind: "audio", height: /\/sets\//.test(u) ? 380 : 166, src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(clean)}&color=%23000000&show_teaser=false`, url: clean };
    }
    if ((m = u.match(/music\.apple\.com\/(\w\w)\/(album|song|playlist|music-video)\/(.+)/)))
      return { name: "Apple Music", kind: "audio", height: /[?&]i=/.test(u) || m[2] === "song" ? 175 : 450, src: `https://embed.music.apple.com/${m[1]}/${m[2]}/${m[3]}`, url: u };
    if ((m = u.match(/deezer\.com\/(?:\w\w\/)?(track|album|playlist)\/(\d+)/)))
      return { name: "Deezer", kind: "audio", height: m[1] === "track" ? 150 : 350, src: `https://widget.deezer.com/widget/auto/${m[1]}/${m[2]}`, url: `https://www.deezer.com/${m[1]}/${m[2]}` };
    return null;
  }

  const linkName = (u) => {
    const known = [["spotify", "Spotify"], ["music.apple", "Apple Music"], ["apps.apple", "App Store"], ["play.google", "Google Play"],
      ["youtu", "YouTube"], ["soundcloud", "SoundCloud"], ["bandcamp", "Bandcamp"], ["vimeo", "Vimeo"], ["deezer", "Deezer"], ["tidal", "TIDAL"], ["netflix", "Netflix"], ["mubi", "MUBI"], ["imdb", "IMDb"], ["instagram", "Instagram"], ["steampowered", "Steam"]];
    const hit = known.find(([k]) => u.includes(k));
    return hit ? hit[1] : u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  };

  /* ── One work ── */
  function workItem(w, id) {
    const main = w.link || w.youtube || "";
    const p = player(main);
    const image = w.image ? (/^(https?:|blob:|data:)/.test(w.image) ? w.image : `${base}/assets/images/${encodeURIComponent(w.image)}`) : /^https?:/.test(w.cover || "") ? w.cover : "";
    const thumb = image || (p && p.thumb) || "";
    const links = (w.links || []).map((l) => (Array.isArray(l) ? l : [linkName(l), l]));
    if (main) links.unshift(p ? [p.name, p.url] : [linkName(main), main]);

    const li = document.createElement("li");
    li.className = "work";
    li.id = id;
    li.dataset.category = w.category || "";
    li.innerHTML = `
      <div class="work-row">
        <div class="work-thumb">${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" decoding="async">` : `<span>${esc(String(w.title).trim().charAt(0))}</span>`}</div>
        <h3 class="work-title"><button type="button" aria-expanded="false" aria-controls="${id}-panel">${esc(w.title)}</button></h3>
        <p class="work-client">${esc(w.client)}</p>
        <p class="work-role">${esc(w.role)}${w.year ? `<span>${esc(w.year)}</span>` : ""}</p>
        <span class="work-sign" aria-hidden="true"></span>
      </div>
      <div class="work-panel" id="${id}-panel" hidden><div class="work-inner">
        <div class="work-media${p ? ` is-${p.kind}` : ""}"></div>
        <div class="work-info">
          ${w.text ? `<p>${esc(w.text)}</p>` : ""}
          ${links.length ? `<ul class="work-links">${links.map(([n, u]) => `<li><a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul>` : ""}
        </div>
      </div></div>`;

    const button = li.querySelector("button");
    const panel = li.querySelector(".work-panel");
    const media = li.querySelector(".work-media");

    function fillMedia() {
      if (p && p.name === "YouTube" && location.protocol === "file:")
        /* YouTube refuses to play inside pages opened from the computer (error 153), so the cover links to the video instead. */
        media.innerHTML = `<a class="local-video" aria-label="${esc(w.title)}, YouTube" href="${esc(p.url)}" target="_blank" rel="noopener">${p.poster ? `<img src="${esc(p.poster)}" alt="">` : ""}</a>`;
      else if (p)
        media.innerHTML = `<iframe src="${esc(p.src)}" title="${esc(w.title)}, ${p.name}"${p.height ? ` height="${p.height}"` : ""} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
      else media.innerHTML = image ? `<img src="${esc(image)}" alt="${esc(w.title)}">` : "";
      media.hidden = !p && !image;
    }

    let motion = null;
    li.toggle = (open, animate) => {
      if (motion) motion.cancel();
      motion = null;
      button.setAttribute("aria-expanded", String(open));
      li.classList.toggle("is-open", open);
      if (open) {
        fillMedia();
        panel.hidden = false;
      }
      /* The player exists only while the work is open, so closing it stops the sound. */
      const done = () => {
        if (open) return;
        panel.hidden = true;
        media.innerHTML = "";
      };
      if (!animate || !motionOk) return done();
      const frames = [{ height: "0px", opacity: 0 }, { height: `${panel.scrollHeight}px`, opacity: 1 }];
      const run = panel.animate(open ? frames : frames.reverse(), { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
      motion = run;
      run.onfinish = () => { if (motion === run) { motion = null; done(); } };
    };
    return li;
  }

  /* ── Lists ── */
  function renderList(list) {
    if (!works) {
      list.outerHTML = `<p class="notice">The list of works could not be loaded. You can find recent work on <a href="https://www.youtube.com/@ArdaErenKaya">YouTube</a>.</p>`;
      console.error("works.js okunamadı. Son eklenen blokta eksik virgül, tırnak veya parantez olabilir.");
      return;
    }
    const seen = {};
    const items = works.map((w) => {
      const s = slugify(w.title) || "work";
      seen[s] = (seen[s] || 0) + 1;
      return workItem(w, seen[s] > 1 ? `${s}-${seen[s]}` : s);
    });
    const limit = Number(list.dataset.works) || items.length;
    items.slice(0, limit).forEach((li) => list.append(li));

    const openOnly = (target) => $$(".work.is-open", list).forEach((o) => o !== target && o.toggle(false));

    list.addEventListener("click", (e) => {
      const button = e.target.closest(".work-title button");
      if (!button) return;
      const li = button.closest(".work");
      const open = !li.classList.contains("is-open");
      const before = li.getBoundingClientRect().top;
      openOnly(li);
      /* Keep the clicked row where it was when a work above it closes. */
      window.scrollBy({ top: li.getBoundingClientRect().top - before, behavior: "instant" });
      li.toggle(open, true);
      history.replaceState(null, "", open ? `#${li.id}` : location.pathname + location.search);
    });

    const openFromHash = () => {
      const li = items.find((i) => i.id === decodeURIComponent(location.hash.slice(1)));
      if (!li || !li.isConnected) return;
      li.hidden = false;
      openOnly(li);
      li.toggle(true);
      li.scrollIntoView({ block: "start", behavior: "instant" });
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    renderFilters(list);
  }

  function renderFilters(list) {
    const bar = document.querySelector("[data-filters]");
    if (!bar) return;
    const names = ["All", ...new Set(works.map((w) => w.category).filter(Boolean))];
    bar.innerHTML = names.map((n, i) => `<button type="button" aria-pressed="${i === 0}">${esc(n)}</button>`).join("");
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const apply = () => {
        $$("button", bar).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        $$(".work", list).forEach((li) => {
          li.hidden = b.textContent !== "All" && li.dataset.category !== b.textContent;
          if (li.hidden && li.classList.contains("is-open")) li.toggle(false);
        });
      };
      if (motionOk && document.startViewTransition) document.startViewTransition(apply);
      else apply();
    });
  }

  /* ── Contact links ── */
  function renderContact() {
    const link = ([n, u]) => `<li><a href="${esc(safeUrl(u))}" target="_blank" rel="me noopener">${esc(n)}</a></li>`;
    $$("[data-socials]").forEach((ul) => (ul.innerHTML = contact.links.map(link).join("")));
    $$("[data-contact]").forEach((ul) => {
      const mail = contact.email ? `<li><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>` : "";
      ul.innerHTML = mail + contact.links.filter(([n]) => n !== "GitHub").map(link).join("");
    });
  }

  /* ── Theme ── */
  function bindTheme() {
    const button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    const sync = () => button.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
    button.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("arda-theme", root.dataset.theme); } catch (e) {}
      sync();
    });
    sync();
  }

  /* Opened straight from the computer (file://), folder links need index.html. */
  function fixLocalLinks() {
    if (location.protocol !== "file:") return;
    $$("a[href]").forEach((a) => {
      const h = a.getAttribute("href");
      if (!/^[a-z]+:|^#/i.test(h)) a.setAttribute("href", h.replace(/\/(#|$)/, "/index.html$1"));
    });
  }

  /* ── Things settle into place the first time they are scrolled to ── */
  function revealOnScroll() {
    if (!motionOk || !("IntersectionObserver" in window)) return;
    const items = $$("[data-works] .work, .reveal");
    const seen = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--wait", `${n++ * 60}ms`);
        e.target.classList.remove("is-waiting");
        seen.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    items.forEach((el) => {
      if (el.classList.contains("is-open")) return;
      el.classList.add("can-reveal", "is-waiting");
      seen.observe(el);
    });
  }

  window.AEK = { workItem, slugify, player };
  bindTheme();
  renderContact();
  $$("[data-works]").forEach(renderList);
  revealOnScroll();
  fixLocalLinks();
  $$("[data-year]").forEach((el) => (el.textContent = Math.max(2027, new Date().getFullYear())));
})();
