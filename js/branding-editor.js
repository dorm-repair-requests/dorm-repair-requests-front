import { apiRequest, fetchPrivateImage } from "./api.js?v=25";
import { setTenantBranding } from "./tenant-branding.js?v=25";
import { bindCopyUrl, createDormLoginUrl } from "./tenant-url.js?v=25";

export const DEFAULT_BRAND_COLOR = "#5B45F5";
const DEFAULT_DISPLAY_PRIMARY = "#2563EB";
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = new Set(["image/jpeg", "image/png"]);

export const BRAND_COLOR_PRESETS = [
  { name: "Default", hex: "#5B45F5", swatch: "#2563EB", isDefault: true },
  { name: "Cobalt", hex: "#2563EB", swatch: "#2563EB" },
  { name: "Emerald", hex: "#059669", swatch: "#059669" },
  { name: "Teal", hex: "#0D9488", swatch: "#0D9488" },
  { name: "Violet", hex: "#7C3AED", swatch: "#7C3AED" },
  { name: "Amber", hex: "#D97706", swatch: "#D97706" },
  { name: "Rose", hex: "#E11D48", swatch: "#E11D48" },
  { name: "Slate", hex: "#334155", swatch: "#334155" }
];

function normalizeHex(value) {
  const cleaned = String(value || "").trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(cleaned)) return cleaned;
  if (/^[0-9A-F]{6}$/.test(cleaned)) return `#${cleaned}`;
  return null;
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function darkenHex(hex, factor = 0.85) {
  const { r, g, b } = hexToRgb(hex);
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * factor))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function initBrandingEditor({
  form,
  messageEl,
  dormSlug = "demo-dorm",
  fallbackLoginHref = "./login.html",
  onSaved = null
}) {
  if (!form) return null;

  const brandNameInput = form.elements.namedItem("brandName");
  const colorInput = form.elements.namedItem("primaryColor");
  const hexInput = form.querySelector("[data-brand-hex]");
  const resetColorBtn = form.querySelector("[data-brand-reset-color]");
  const swatchHost = form.querySelector("[data-brand-swatches]");
  const logoInput = form.elements.namedItem("logo");
  const dropzone = form.querySelector("[data-logo-dropzone]");
  const chooseLogoBtn = form.querySelector("[data-logo-choose]");
  const clearLogoBtn = form.querySelector("[data-logo-clear]");
  const logoMeta = form.querySelector("[data-logo-meta]");
  const logoPreviewImg = form.querySelector("[data-logo-preview-img]");
  const logoFallback = form.querySelector("[data-logo-fallback]");
  const previewCard = form.querySelector("[data-brand-preview]");
  const previewNameEls = form.querySelectorAll("[data-brand-preview-name]");
  const previewLogoImgs = form.querySelectorAll("[data-brand-preview-logo]");
  const previewLogoFallbacks = form.querySelectorAll("[data-brand-preview-fallback]");
  const loginUrlInput = form.querySelector("[data-brand-login-url]");
  const copyUrlBtn = form.querySelector("[data-brand-copy-url]");
  const openLoginLink = form.querySelector("[data-brand-open-login]");
  const loginUrlMsg = form.querySelector("[data-brand-login-url-msg]");
  const resetChangesBtn = form.querySelector("[data-brand-reset-form]");
  const submitBtn = form.querySelector('button[type="submit"]');

  let savedData = null;
  let savedLogoObjectUrl = null;
  let pendingLogoFile = null;
  let pendingLogoObjectUrl = null;

  const showMessage = (text, isError = false) => {
    if (!messageEl) return;
    messageEl.textContent = text;
    messageEl.hidden = !text;
    messageEl.classList.toggle("form-message-error", isError);
    messageEl.classList.toggle("form-message-success", !isError && Boolean(text));
  };

  /* Resident sign-in URL + Copy + Open */
  if (loginUrlInput) {
    let loginUrl;
    try {
      loginUrl = createDormLoginUrl(dormSlug || "demo-dorm");
    } catch {
      loginUrl = new URL(fallbackLoginHref, window.location.href).toString();
    }
    loginUrlInput.value = loginUrl;
    if (openLoginLink) {
      openLoginLink.href = loginUrl;
    }
    if (copyUrlBtn) {
      bindCopyUrl(copyUrlBtn, loginUrlInput, loginUrlMsg);
    }
  }

  /* Build one-click color swatches */
  if (swatchHost) {
    swatchHost.replaceChildren(...BRAND_COLOR_PRESETS.map((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "df-color-swatch";
      btn.dataset.swatchHex = preset.hex;
      btn.title = preset.name;
      btn.setAttribute("aria-label", preset.name);
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML = `<span class="df-color-swatch-dot" style="background:${preset.swatch}" aria-hidden="true"></span><span class="df-color-swatch-name"></span>`;
      btn.querySelector(".df-color-swatch-name").textContent = preset.name;
      btn.addEventListener("click", () => {
        applyColorValue(preset.hex);
      });
      return btn;
    }));
  }

  const syncLogoPreviewSrc = (src) => {
    const hasSrc = Boolean(src);
    if (logoPreviewImg) {
      if (hasSrc) logoPreviewImg.src = src;
      else logoPreviewImg.removeAttribute("src");
      logoPreviewImg.hidden = !hasSrc;
    }
    if (logoFallback) {
      logoFallback.hidden = hasSrc;
    }
    previewLogoImgs.forEach((img) => {
      if (hasSrc) img.src = src;
      else img.removeAttribute("src");
      img.hidden = !hasSrc;
    });
    previewLogoFallbacks.forEach((el) => {
      el.hidden = hasSrc;
    });
  };

  const updateLivePreview = () => {
    const displayName = (brandNameInput?.value || "").trim() || savedData?.brandName || "DormFix";
    previewNameEls.forEach((el) => {
      el.textContent = displayName;
    });

    const chosenHex = normalizeHex(colorInput?.value) || DEFAULT_BRAND_COLOR;
    const effectiveColor = chosenHex === DEFAULT_BRAND_COLOR ? DEFAULT_DISPLAY_PRIMARY : chosenHex;
    const { r, g, b } = hexToRgb(effectiveColor);
    if (previewCard) {
      previewCard.style.setProperty("--brand-preview-primary", effectiveColor);
      previewCard.style.setProperty("--brand-preview-hover", darkenHex(effectiveColor, 0.86));
      previewCard.style.setProperty("--brand-preview-soft", `rgba(${r}, ${g}, ${b}, 0.14)`);
      previewCard.style.setProperty("--brand-preview-border", `rgba(${r}, ${g}, ${b}, 0.32)`);
    }

    if (swatchHost) {
      swatchHost.querySelectorAll("[data-swatch-hex]").forEach((btn) => {
        const active = btn.dataset.swatchHex.toUpperCase() === chosenHex;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
  };

  const applyColorValue = (hex) => {
    const valid = normalizeHex(hex) || DEFAULT_BRAND_COLOR;
    if (colorInput) colorInput.value = valid;
    if (hexInput) hexInput.value = valid;
    updateLivePreview();
  };

  const clearPendingLogo = () => {
    pendingLogoFile = null;
    if (pendingLogoObjectUrl) {
      URL.revokeObjectURL(pendingLogoObjectUrl);
      pendingLogoObjectUrl = null;
    }
    if (logoInput) logoInput.value = "";
    if (clearLogoBtn) clearLogoBtn.hidden = true;
    if (logoMeta) {
      logoMeta.textContent = savedLogoObjectUrl
        ? "Current dorm logo is active. Drop or choose a new JPG/PNG to replace it."
        : "JPG or PNG, up to 5 MB. Square logos look best.";
    }
    syncLogoPreviewSrc(savedLogoObjectUrl);
  };

  const handleSelectedLogoFile = (file) => {
    if (!file) return;
    showMessage("");
    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      showMessage("Please choose a JPG or PNG image for your dorm logo.", true);
      if (logoInput) logoInput.value = "";
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      showMessage("Logo images must be 5 MB or smaller.", true);
      if (logoInput) logoInput.value = "";
      return;
    }
    pendingLogoFile = file;
    if (pendingLogoObjectUrl) URL.revokeObjectURL(pendingLogoObjectUrl);
    pendingLogoObjectUrl = URL.createObjectURL(file);
    syncLogoPreviewSrc(pendingLogoObjectUrl);
    if (clearLogoBtn) clearLogoBtn.hidden = false;
    if (logoMeta) {
      logoMeta.textContent = `${file.name} (${formatFileSize(file.size)})`;
    }
  };

  const loadSavedLogo = async (url) => {
    if (savedLogoObjectUrl) {
      URL.revokeObjectURL(savedLogoObjectUrl);
      savedLogoObjectUrl = null;
    }
    if (!url) {
      if (!pendingLogoObjectUrl) syncLogoPreviewSrc(null);
      if (logoMeta && !pendingLogoFile) {
        logoMeta.textContent = "JPG or PNG, up to 5 MB. Square logos look best.";
      }
      return;
    }
    try {
      const cacheBustUrl = url.includes("?") ? `${url}&v=${Date.now()}` : `${url}?v=${Date.now()}`;
      const objUrl = await fetchPrivateImage(cacheBustUrl);
      savedLogoObjectUrl = objUrl;
      if (!pendingLogoObjectUrl) {
        syncLogoPreviewSrc(objUrl);
      }
      if (logoMeta && !pendingLogoFile) {
        logoMeta.textContent = "Current dorm logo is active. Drop or choose a new JPG/PNG to replace it.";
      }
    } catch {
      if (!pendingLogoObjectUrl) syncLogoPreviewSrc(null);
    }
  };

  const populate = (data) => {
    if (!data) return;
    savedData = { ...data };
    if (brandNameInput) brandNameInput.value = data.brandName || "";
    const color = normalizeHex(data.primaryColor) || DEFAULT_BRAND_COLOR;
    applyColorValue(color);
    clearPendingLogo();
    void loadSavedLogo(data.logoUrl);
    setTenantBranding(data);
  };

  /* Bind inputs */
  brandNameInput?.addEventListener("input", updateLivePreview);

  colorInput?.addEventListener("input", () => {
    const valid = normalizeHex(colorInput.value);
    if (valid && hexInput) hexInput.value = valid;
    updateLivePreview();
  });

  hexInput?.addEventListener("input", () => {
    const valid = normalizeHex(hexInput.value);
    if (valid && colorInput) {
      colorInput.value = valid;
      updateLivePreview();
    }
  });

  hexInput?.addEventListener("blur", () => {
    const valid = normalizeHex(hexInput.value);
    hexInput.value = valid || normalizeHex(colorInput?.value) || DEFAULT_BRAND_COLOR;
  });

  resetColorBtn?.addEventListener("click", () => {
    applyColorValue(DEFAULT_BRAND_COLOR);
  });

  chooseLogoBtn?.addEventListener("click", () => {
    logoInput?.click();
  });

  clearLogoBtn?.addEventListener("click", clearPendingLogo);

  logoInput?.addEventListener("change", () => {
    const file = logoInput.files?.[0];
    if (file) handleSelectedLogoFile(file);
  });

  if (dropzone) {
    const setDrag = (active) => dropzone.classList.toggle("is-dragover", active);
    dropzone.addEventListener("dragover", (event) => {
      event.preventDefault();
      setDrag(true);
    });
    dropzone.addEventListener("dragleave", () => setDrag(false));
    dropzone.addEventListener("drop", (event) => {
      event.preventDefault();
      setDrag(false);
      const file = event.dataTransfer?.files?.[0];
      if (file) handleSelectedLogoFile(file);
    });
  }

  resetChangesBtn?.addEventListener("click", () => {
    showMessage("");
    if (savedData) populate(savedData);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("");
    const brandName = String(brandNameInput?.value || "").trim();
    if (!brandName) {
      showMessage("Brand name is required.", true);
      brandNameInput?.focus();
      return;
    }
    const primaryColor = normalizeHex(hexInput?.value) || normalizeHex(colorInput?.value) || DEFAULT_BRAND_COLOR;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
    }
    try {
      const body = new FormData();
      body.set("brandName", brandName);
      body.set("primaryColor", primaryColor);
      if (pendingLogoFile) {
        body.set("logo", pendingLogoFile, pendingLogoFile.name);
      }
      const result = await apiRequest("/branding", { method: "PUT", body });
      populate(result.data);
      showMessage("Dorm branding saved.");
      if (window.dormfixToast) window.dormfixToast("Dorm branding saved");
      if (typeof onSaved === "function") onSaved(result.data);
    } catch (err) {
      const detail = err.fields ? Object.values(err.fields)[0] : "";
      showMessage(detail || err.message || "Dorm branding could not be saved.", true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
      }
    }
  });

  window.addEventListener("pagehide", () => {
    if (savedLogoObjectUrl) {
      URL.revokeObjectURL(savedLogoObjectUrl);
      savedLogoObjectUrl = null;
    }
    if (pendingLogoObjectUrl) {
      URL.revokeObjectURL(pendingLogoObjectUrl);
      pendingLogoObjectUrl = null;
    }
  }, { once: true });

  updateLivePreview();
  return { populate, showMessage };
}
