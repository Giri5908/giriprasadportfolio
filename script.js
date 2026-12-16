
const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector("#nav-links");
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

/* PINNED SELECTED WORK STACK */
(function initSelectedWorkStack() {
  const stack = document.getElementById("selected-work-stack");
  if (!stack) return;

  const cards = Array.from(stack.querySelectorAll(".scroll-stack-card"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compactLayout = window.matchMedia("(max-width: 700px)");
  let frame = 0;

  function update() {
    frame = 0;
    const stackTop = parseFloat(getComputedStyle(stack).getPropertyValue("--stack-top")) || 112;
    const offset = parseFloat(getComputedStyle(stack).getPropertyValue("--stack-offset")) || 22;

    cards.forEach((card, index) => {
      let depth = 0;
      if (!reducedMotion.matches && !compactLayout.matches) {
        for (let next = index + 1; next < cards.length; next += 1) {
          const nextTop = cards[next].getBoundingClientRect().top;
          const coverDistance = Math.max(1, card.offsetHeight - offset);
          depth += Math.min(1, Math.max(0, (stackTop + card.offsetHeight - nextTop) / coverDistance));
        }
      }
      const scale = Math.max(0.8, 1 - depth * 0.05);
      card.style.transform = depth > 0.001 ? `scale(${scale})` : "";
      card.style.setProperty("--stack-dim", String(1 - Math.pow(0.8, depth)));
      card.style.filter = "";
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  reducedMotion.addEventListener?.("change", schedule);
  compactLayout.addEventListener?.("change", schedule);
  schedule();
})();

if (themeToggle) {
  const root = document.documentElement;
  const themeKey = "portfolio-theme";

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeToggle.setAttribute("aria-pressed", String(theme === "light"));
    themeColor?.setAttribute("content", theme === "light" ? "#f6f9fc" : "#0a192f");
  }

  let savedTheme;
  try {
    savedTheme = localStorage.getItem(themeKey);
  } catch {
    // The toggle still works when the browser blocks storage.
  }

  applyTheme(savedTheme === "light" ? "light" : "dark");
  themeToggle.hidden = false;

  themeToggle.addEventListener("click", () => {
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(theme);

    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // Keep the selected theme for this page.
    }
  });
}

menuButton?.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");

  menuButton.setAttribute(
    "aria-expanded",
    String(isOpen)
  );

  menuButton.textContent = isOpen ? "✕" : "☰";
});

navLinks?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");

    menuButton?.setAttribute("aria-expanded", "false");

    if (menuButton) {
      menuButton.textContent = "☰";
    }
  });
});

/* COVERFLOW CAROUSEL (FDE SKILLS) */

