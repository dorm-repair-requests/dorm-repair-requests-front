import { API_ORIGIN } from "./config.js?v=25";
import { fetchPrivateImage } from "./api.js?v=25";
import { getToken } from "./session.js?v=25";

const FALLBACK_LOGO_SVG = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><defs><linearGradient id="dfBrandBg" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="55%" stop-color="#2563EB"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient><linearGradient id="dfBrandShine" x1="24" y1="2" x2="24" y2="24" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs><rect x="1" y="1" width="46" height="46" rx="13" fill="url(#dfBrandBg)"/><rect x="1.5" y="1.5" width="45" height="45" rx="12.5" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/><path d="M2 14C2 7.373 7.373 2 14 2H34C40.627 2 46 7.373 46 14V19.5C35 22.5 13 22.5 2 19.5V14Z" fill="url(#dfBrandShine)"/><path d="M12.5 22.8 24 12.6l11.5 10.2" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 23.8V34a2.5 2.5 0 0 0 2.5 2.5h12a2.5 2.5 0 0 0 2.5-2.5V23.8" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="m19.8 27.8 3.2 3.2 6.6-7" stroke="#67E8F9" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const LEGACY_DEFAULT_COLOR = "#5B45F5";

let defaultDormName = "DormFix";
let dormBranding = null;
let logoObjectUrl = null;

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function darkenHex(hex, factor = 0.84) {
  const { r, g, b } = hexToRgb(hex);
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * factor))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function restoreFallbackLogo() {
  document.querySelectorAll(".app-brand-mark, .brand-mark").forEach((mark) => {
    const img = mark.querySelector("img");
    if (!mark.querySelector("svg") && (!img || !img.complete || img.naturalWidth === 0)) {
      mark.innerHTML = FALLBACK_LOGO_SVG;
    }
  });
}

function setLogoImageSrc(src) {
  document.querySelectorAll(".app-brand-mark, .brand-mark").forEach((mark) => {
    const image = document.createElement("img");
    image.src = src;
    image.alt = "";
    image.onerror = () => { mark.innerHTML = FALLBACK_LOGO_SVG; };
    mark.replaceChildren(image);
  });
}

async function loadLogoAsset(url) {
  const fullUrl = new URL(url, API_ORIGIN).toString();
  let hasToken = false;
  try { hasToken = Boolean(getToken()); } catch { hasToken = false; }

  /* If authenticated, try fetching with Bearer token first since /api/dorms/:slug/branding/logo requires auth */
  if (hasToken) {
    try {
      const objUrl = await fetchPrivateImage(url);
      if (logoObjectUrl) URL.revokeObjectURL(logoObjectUrl);
      logoObjectUrl = objUrl;
      setLogoImageSrc(objUrl);
      return;
    } catch {
      restoreFallbackLogo();
      return;
    }
  }

  /* Public page fallback probe */
  const probe = new Image();
  probe.onload = () => setLogoImageSrc(fullUrl);
  probe.onerror = () => restoreFallbackLogo();
  probe.src = fullUrl;
}

function applyBranding() {
  const brandName = dormBranding?.brandName || defaultDormName;
  document.querySelectorAll("[data-system-dorm-name]").forEach((element) => {
    element.textContent = brandName;
  });

  const rawColor = (dormBranding?.primaryColor || "").trim();
  const rootStyle = document.documentElement.style;
  /* Keep modern Cobalt default unless the dorm explicitly chose a custom color (not legacy #5B45F5) */
  if (/^#[0-9A-Fa-f]{6}$/.test(rawColor) && rawColor.toUpperCase() !== LEGACY_DEFAULT_COLOR) {
    const { r, g, b } = hexToRgb(rawColor);
    rootStyle.setProperty("--primary", rawColor);
    rootStyle.setProperty("--primary-hover", darkenHex(rawColor, 0.86));
    rootStyle.setProperty("--primary-dark", rawColor);
    rootStyle.setProperty("--primary-soft", `rgba(${r}, ${g}, ${b}, 0.13)`);
    rootStyle.setProperty("--primary-border", `rgba(${r}, ${g}, ${b}, 0.34)`);
  } else {
    rootStyle.removeProperty("--primary");
    rootStyle.removeProperty("--primary-hover");
    rootStyle.removeProperty("--primary-dark");
    rootStyle.removeProperty("--primary-soft");
    rootStyle.removeProperty("--primary-border");
  }

  if (!dormBranding?.logoUrl) {
    restoreFallbackLogo();
    return;
  }

  void loadLogoAsset(dormBranding.logoUrl);
}

window.addEventListener("pagehide", () => {
  if (logoObjectUrl) {
    URL.revokeObjectURL(logoObjectUrl);
    logoObjectUrl = null;
  }
});

export function setDefaultDormName(name) {
  defaultDormName = name || "DormFix";
  applyBranding();
}

export function setTenantBranding(branding) {
  dormBranding = branding ? { ...branding } : null;
  applyBranding();
}
