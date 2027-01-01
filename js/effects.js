/* DormFix Interactive Visual Effects Engine (v6.0)
   - Cursor-tracking radial spotlight on Bento cards
   - Subtle GPU 3D tilt on interactive cards (desktop pointer devices)
   - IntersectionObserver scroll-reveal for public/marketing sections
   - Celebratory confetti burst on request confirmation & completion
   - Custom inline SVG artwork for empty/error states
   All effects automatically respect prefers-reduced-motion. */

const prefersReduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SPOTLIGHT_SELECTOR = [
  ".df-kpi-card",
  ".station",
  ".df-acc-card",
  ".request-card",
  ".open-request-card",
  ".problem-card",
  ".public-preview-grid article",
  ".public-feature-grid article",
  ".plan-card",
  ".about-value-card",
  ".team-card"
].join(",");

function initCardSpotlightAndTilt() {
  if (prefersReduced()) return;
  if (document.body.classList.contains("settings-page")) return;
  const finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  if (!finePointer) return;

  let activeCard = null;
  let rafId = 0;
  let lastEvent = null;

  const updatePointer = () => {
    rafId = 0;
    const event = lastEvent;
    if (!event) return;
    const card = event.target instanceof Element ? event.target.closest(SPOTLIGHT_SELECTOR) : null;
    if (activeCard && activeCard !== card) {
      activeCard.style.removeProperty("--tilt-x");
      activeCard.style.removeProperty("--tilt-y");
      activeCard.classList.remove("is-tilting");
      activeCard = null;
    }
    if (!card) return;
    activeCard = card;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    card.style.setProperty("--mx", `${x.toFixed(1)}px`);
    card.style.setProperty("--my", `${y.toFixed(1)}px`);

    if (card.matches(".df-kpi-card, .station, .problem-card, .public-preview-grid article")) {
      const nx = (x / rect.width) - 0.5;
      const ny = (y / rect.height) - 0.5;
      card.style.setProperty("--tilt-x", `${(-ny * 4.5).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${(nx * 4.5).toFixed(2)}deg`);
      card.classList.add("is-tilting");
    }
  };

  document.addEventListener("pointermove", (event) => {
    lastEvent = event;
    if (!rafId) rafId = requestAnimationFrame(updatePointer);
  }, { passive: true });

  document.addEventListener("pointerleave", () => {
    if (activeCard) {
      activeCard.style.removeProperty("--tilt-x");
      activeCard.style.removeProperty("--tilt-y");
      activeCard.classList.remove("is-tilting");
      activeCard = null;
    }
  });
}

function initScrollReveal() {
  const targets = document.querySelectorAll(
    ".public-preview-grid article, .public-feature-grid article, .public-workflow article, .pricing-assurance article, .about-value-card, .about-mission-bento, .team-card, .public-cta, .proof-strip"
  );
  if (!targets.length) return;
  if (prefersReduced() || typeof IntersectionObserver === "undefined") {
    targets.forEach((el) => el.classList.add("df-revealed"));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("df-revealed");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach((el, idx) => {
    el.classList.add("df-reveal-item");
    el.style.setProperty("--reveal-delay", `${(idx % 4) * 70}ms`);
    io.observe(el);
  });
}

export function launchConfetti(originX = window.innerWidth / 2, originY = window.innerHeight * 0.35) {
  if (prefersReduced()) return;
  const colors = ["#2563EB", "#06B6D4", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899"];
  const layer = document.createElement("div");
  layer.className = "df-confetti-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  for (let i = 0; i < 34; i += 1) {
    const piece = document.createElement("span");
    piece.className = "df-confetti-piece";
    const angle = (Math.random() * Math.PI * 2);
    const speed = 70 + Math.random() * 190;
    piece.style.left = `${originX}px`;
    piece.style.top = `${originY}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--tx", `${Math.cos(angle) * speed}px`);
    piece.style.setProperty("--ty", `${Math.sin(angle) * speed + 110}px`);
    piece.style.setProperty("--rot", `${(Math.random() * 540 - 270).toFixed(0)}deg`);
    piece.style.animationDelay = `${(Math.random() * 90).toFixed(0)}ms`;
    layer.append(piece);
  }
  setTimeout(() => layer.remove(), 1400);
}

window.dormfixCelebrate = launchConfetti;

/* Automatically trigger subtle confetti when student request confirmation panel becomes visible */
function watchCelebrations() {
  const confirmation = document.querySelector("#confirmation-panel");
  if (!confirmation) return;
  const obs = new MutationObserver(() => {
    if (!confirmation.hidden) {
      launchConfetti();
      obs.disconnect();
    }
  });
  obs.observe(confirmation, { attributes: true, attributeFilter: ["hidden"] });
}

/* Enhance empty & error state cards with crisp SVG illustrations */
const EMPTY_SVG = '<svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--primary-soft)"/><rect x="22" y="20" width="36" height="42" rx="8" fill="var(--surface)" stroke="var(--primary)" stroke-width="2"/><path d="M30 33h20M30 41h14M30 49h10" stroke="var(--muted)" stroke-width="2.4" stroke-linecap="round"/><circle cx="55" cy="54" r="10" fill="var(--primary)"/><path d="m51.5 54 2.4 2.4 4.8-5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ERROR_SVG = '<svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="var(--danger-bg)"/><path d="M40 22 59 55H21L40 22Z" fill="var(--surface)" stroke="var(--danger)" stroke-width="2.2" stroke-linejoin="round"/><path d="M40 34v10" stroke="var(--danger)" stroke-width="2.8" stroke-linecap="round"/><circle cx="40" cy="49.5" r="1.8" fill="var(--danger)"/></svg>';

function decorateStateCards(root = document) {
  root.querySelectorAll(".state-card.empty-state, .state-card.error-state").forEach((card) => {
    if (card.querySelector(".df-state-art")) return;
    const art = document.createElement("div");
    art.className = "df-state-art";
    art.innerHTML = card.classList.contains("error-state") ? ERROR_SVG : EMPTY_SVG;
    card.prepend(art);
  });
}

function initStateArtObserver() {
  decorateStateCards(document);
  const obs = new MutationObserver((records) => {
    records.forEach((rec) => {
      rec.addedNodes.forEach((node) => {
        if (node instanceof Element) {
          if (node.matches(".state-card")) decorateStateCards(node.parentElement || document);
          else if (node.querySelector && node.querySelector(".state-card")) decorateStateCards(node);
        }
      });
    });
  });
  obs.observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initCardSpotlightAndTilt();
    initScrollReveal();
    watchCelebrations();
    initStateArtObserver();
  });
} else {
  initCardSpotlightAndTilt();
  initScrollReveal();
  watchCelebrations();
  initStateArtObserver();
}
