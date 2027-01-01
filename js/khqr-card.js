/* Shared Dynamic KHQR Card Metadata, Countdown & High-Res PNG Card Downloader */

export function parseKhqrHeaders(response) {
  return {
    mode: response.headers.get("X-KHQR-Mode") || "static",
    expiresAt: Number(response.headers.get("X-KHQR-Expires-At")) || null,
    amountUsd: response.headers.get("X-KHQR-Amount") || null,
    currency: response.headers.get("X-KHQR-Currency") || "USD",
    merchantName: response.headers.get("X-KHQR-Merchant") || "DormFix",
    billNumber: response.headers.get("X-KHQR-Bill-Number") || "",
    planLabel: response.headers.get("X-KHQR-Plan") || ""
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load QR image for download."));
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Composes an official-style KHQR Payment Card PNG (760 x 1020) containing:
 * - Crimson KHQR header
 * - Merchant name, plan & billing period, and exact USD amount
 * - High-contrast scannable Dynamic KHQR code with subtle center USD badge
 * - Bill reference & scan instructions
 */
export async function downloadBrandedKhqrPng({
  qrImageUrl,
  merchantName = "DormFix",
  amountUsd = "0.00",
  currency = "USD",
  planLabel = "",
  billNumber = ""
}) {
  if (!qrImageUrl) {
    throw new Error("Generate the payment QR first before downloading.");
  }

  const qrImg = await loadImage(qrImageUrl);
  const width = 760;
  const height = 1020;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  /* Soft neutral backdrop */
  ctx.fillStyle = "#F1F5F9";
  ctx.fillRect(0, 0, width, height);

  /* Card container with subtle shadow */
  const cardX = 44;
  const cardY = 36;
  const cardW = width - 88;
  const cardH = height - 72;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#FFFFFF";
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.fill();
  ctx.restore();

  /* Clip inside rounded card */
  ctx.save();
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  /* Official KHQR Crimson Header */
  const headerH = 114;
  ctx.fillStyle = "#E1232E";
  ctx.fillRect(cardX, cardY, cardW, headerH);

  /* Corner triangle accent */
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cardX + cardW - 58, cardY + headerH);
  ctx.lineTo(cardX + cardW, cardY + headerH - 58);
  ctx.lineTo(cardX + cardW, cardY + headerH);
  ctx.closePath();
  ctx.fill();

  /* KHQR Wordmark */
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 44px 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KHQR", width / 2, cardY + headerH / 2 + 2);

  /* Merchant Name & Plan Label */
  const bodyX = cardX + 52;
  ctx.textAlign = "left";
  ctx.fillStyle = "#475569";
  ctx.font = "600 22px 'Inter', system-ui, sans-serif";
  ctx.fillText(String(merchantName || "DormFix").toUpperCase(), bodyX, cardY + headerH + 56);

  /* Exact USD Amount */
  const formattedAmt = Number.isFinite(Number(amountUsd))
    ? `$${Number(amountUsd).toFixed(2)}`
    : String(amountUsd);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 54px 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  ctx.fillText(formattedAmt, bodyX, cardY + headerH + 114);

  /* Currency Badge next to amount */
  const amtWidth = ctx.measureText(formattedAmt).width;
  ctx.fillStyle = "#64748B";
  ctx.font = "700 24px 'Inter', system-ui, sans-serif";
  ctx.fillText(currency || "USD", bodyX + amtWidth + 14, cardY + headerH + 124);

  /* Plan pill on the right side */
  if (planLabel) {
    ctx.font = "700 20px 'Inter', system-ui, sans-serif";
    const pillText = String(planLabel);
    const pillW = Math.min(240, ctx.measureText(pillText).width + 32);
    const pillX = cardX + cardW - 52 - pillW;
    const pillY = cardY + headerH + 38;
    ctx.fillStyle = "#EFF6FF";
    roundRectPath(ctx, pillX, pillY, pillW, 40, 20);
    ctx.fill();
    ctx.fillStyle = "#1D4ED8";
    ctx.textAlign = "center";
    ctx.fillText(pillText, pillX + pillW / 2, pillY + 21);
  }

  /* Dashed divider */
  const dividerY = cardY + headerH + 168;
  ctx.save();
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(cardX + 36, dividerY);
  ctx.lineTo(cardX + cardW - 36, dividerY);
  ctx.stroke();
  ctx.restore();

  /* QR Image Centered */
  const qrSize = 480;
  const qrX = (width - qrSize) / 2;
  const qrY = dividerY + 38;
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  /* Clean Circular USD Center Emblem (safe with errorCorrectionLevel H) */
  const badgeR = 36;
  const cx = width / 2;
  const cy = qrY + qrSize / 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx, cy, badgeR + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0F172A";
  ctx.beginPath();
  ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 34px 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", cx, cy + 2);

  /* Footer Reference & Instructions */
  ctx.textAlign = "center";
  ctx.fillStyle = "#334155";
  ctx.font = "700 20px 'Inter', system-ui, sans-serif";
  const refLine = billNumber ? `Reference: ${billNumber}  ·  DormFix` : "DormFix Subscription Payment";
  ctx.fillText(refLine, width / 2, qrY + qrSize + 44);

  ctx.fillStyle = "#64748B";
  ctx.font = "500 18px 'Inter', system-ui, sans-serif";
  ctx.fillText("Scan with Bakong, ABA Mobile, ACLEDA, Wing, or any KHQR app", width / 2, qrY + qrSize + 78);

  ctx.restore();

  /* Trigger instant PNG file download */
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not generate KHQR PNG image.");
  const dlUrl = URL.createObjectURL(blob);
  const safeRef = String(billNumber || planLabel || "payment").replace(/[^A-Za-z0-9_-]+/g, "-");
  const safeAmt = Number.isFinite(Number(amountUsd)) ? Number(amountUsd).toFixed(2) : "USD";
  const link = document.createElement("a");
  link.href = dlUrl;
  link.download = `DormFix-KHQR-${safeRef}-${safeAmt}USD.png`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
}
