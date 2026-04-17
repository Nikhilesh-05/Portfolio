import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createIcons, icons } from "lucide";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { getFirebase, isFirebaseConfigured } from "./firebase-app.js";
import { createGoldDustCanvas } from "./utils/goldDust.js";

gsap.registerPlugin(ScrollTrigger);

const SKILLS = {
  lang: ["Python", "Java", "Node.js", "React", "FastAPI"],
  ml: ["ML Algorithms", "Data Preprocessing", "Feature Engineering", "Model Training & Evaluation"],
  db: ["SQL", "Supabase"],
  plat: ["ServiceNow", "AWS"],
};

function indexPath() {
  const base = import.meta.env.BASE_URL || "/";
  const normalized = base.endsWith("/") ? base : `${base}/`;
  return `${normalized}index.html`;
}

function initLucide() {
  createIcons({ icons });
}

function setupCursor() {
  const dot = document.getElementById("cursor-dot");
  const glow = document.getElementById("cursor-glow");
  const body = document.body;
  const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  if (isTouch || !dot || !glow) {
    body.classList.add("touch-cursor");
    return;
  }
  body.classList.add("show-cursor");

  const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const quickDot = gsap.quickTo(dot, "x", { duration: 0.15, ease: "power3.out" });
  const quickDotY = gsap.quickTo(dot, "y", { duration: 0.15, ease: "power3.out" });
  const quickGlow = gsap.quickTo(glow, "x", { duration: 0.35, ease: "power3.out" });
  const quickGlowY = gsap.quickTo(glow, "y", { duration: 0.35, ease: "power3.out" });

  window.addEventListener("pointermove", (e) => {
    pos.x = e.clientX;
    pos.y = e.clientY;
    quickDot(e.clientX);
    quickDotY(e.clientY);
    quickGlow(e.clientX);
    quickGlowY(e.clientY);
  });

  gsap.set([dot, glow], { x: pos.x, y: pos.y });
}

function magneticButtons(scope = document) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || document.body.classList.contains("touch-cursor")) return;

  scope.querySelectorAll(".magnetic-target:not([data-magnetic-bound])").forEach((el) => {
    el.dataset.magneticBound = "1";
    const strength = el.classList.contains("logo") ? 0.35 : 0.22;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * strength;
      const dy = (e.clientY - (r.top + r.height / 2)) * strength;
      gsap.to(el, { x: dx, y: dy, duration: 0.35, ease: "power3.out" });
    });
    el.addEventListener("pointerleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.5)" });
    });
  });
}

function tiltCards() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || document.body.classList.contains("touch-cursor")) return;

  document.querySelectorAll("[data-tilt]").forEach((card) => {
    const max = 10;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(card, {
        rotateY: px * max,
        rotateX: -py * max,
        transformPerspective: 900,
        duration: 0.35,
        ease: "power2.out",
      });
    });
    card.addEventListener("pointerleave", () => {
      gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: "power3.out" });
    });
  });
}

function splitHeroName(text) {
  const el = document.getElementById("hero-name");
  if (!el) return;
  const t = text || "Kintali Nikhilesh";
  el.textContent = "";
  for (const ch of t) {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = ch === " " ? "\u00a0" : ch;
    el.appendChild(span);
  }
  gsap.fromTo(
    el.querySelectorAll(".char"),
    { opacity: 0, y: 22 },
    { opacity: 1, y: 0, stagger: 0.035, duration: 0.55, ease: "power3.out", delay: 0.2 }
  );
}

function animateCounters() {
  document.querySelectorAll(".stat-num").forEach((el) => {
    const target = parseFloat(el.dataset.target || "0", 10);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const obj = { val: 0 };
    gsap.to(obj, {
      val: target,
      duration: 2.1,
      ease: "power2.out",
      delay: 0.6,
      onUpdate: () => {
        el.textContent = dec ? obj.val.toFixed(dec) : String(Math.round(obj.val));
      },
    });
  });
}

function initHeroParticles() {
  const canvas = document.getElementById("hero-particles");
  if (!canvas) return;
  createGoldDustCanvas(canvas, { count: 110 }).start();
}

function initScrollReveals() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".reveal").forEach((el) => {
    if (reduce) {
      gsap.set(el, { opacity: 1, y: 0 });
      return;
    }
    gsap.fromTo(
      el,
      { opacity: 0, y: 36 },
      {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          toggleActions: "play none none none",
        },
      }
    );
  });
}

function initHeader() {
  const header = document.getElementById("site-header");
  const onScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function positionNavUnderline(activeLink) {
  const underline = document.getElementById("nav-underline");
  const nav = document.querySelector(".nav-desktop");
  if (!underline || !nav || !activeLink) return;
  const nr = nav.getBoundingClientRect();
  const r = activeLink.getBoundingClientRect();
  underline.classList.add("is-visible");
  gsap.to(underline, {
    width: r.width,
    x: r.left - nr.left,
    duration: 0.4,
    ease: "power3.out",
  });
}

function initNav() {
  const links = Array.from(document.querySelectorAll('.nav-links a[data-nav], .nav-overlay a[data-nav]'));
  const sections = ["hero", "about", "experience", "projects", "skills", "education", "certifications", "activities", "contact"];

  const idFromHash = (href) => href.replace("#", "");

  links.forEach((a) => {
    a.addEventListener("click", () => {
      const overlay = document.getElementById("nav-overlay");
      const toggle = document.getElementById("nav-toggle");
      if (overlay && !overlay.hidden) {
        overlay.hidden = true;
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
    });
  });

  const desktopLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));

  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: () => {
      const mid = window.scrollY + window.innerHeight * 0.28;
      let current = "hero";
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= mid) current = id;
      }
      desktopLinks.forEach((l) => {
        l.classList.toggle("is-active", idFromHash(l.getAttribute("href") || "") === current);
      });
      const underline = document.getElementById("nav-underline");
      if (current === "hero") {
        underline?.classList.remove("is-visible");
        desktopLinks.forEach((l) => l.classList.remove("is-active"));
        return;
      }
      const active = desktopLinks.find((l) => l.classList.contains("is-active"));
      if (active && window.innerWidth >= 1100) positionNavUnderline(active);
    },
  });

  desktopLinks.forEach((l) => {
    l.addEventListener("mouseenter", () => positionNavUnderline(l));
  });

  const toggle = document.getElementById("nav-toggle");
  const overlay = document.getElementById("nav-overlay");
  toggle?.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    if (overlay) overlay.hidden = open;
  });
}

