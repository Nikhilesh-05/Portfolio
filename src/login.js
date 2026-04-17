import gsap from "gsap";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import { getFirebase, isFirebaseConfigured } from "./firebase-app.js";
import { playLampOnSound } from "./utils/lampSound.js";
import { createGoldDustCanvas } from "./utils/goldDust.js";

const THRESHOLD = 80;
const MAX_PULL = 120;

const room = document.getElementById("room");
const roomHint = document.getElementById("room-hint");
const svg = document.getElementById("lamp-svg");
const cordLine = document.getElementById("cord-line");
const cordTail = document.getElementById("cord-tail");
const lampGroup = document.getElementById("lamp-group");
const lampBulb = document.getElementById("lamp-bulb");
const lampBulbGlow = document.getElementById("lamp-bulb-glow");
const lampShade = document.getElementById("lamp-shade");
const knob = document.getElementById("handle-knob");
const welcomePanel = document.getElementById("welcome-panel");
const googleBtn = document.getElementById("google-signin");
const authError = document.getElementById("auth-error");
const firebaseMissing = document.getElementById("firebase-missing");
const particlesEl = document.getElementById("login-particles");

/** Ceiling cord anchor (world y). Lamp top local y = 92; bottom ~199. */
const CORD_TOP = 52;
const LAMP_TOP_LOCAL = 92;
const LAMP_BOTTOM_LOCAL = 199;
const KNOB_GAP = 62;

const state = { pull: 0, lit: false, dragging: false, startPull: 0, startSvgY: 0 };

function portfolioPath() {
  const base = import.meta.env.BASE_URL || "/";
  const normalized = base.endsWith("/") ? base : `${base}/`;
  return `${normalized}portfolio.html`;
}

function clientToSvg(clientX, clientY) {
  if (!svg) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  return pt.matrixTransform(ctm.inverse());
}

function setCordGeometry(pull) {
  const lampTopY = LAMP_TOP_LOCAL + pull;
  lampGroup.setAttribute("transform", `translate(0, ${pull})`);

  cordLine.setAttribute("x1", "160");
  cordLine.setAttribute("y1", String(CORD_TOP));
  cordLine.setAttribute("x2", "160");
  cordLine.setAttribute("y2", String(lampTopY));

  const lampBottomY = LAMP_BOTTOM_LOCAL + pull;
  const knobY = lampBottomY + KNOB_GAP;
  cordTail.setAttribute("x1", "160");
  cordTail.setAttribute("y1", String(lampBottomY));
  cordTail.setAttribute("x2", "160");
  cordTail.setAttribute("y2", String(knobY - 18));
  knob.setAttribute("cy", String(knobY));

  const t = Math.min(1, pull / THRESHOLD);
  const brightness = 0.35 + t * 0.95;
  lampBulb.style.filter = `brightness(${brightness})`;
  lampShade.style.filter = `brightness(${0.35 + t * 0.55})`;
  lampBulbGlow.style.opacity = String(state.lit ? 1 : t * 0.9);
}

function lightRoom() {
  room.classList.add("room--lit");
  gsap.to(room, {
    backgroundColor: "#1c1f24",
    duration: 1.35,
    ease: "power2.inOut",
  });
}

function showWelcomeUI() {
  welcomePanel.style.pointerEvents = "auto";
  gsap.fromTo(
    welcomePanel,
    { opacity: 0, y: 28 },
    { opacity: 1, y: 0, duration: 1, ease: "power3.out" }
  );
  gsap.fromTo(
    ".welcome-title .char",
    { opacity: 0, y: 18 },
    { opacity: 1, y: 0, stagger: 0.035, duration: 0.55, ease: "power2.out", delay: 0.12 }
  );
  gsap.fromTo(".welcome-sub", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.42, ease: "power2.out" });
  gsap.fromTo("#google-signin", { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.65, delay: 0.58, ease: "power2.out" });
}

function splitWelcomeTitle() {
  const title = document.querySelector(".welcome-title");
  if (!title || title.querySelector(".char")) return;
  const text = title.textContent;
  title.textContent = "";
  for (const ch of text) {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = ch === " " ? "\u00a0" : ch;
    title.appendChild(span);
  }
}