(function initSkillCoverflow() {
  const carousel = document.getElementById("skill-carousel");
  const stage = document.getElementById("skill-stage");
  if (!carousel || !stage) return;

  const cards = Array.from(stage.querySelectorAll(".skill-card"));
  const counter = document.getElementById("skill-counter");
  const prevBtn = document.getElementById("skill-prev");
  const nextBtn = document.getElementById("skill-next");
  const total = cards.length;
  if (!total) return;

  let active = 0;

  function render() {
    cards.forEach((card, index) => {
      let diff = index - active;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      card.dataset.pos = String(diff);
      card.setAttribute("aria-hidden", String(diff !== 0));
    });

    if (counter) {
      counter.textContent = `${String(active + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    }
  }

  function go(step) {
    active = (active + step + total) % total;
    render();
  }

  prevBtn?.addEventListener("click", () => go(-1));
  nextBtn?.addEventListener("click", () => go(1));

  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    }
  });

  let startX = 0;
  let dragging = false;

  stage.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
    dragging = true;
    stage.classList.add("is-dragging");
    stage.setPointerCapture(event.pointerId);
  });

  function endDrag(event) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("is-dragging");
    const distance = event.clientX - startX;
    if (Math.abs(distance) > 42) go(distance < 0 ? 1 : -1);
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  render();
})();

/* COVERFLOW CAROUSEL (COURSES & LEARNING) */

(function initCourseCoverflow() {
  const carousel = document.getElementById("course-carousel");
  const stage = document.getElementById("cc-stage");
  if (!carousel || !stage) return;

  const cards = Array.from(stage.querySelectorAll(".cc-card"));
  const titleEl = document.getElementById("cc-active-title");
  const metaEl = document.getElementById("cc-active-meta");
  const counterEl = document.getElementById("cc-counter");
  const prevBtn = document.getElementById("cc-prev");
  const nextBtn = document.getElementById("cc-next");
  const playBtn = document.getElementById("cc-play");
  const drawer = document.getElementById("cc-drawer");
  const drawerSummary = document.getElementById("cc-drawer-summary");
  const drawerTopics = document.getElementById("cc-drawer-topics");
  const drawerLink = document.getElementById("cc-drawer-link");

  const total = cards.length;
  let active = 2; // Start at 03 / 05 so two cards fan on each side
  let playing = false;
  let timer = null;
  let drawerOpen = false;

  function renderDrawer() {
    const card = cards[active];
    if (!drawer || !card) return;
    drawerSummary.textContent = card.dataset.summary || "";
    const topics = (card.dataset.topics || "").split("|").filter(Boolean);
    drawerTopics.innerHTML = topics.map((t) => `<li>${t}</li>`).join("");
    if (drawerLink) {
      drawerLink.textContent = card.dataset.linkLabel || "See Projects ↘";
      drawerLink.setAttribute("href", card.dataset.linkHref || "#work");
    }
    cards.forEach((c, i) => {
      const btn = c.querySelector(".cc-cta");
      if (btn) btn.textContent = i === active && drawerOpen ? "✕ Close Details" : "▶ View Details";
    });
  }

  function render() {
    cards.forEach((card, i) => {
      let diff = i - active;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      card.dataset.pos = String(diff);
      card.style.transform = "";
      card.setAttribute("aria-hidden", String(diff !== 0));
    });

    const current = cards[active];
    if (titleEl) titleEl.textContent = current.dataset.title || "";
    if (metaEl) metaEl.textContent = current.dataset.meta || "";
    if (counterEl) counterEl.textContent = `${String(active + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    renderDrawer();
  }

  function go(step) {
    active = (active + step + total) % total;
    render();
  }

  function setPlaying(next) {
    playing = next;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (playing) {
      timer = setInterval(() => go(1), 3000);
    }
    if (playBtn) {
      playBtn.textContent = playing ? "❚❚" : "▶";
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.setAttribute("aria-label", playing ? "Pause carousel" : "Play carousel");
    }
  }

  prevBtn?.addEventListener("click", () => {
    setPlaying(false);
    go(-1);
  });

  nextBtn?.addEventListener("click", () => {
    setPlaying(false);
    go(1);
  });

  playBtn?.addEventListener("click", () => {
    setPlaying(!playing);
  });

  cards.forEach((card, i) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".cc-cta")) {
        e.stopPropagation();
        drawerOpen = !drawerOpen;
        drawer?.classList.toggle("is-open", drawerOpen);
        drawer?.setAttribute("aria-hidden", String(!drawerOpen));
        renderDrawer();
        return;
      }
      if (i !== active) {
        setPlaying(false);
        active = i;
        render();
      }
    });
  });

  // Drag / swipe support
  let startX = 0;
  let dragging = false;
  let moved = false;

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    stage.classList.add("is-dragging");
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) moved = true;
    const centerCard = cards[active];
    if (centerCard) {
      const clamped = Math.max(-90, Math.min(90, dx * 0.55));
      centerCard.style.transform = `translate3d(${clamped}px, 0, 0) scale(1) rotateY(${clamped * 0.08}deg)`;
    }
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("is-dragging");
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 42) {
      setPlaying(false);
      go(dx < 0 ? 1 : -1);
    } else {
      render();
    }
    if (moved) {
      const blockClick = (ev) => ev.stopPropagation();
      stage.addEventListener("click", blockClick, { capture: true, once: true });
      setTimeout(() => stage.removeEventListener("click", blockClick, { capture: true }), 0);
    }
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  // Keyboard navigation
  carousel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPlaying(false);
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPlaying(false);
      go(1);
    }
  });

  render();
})();