function renderSkills(cat) {
  const wrap = document.getElementById("skill-pills");
  if (!wrap) return;
  const items = SKILLS[cat] || [];
  const existing = wrap.querySelectorAll(".skill-pill");

  const fill = () => {
    wrap.innerHTML = "";
    items.forEach((label) => {
      const span = document.createElement("span");
      span.className = "skill-pill magnetic-target";
      span.textContent = label;
      wrap.appendChild(span);
    });
    gsap.fromTo(
      wrap.querySelectorAll(".skill-pill"),
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, stagger: 0.04, duration: 0.35, ease: "power2.out" }
    );
    magneticButtons(wrap);
  };

  if (!existing.length) {
    fill();
    return;
  }

  gsap.to(existing, {
    opacity: 0,
    y: 8,
    duration: 0.2,
    stagger: 0.02,
    onComplete: fill,
  });
}

function initSkills() {
  const tabs = document.querySelectorAll(".skill-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        t.classList.toggle("is-active", t === tab);
        t.setAttribute("aria-selected", String(t === tab));
      });
      renderSkills(tab.dataset.cat || "lang");
    });
  });
  renderSkills("lang");
}

function initTimelineCards() {
  document.querySelectorAll(".timeline-card__header").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".timeline-card");
      const wasOpen = card?.classList.contains("is-open");
      document.querySelectorAll(".timeline-card").forEach((c) => {
        c.classList.remove("is-open");
        c.querySelector(".timeline-card__header")?.setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        card?.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });
}

function initCertCarousel() {
  const track = document.getElementById("cert-carousel");
  const dotsWrap = document.getElementById("cert-dots");
  if (!track || !dotsWrap) return;

  const cards = track.querySelectorAll(".cert-card");
  dotsWrap.innerHTML = "";
  cards.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cert-dot" + (i === 0 ? " is-active" : "");
    b.setAttribute("aria-label", `Slide ${i + 1}`);
    b.addEventListener("click", () => {
      const left = cards[i]?.offsetLeft ?? 0;
      track.scrollTo({ left: Math.max(0, left - 24), behavior: "smooth" });
    });
    dotsWrap.appendChild(b);
  });

  const dots = () => dotsWrap.querySelectorAll(".cert-dot");

  track.addEventListener("scroll", () => {
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - track.scrollLeft - 24);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    dots().forEach((d, i) => d.classList.toggle("is-active", i === best));
  });

  let down = false;
  let startX = 0;
  let startScroll = 0;
  track.addEventListener("pointerdown", (e) => {
    down = true;
    startX = e.clientX;
    startScroll = track.scrollLeft;
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener("pointermove", (e) => {
    if (!down) return;
    track.scrollLeft = startScroll - (e.clientX - startX);
  });
  track.addEventListener("pointerup", (e) => {
    down = false;
    try {
      track.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  });
}

function initActivities() {
  document.querySelectorAll(".act-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".act-card");
      card?.classList.toggle("is-open");
    });
  });
}

function populateUser(user) {
  const img = document.getElementById("profile-img");
  const emailEl = document.getElementById("hero-email");
  if (emailEl) emailEl.textContent = user.email || "";

  const name = user.displayName || "Kintali Nikhilesh";
  splitHeroName(name);

  if (img) {
    if (user.photoURL) {
      img.src = user.photoURL;
      img.alt = name;
    } else {
      img.src =
        "data:image/svg+xml," +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect fill="#1a1a1e" width="200" height="200"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#C9A84C" font-family="serif" font-size="48">NK</text></svg>`
        );
      img.alt = name;
    }
  }
}

function initLogout() {
  document.getElementById("btn-logout")?.addEventListener("click", async () => {
    const { auth } = getFirebase();
    if (auth) await signOut(auth);
    window.location.href = indexPath();
  });
}

function initContactForm() {
  document.getElementById("contact-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    gsap.fromTo(
      ".btn-submit",
      { scale: 1 },
      { scale: 1.05, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.inOut" }
    );
  });
}

let portfolioEffectsInitialized = false;

function boot() {
  initLucide();
  setupCursor();
  initHeroParticles();
  initNav();
  initHeader();
  initSkills();
  initTimelineCards();
  initCertCarousel();
  initActivities();
  initLogout();
  initContactForm();

  const { auth } = getFirebase();
  if (!isFirebaseConfigured() || !auth) {
    window.location.href = indexPath();
    return;
  }

  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = indexPath();
      return;
    }
    populateUser(user);
    if (!portfolioEffectsInitialized) {
      portfolioEffectsInitialized = true;
      animateCounters();
      magneticButtons(document);
      tiltCards();
      initScrollReveals();
      ScrollTrigger.refresh();
    }
  });
}

boot();