function triggerLampOn() {
  if (state.lit) return;
  state.lit = true;
  playLampOnSound();
  lightRoom();
  knob.classList.add("cord-knob--locked");

  gsap.to(state, {
    pull: Math.max(state.pull, THRESHOLD),
    duration: 0.4,
    ease: "power2.out",
    onUpdate: () => setCordGeometry(state.pull),
    onComplete: () => {
      state.pull = THRESHOLD;
      setCordGeometry(THRESHOLD);
      lampBulb.style.filter = "brightness(1.2)";
      lampShade.style.filter = "brightness(1)";
      lampBulbGlow.style.opacity = "1";
    },
  });

  gsap.to(roomHint, { opacity: 0, duration: 0.35 });
  splitWelcomeTitle();
  showWelcomeUI();

  if (particlesEl) {
    particlesEl.classList.add("login-particles--on");
    const cv = document.createElement("canvas");
    cv.className = "login-dust-canvas";
    particlesEl.appendChild(cv);
    createGoldDustCanvas(cv, { count: 95 }).start();
  }
}

function springBack() {
  gsap.to(state, {
    pull: 0,
    duration: 1.05,
    ease: "elastic.out(1, 0.38)",
    onUpdate: () => setCordGeometry(state.pull),
    onComplete: () => setCordGeometry(0),
  });
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function onPointerDown(e) {
  if (state.lit) return;
  state.dragging = true;
  state.startPull = state.pull;
  state.startSvgY = clientToSvg(e.clientX, e.clientY).y;
  knob.setPointerCapture(e.pointerId);
}

function onPointerMove(e) {
  if (!state.dragging || state.lit) return;
  const y = clientToSvg(e.clientX, e.clientY).y;
  const delta = y - state.startSvgY;
  state.pull = clamp(state.startPull + delta, 0, MAX_PULL);
  setCordGeometry(state.pull);
}

function onPointerUp(e) {
  if (!state.dragging) return;
  state.dragging = false;
  try {
    knob.releasePointerCapture(e.pointerId);
  } catch {
    /* ignore */
  }
  if (state.lit) return;
  if (state.pull >= THRESHOLD) triggerLampOn();
  else springBack();
}

function initCord() {
  knob?.addEventListener("pointerdown", onPointerDown);
  knob?.addEventListener("pointermove", onPointerMove);
  knob?.addEventListener("pointerup", onPointerUp);
  knob?.addEventListener("pointercancel", onPointerUp);
  knob?.addEventListener("keydown", (e) => {
    if (state.lit) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      state.pull = THRESHOLD;
      setCordGeometry(state.pull);
      triggerLampOn();
    }
  });
}

async function signInGoogle() {
  authError.hidden = true;
  const { auth, provider } = getFirebase();
  if (!auth || !provider) {
    authError.textContent = "Firebase is not configured.";
    authError.hidden = false;
    return;
  }
  try {
    googleBtn.disabled = true;
    await signInWithPopup(auth, provider);
    window.location.href = portfolioPath();
  } catch (err) {
    authError.textContent = err.message || "Sign-in failed.";
    authError.hidden = false;
    googleBtn.disabled = false;
  }
}

function initAuth() {
  if (!isFirebaseConfigured()) {
    firebaseMissing.hidden = false;
    googleBtn.addEventListener("click", () => {
      authError.textContent = "Configure Firebase environment variables to enable sign-in.";
      authError.hidden = false;
    });
    return;
  }

  const { auth } = getFirebase();
  onAuthStateChanged(auth, (user) => {
    if (user) window.location.href = portfolioPath();
  });

  googleBtn.addEventListener("click", signInGoogle);
}

room.style.backgroundColor = "#0a0a0a";
setCordGeometry(0);

welcomePanel.style.opacity = "0";
welcomePanel.style.pointerEvents = "none";

splitWelcomeTitle();
gsap.set(".welcome-title .char", { opacity: 0 });

initCord();
initAuth();