/* FROSTED FOLDER LOOKBOOK (CERTIFICATES) */

(function initCertificateFolder() {
  const root = document.getElementById("certificate-folder");
  if (!root) return;

  const sheets = [
    {
      image: "image/certificate-html.jpg",
      alt: "HTML certificate from Fynity Innovations LLP",
      code: "Cert 01",
      title: "HTML",
      detail: "Fynity Innovations LLP",
    },
    {
      image: "image/certificate-css.jpg",
      alt: "CSS certificate from Fynity Innovations LLP",
      code: "Cert 02",
      title: "CSS",
      detail: "Fynity Innovations LLP",
    },
    {
      image: "image/certificate-django.jpg",
      alt: "Mastering Django Web Development certificate from Infosys Springboard",
      code: "Cert 03",
      title: "Django",
      detail: "Infosys Springboard",
    },
    {
      image: "image/certificate-react.jpg",
      alt: "ReactJS certificate from Infosys Springboard",
      code: "Cert 04",
      title: "ReactJS",
      detail: "Infosys Springboard",
    },
  ];

  const title = root.dataset.title || "File 01";
  const subtitle = root.dataset.subtitle || "Verified Certifications";
  const line = root.dataset.line || "Giri Prasad · 2026";
  const footer = root.dataset.footer || "Click to inspect";
  const wordmark = root.dataset.wordmark || "Folio";
  const openLabel = root.dataset.openLabel || "Open certificate folder";
  const closeLabel = root.dataset.closeLabel || "Close certificate folder";

  const ASPECT = 0.75;
  const SPINE = 0.07;
  const HINT_H = 26;
  const PRINT_RATIO = 1.36;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  const PAPER = [
    { dx: 0.05, dy: -0.04, w: 0.9, h: 0.955, r: -1.6 },
    { dx: 0.062, dy: 0.004, w: 0.94, h: 0.93, r: 1.1 },
    { dx: 0.055, dy: 0.036, w: 0.86, h: 0.96, r: -0.5 },
  ];
  const STACK = [
    { dx: -0.02, r: -2.2 },
    { dx: 0.025, r: 1.4 },
    { dx: -0.01, r: -0.8 },
    { dx: 0.015, r: 0.6 },
  ];
  const SPREAD_R = [-3, 1.6, -1.4, 2.8];
  const n = sheets.length;
  const uid = "certffl";

  function layoutFor(W, H) {
    const compact = W < 700;
    const g = compact ? 16 : W < 1100 ? 40 : 56;
    const vp = compact ? 18 : 28;
    const cy = (H - vp - HINT_H) / 2;
    const areaH = cy * 2 - vp * 2;
    const fh = Math.max(
      120,
      Math.round(
        compact
          ? Math.min(areaH / 1.14, (W - g * 2) / 1.1 / ASPECT)
          : Math.min(areaH / 1.3, H * 0.66, (W / 2 - g) / 1.23 / ASPECT),
      ),
    );
    const fw = Math.round(fh * ASPECT);
    const closed = { x: W / 2 - fw / 2, y: cy - fh / 2 };
    const cols = compact ? 2 : Math.max(1, n);
    const rows = Math.ceil(Math.max(1, n) / cols);
    const gap = Math.max(12, Math.round(fw * 0.06));
    const turn = Math.sin(((compact ? 1.5 : 3) * Math.PI) / 180) * (PRINT_RATIO / 2);
    const pw = Math.floor(
      Math.min(
        (W - g * 2 - gap * (cols - 1)) / (cols + turn * 2),
        fw * 0.66,
        compact ? (fh * 1.1 - gap * (rows - 1)) / rows / PRINT_RATIO : fw,
      ),
    );
    const ph = Math.round(pw * PRINT_RATIO);
    const cards = [];
    for (let i = 0; i < n; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const inRow = Math.min(cols, n - r * cols);
      cards.push({
        x: W / 2 + (c - (inRow - 1) / 2) * (pw + gap),
        y: cy + (r - (rows - 1) / 2) * (ph + gap),
        r: compact ? SPREAD_R[i % 4] * 0.5 : SPREAD_R[i % 4],
      });
    }
    const bcW = fw * (compact ? 0.24 : 0.27);
    const jaw = { x: closed.x + fw - (bcW * 8) / 120, y: closed.y + fh * 0.415 };
    const hintTop = H - vp - HINT_H;
    const rest = compact
      ? { x: W / 2 + fw * 0.3, y: closed.y + fh + (hintTop - closed.y - fh) * 0.52, r: -16 }
      : { x: jaw.x + fw * 0.43 + bcW * 0.92, y: closed.y + fh * 0.97, r: 18 };
    const via = compact
      ? { x: jaw.x + bcW * 0.55, y: jaw.y + (rest.y - jaw.y) * 0.35 }
      : { x: jaw.x + (rest.x - jaw.x) * 0.85, y: jaw.y };
    return { W, H, compact, g, vp, cy, fw, fh, closed, pw, ph, gap, cards, n, bcW, jaw, rest, via };
  }

  function restState(open) {
    const v = open ? 1 : 0;
    return {
      cover: v,
      vc: 0,
      clip: v,
      vk: 0,
      prints: Array.from({ length: n }, () => v),
      vp: Array.from({ length: n }, () => 0),
    };
  }

  function step(S, open, ms) {
    let left = Math.min(ms, 100) / 1000;
    while (left > 1e-6) {
      const dt = Math.min(left, 0.008);
      left -= dt;
      const clipTo = open || S.cover > 0.02 ? 1 : 0;
      S.vk += ((clipTo - S.clip) * 110 - S.vk * 19) * dt;
      S.clip += S.vk * dt;

      let home = true;
      for (let i = 0; i < n; i++) if (S.prints[i] > 0.06) home = false;
      const coverTo = open ? (S.clip > 0.4 || S.cover > 0.001 ? 1.07 : -0.07) : home ? -0.07 : 1.07;
      S.vc += ((coverTo - S.cover) * 22 - S.vc * 5.4) * dt;
      S.cover += S.vc * dt;
      if (S.cover > 1) {
        S.cover = 1;
        S.vc = S.vc > 0.3 ? -S.vc * 0.3 : 0;
      } else if (S.cover < 0) {
        S.cover = 0;
        S.vc = S.vc < -0.3 ? -S.vc * 0.24 : 0;
      }

      for (let i = 0; i < n; i++) {
        const p = S.prints[i];
        const to = open
          ? (S.cover > 0.56 && (i === n - 1 || S.prints[i + 1] > 0.2)) || p > 0.02
            ? 1
            : 0
          : i === 0 || S.prints[i - 1] < 0.8 || p < 0.98
            ? 0
            : 1;
        S.vp[i] += ((to - p) * 90 - S.vp[i] * 15.5) * dt;
        S.prints[i] = p + S.vp[i] * dt;
      }
    }

    const goal = open ? 1 : 0;
    let still = Math.abs(S.clip - goal) < 0.002 && Math.abs(S.vk) < 0.02 && S.cover === goal && S.vc === 0;
    for (let i = 0; i < n; i++) {
      if (Math.abs(S.prints[i] - goal) > 0.002 || Math.abs(S.vp[i]) > 0.02) still = false;
    }
    if (still) {
      S.clip = goal;
      S.vk = 0;
      for (let i = 0; i < n; i++) {
        S.prints[i] = goal;
        S.vp[i] = 0;
      }
    }
    return still;
  }

  function pose(L, S, lift) {
    const angle = clamp01(S.cover) * 180;
    const cos = Math.cos((angle * Math.PI) / 180);
    const leftEdge = L.compact ? 0 : Math.min(0, SPINE * L.fw + (1 - SPINE) * L.fw * cos);
    const bx = L.W / 2 - (leftEdge + L.fw) / 2;
    const by = L.closed.y;
    const prints = [];
    for (let i = 0; i < L.n; i++) {
      const k = STACK[i % 4];
      const p = S.prints[i];
      const pc = clamp01(p);
      const hx = bx + L.fw * (0.535 + k.dx);
      const hy =
        by +
        L.fh * (0.04 + i * 0.012) +
        L.ph / 2 -
        lift * (1 - clamp01(S.cover * 6)) * (0.06 + 0.012 * i) * L.fh;
      const c = L.cards[i];
      const swing = Math.max(-5, Math.min(5, S.vp[i] * 1.5)) * (c.x < hx ? 1 : -1);
      prints.push({
        x: hx + (c.x - hx) * p,
        y: hy + (c.y - hy) * p,
        r: k.r + (c.r - k.r) * p + swing * Math.sin(pc * Math.PI),
        p,
      });
    }
    const u = Math.max(0, Math.min(1.02, S.clip));
    const jx = (1 - u) * (1 - u) * L.jaw.x + 2 * (1 - u) * u * L.via.x + u * u * L.rest.x;
    const jy = (1 - u) * (1 - u) * L.jaw.y + 2 * (1 - u) * u * L.via.y + u * u * L.rest.y;
    return {
      bx,
      by,
      angle,
      front: angle < 90,
      flash: Math.sin((angle * Math.PI) / 180) * 0.2,
      clip: { x: jx, y: jy, r: L.rest.r * u },
      prints,
    };
  }

  root.innerHTML =
    '<div class="ffl-glow" aria-hidden="true"></div>' +
    '<div class="ffl-rig" style="visibility:hidden">' +
    '<div class="ffl-shell">' +
    '<div class="ffl-back" aria-hidden="true"></div>' +
    '<div class="ffl-tab" aria-hidden="true"></div>' +
    PAPER.map(
      (k, i) =>
        `<div class="ffl-paper${i === PAPER.length - 1 ? " ffl-ruled" : ""}" aria-hidden="true" style="left:${((0.5 + k.dx - k.w / 2) * 100).toFixed(2)}%;top:${((0.5 + k.dy - k.h / 2) * 100).toFixed(2)}%;width:${(k.w * 100).toFixed(2)}%;height:${(k.h * 100).toFixed(2)}%;transform:rotate(${k.r}deg)"></div>`,
    ).join("") +
    sheets
      .map(
        (sh, i) =>
          `<div class="ffl-sheet" data-sheet="${i}" role="group" aria-label="${sh.code ? sh.code + ": " : ""}${sh.title}" aria-hidden="true">` +
          '<div class="ffl-in">' +
          `<div class="ffl-photo"><img src="${sh.image}" alt="${sh.alt}" width="502" height="759" decoding="async" draggable="false"></div>` +
          '<div class="ffl-cap">' +
          `<span class="ffl-name">${sh.title}</span>` +
          (sh.code ? `<span class="ffl-code">${sh.code}</span>` : "<span></span>") +
          (sh.detail ? `<span class="ffl-det">${sh.detail}</span>` : "") +
          "</div></div></div>",
      )
      .join("") +
    `<div class="ffl-cover" style="left:${SPINE * 100}%;transform-origin:0 50%">` +
    '<div class="ffl-sheen" aria-hidden="true"></div>' +
    '<div class="ffl-face">' +
    '<div class="ffl-head">' +
    `<h3 class="ffl-title">${title}</h3>` +
    `<p>${subtitle}</p>` +
    `<p>${line}</p>` +
    "</div>" +
    '<div class="ffl-foot">' +
    `<p>${footer}</p>` +
    `<svg class="ffl-mark" viewBox="0 0 300 84" role="img" aria-label="${wordmark}">` +
    "<defs>" +
    `<linearGradient id="${uid}c" x1="0" y1="0" x2="0" y2="1">` +
    '<stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#a9c3ca"/>' +
    '<stop offset=".56" stop-color="#f4fdff"/><stop offset="1" stop-color="#7fa3ad"/>' +
    "</linearGradient>" +
    `<filter id="${uid}f" x="-8%" y="-30%" width="116%" height="160%" color-interpolation-filters="sRGB">` +
    '<feTurbulence type="fractalNoise" baseFrequency="0.016 0.03" numOctaves="2" seed="4" result="n"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="n" scale="24" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
    '<feGaussianBlur in="d" stdDeviation="1.5" result="b"/>' +
    '<feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6" result="goo"/>' +
    '<feGaussianBlur in="goo" stdDeviation="1.6" result="h"/>' +
    '<feSpecularLighting in="h" surfaceScale="4" specularConstant="1.25" specularExponent="18" lighting-color="#ffffff" result="s">' +
    '<feDistantLight azimuth="235" elevation="44"/>' +
    "</feSpecularLighting>" +
    '<feComposite in="s" in2="goo" operator="in" result="sp"/>' +
    '<feComposite in="goo" in2="sp" operator="arithmetic" k1="0" k2="0.78" k3="0.7" k4="0"/>' +
    "</filter></defs>" +
    `<text x="150" y="60" text-anchor="middle" textLength="270" lengthAdjust="spacingAndGlyphs" font-family="'Arial Black','Helvetica Neue',Impact,system-ui,sans-serif" font-weight="900" font-style="italic" font-size="60" fill="none" stroke="url(#${uid}c)" stroke-width="4.6" stroke-linejoin="round" filter="url(#${uid}f)">${wordmark}</text>` +
    "</svg></div>" +
    '<svg class="ffl-pclip" viewBox="0 0 24 94" aria-hidden="true">' +
    "<defs>" +
    `<linearGradient id="${uid}p" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(18 .5 .5)">` +
    '<stop offset="0" stop-color="#8fa1a6"/><stop offset=".3" stop-color="#f6fbfc"/>' +
    '<stop offset=".5" stop-color="#7c8d92"/><stop offset=".72" stop-color="#eef6f7"/>' +
    '<stop offset="1" stop-color="#6d7d82"/>' +
    "</linearGradient></defs>" +
    `<path d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30" fill="none" stroke="url(#${uid}p)" stroke-width="2.1" stroke-linecap="round"/>` +
    "</svg></div></div>" +
    `<div class="ffl-spine" style="width:${SPINE * 100}%" aria-hidden="true"></div>` +
    '<svg class="ffl-bclip" viewBox="0 0 120 64" aria-hidden="true">' +
    "<defs>" +
    `<linearGradient id="${uid}w" x1="0" y1="0" x2="0" y2="1">` +
    '<stop offset="0" stop-color="#f3f8f9"/><stop offset=".5" stop-color="#8b9a9f"/><stop offset="1" stop-color="#dfe9eb"/>' +
    "</linearGradient>" +
    `<linearGradient id="${uid}b" x1="0" y1="0" x2="1" y2="0">` +
    '<stop offset="0" stop-color="#2c3134"/><stop offset=".35" stop-color="#0c0e0f"/><stop offset="1" stop-color="#1b1f21"/>' +
    "</linearGradient>" +
    `<linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="0">` +
    '<stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".5"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
    "</linearGradient>" +
    `<clipPath id="${uid}k"><path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z"/></clipPath>` +
    "</defs>" +
    `<path d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49" fill="none" stroke="url(#${uid}w)" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" fill="url(#${uid}b)"/>` +
    `<g clip-path="url(#${uid}k)"><rect class="ffl-gloss" x="86" y="5" width="9" height="54" fill="url(#${uid}g)"/></g>` +
    '<path d="M76 5v54" stroke="#3b4246" stroke-width="1.4"/>' +
    "</svg></div></div>" +
    `<button type="button" class="ffl-hint" style="height:${HINT_H}px" aria-expanded="false"><i aria-hidden="true"></i><span>${openLabel}</span></button>`;

  const rig = root.querySelector(".ffl-rig");
  const shell = root.querySelector(".ffl-shell");
  const tab = root.querySelector(".ffl-tab");
  const cover = root.querySelector(".ffl-cover");
  const face = root.querySelector(".ffl-face");
  const pclip = root.querySelector(".ffl-pclip");
  const bclip = root.querySelector(".ffl-bclip");
  const sheetEls = Array.from(root.querySelectorAll(".ffl-sheet"));
  const grad = root.querySelector(`#${uid}p`);
  const light = root.querySelector("feDistantLight");
  const gloss = root.querySelector(".ffl-gloss");
  const hint = root.querySelector(".ffl-hint");
  const hintText = hint.querySelector("span");

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const m = {
    L: null,
    S: restState(false),
    open: false,
    raf: 0,
    last: 0,
    reduced: mq.matches,
    mx: 0,
    my: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    hover: 0,
    lift: 0,
    vl: 0,
  };

  function paint() {
    const lay = m.L;
    if (!lay) return;
    const P = pose(lay, m.S, m.lift);
    const amp = 10 - 7.5 * (P.angle / 180);
    shell.style.transformOrigin = `${(lay.W / 2 - P.bx).toFixed(1)}px ${(lay.cy - P.by).toFixed(1)}px`;
    shell.style.transform = `translate3d(${P.bx.toFixed(2)}px,${P.by.toFixed(2)}px,0) rotateX(${(-m.ty * amp).toFixed(3)}deg) rotateY(${(m.tx * amp).toFixed(3)}deg)`;
    shell.style.setProperty("--ffl-lx", `${(50 + m.tx * 40).toFixed(1)}%`);
    shell.style.setProperty("--ffl-ly", `${(38 + m.ty * 34).toFixed(1)}%`);
    shell.style.setProperty("--ffl-fl", P.flash.toFixed(3));
    cover.style.transform = `rotateY(${(-P.angle).toFixed(2)}deg)`;
    face.style.opacity = P.front ? "1" : "0";
    for (let i = 0; i < P.prints.length; i++) {
      const el = sheetEls[i];
      const q = P.prints[i];
      const deep = (1 - Math.max(0, Math.min(1, q.p))) * lay.fw * 0.007 * (1 + i * 0.2);
      el.style.transform = `translate3d(${(q.x - lay.pw / 2 - P.bx - m.tx * deep).toFixed(2)}px,${(q.y - lay.ph / 2 - P.by - m.ty * deep).toFixed(2)}px,0) rotate(${q.r.toFixed(3)}deg)`;
      el.style.zIndex = P.front ? "2" : "6";
    }
    bclip.style.transform = `translate3d(${(P.clip.x - lay.jaw.x - (P.bx - lay.closed.x)).toFixed(2)}px,${(P.clip.y - lay.jaw.y).toFixed(2)}px,0) rotate(${P.clip.r.toFixed(2)}deg)`;
    if (grad) grad.setAttribute("gradientTransform", `rotate(${(18 + m.tx * 50 + m.ty * 24).toFixed(1)} .5 .5)`);
    if (light) light.setAttribute("azimuth", (235 + m.tx * 70).toFixed(1));
    if (gloss) gloss.setAttribute("x", (86 + m.tx * 9).toFixed(1));
  }

  function kick() {
    if (m.raf) return;
    m.last = 0;
    const tick = () => {
      const now = performance.now();
      const dt = m.last ? Math.min(100, now - m.last) : 16;
      m.last = now;
      let still = true;
      if (m.reduced) {
        m.S = restState(m.open);
        m.tx = m.ty = m.vx = m.vy = m.lift = m.vl = 0;
      } else {
        still = step(m.S, m.open, dt);
        let left = dt / 1000;
        while (left > 1e-6) {
          const h = Math.min(left, 0.008);
          left -= h;
          m.vx += ((m.mx - m.tx) * 70 - m.vx * 11.5) * h;
          m.tx += m.vx * h;
          m.vy += ((m.my - m.ty) * 70 - m.vy * 11.5) * h;
          m.ty += m.vy * h;
          m.vl += ((m.hover - m.lift) * 150 - m.vl * 14) * h;
          m.lift += m.vl * h;
        }
        if (Math.abs(m.mx - m.tx) > 0.002 || Math.abs(m.my - m.ty) > 0.002 || Math.abs(m.vx) > 0.01 || Math.abs(m.vy) > 0.01) still = false;
        if (Math.abs(m.hover - m.lift) > 0.003 || Math.abs(m.vl) > 0.01) still = false;
      }
      paint();
      m.raf = still ? 0 : requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  }

  function applyLayout(lay) {
    m.L = lay;
    rig.style.visibility = "visible";
    shell.style.width = `${lay.fw}px`;
    shell.style.height = `${lay.fh}px`;
    tab.style.display = lay.compact ? "none" : "block";
    root.style.setProperty("--ffl-t", `${Math.max(11, Math.min(19, lay.fw * 0.031)).toFixed(2)}px`);
    root.style.setProperty("--ffl-s", `${Math.max(7, Math.min(10.5, lay.fw * 0.0165)).toFixed(2)}px`);
    root.style.setProperty("--ffl-c", `${Math.max(9.5, Math.min(13, lay.pw * 0.056)).toFixed(2)}px`);
    root.style.setProperty("--ffl-m", `${Math.max(6, Math.round(lay.pw * 0.05))}px`);

    const pcH = lay.fh * 0.17;
    pclip.setAttribute("width", String(pcH * (24 / 94)));
    pclip.setAttribute("height", String(pcH));
    pclip.style.top = `${-pcH * 0.13}px`;

    bclip.setAttribute("width", String(lay.bcW));
    bclip.setAttribute("height", String(lay.bcW * (64 / 120)));
    bclip.style.marginLeft = `${lay.fw - lay.bcW * (104 / 120)}px`;
    bclip.style.marginTop = `${lay.fh * 0.415 - lay.bcW * (32 / 120)}px`;
    bclip.style.transformOrigin = "80% 50%";

    sheetEls.forEach((el) => {
      el.style.width = `${lay.pw}px`;
      el.style.height = `${lay.ph}px`;
    });
    hint.style.bottom = `${lay.vp}px`;
    paint();
  }

  function toggle(next) {
    const to = next === undefined ? !m.open : next;
    if (to === m.open) return;
    m.open = to;
    if (to) m.hover = 0;
    root.classList.toggle("ffl-open", to);
    hint.setAttribute("aria-expanded", String(to));
    hintText.textContent = to ? closeLabel : openLabel;
    sheetEls.forEach((el) => el.setAttribute("aria-hidden", String(!to)));
    kick();
  }

  mq.addEventListener("change", () => {
    m.reduced = mq.matches;
    kick();
  });

  const ro = new ResizeObserver((entries) => {
    const r = entries[0].contentRect;
    if (r.width < 10 || r.height < 10) return;
    applyLayout(layoutFor(r.width, r.height));
  });
  ro.observe(root);

  root.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || m.reduced) return;
    const r = root.getBoundingClientRect();
    m.mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    m.my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    kick();
  });

  root.addEventListener("pointerleave", () => {
    m.mx = 0;
    m.my = 0;
    m.hover = 0;
    kick();
  });

  shell.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || m.reduced) return;
    m.hover = m.open ? 0 : 1;
    kick();
  });

  shell.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse" || m.reduced) return;
    m.hover = 0;
    kick();
  });

  shell.addEventListener("click", () => toggle());
  hint.addEventListener("click", () => toggle());

  sheetEls.forEach((el, i) => {
    el.addEventListener("click", (e) => {
      if (!m.open) return;
      e.stopPropagation();
      window.open(sheets[i].image, "_blank", "noopener");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && m.open) toggle(false);
  });
})();
