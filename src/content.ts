// src/content.ts
type ShotResponse = { dataUrl?: string; error?: string };

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "RUN_CAPTURE") {
    runCapture().catch((e) => console.error("capture failed:", e));
  }
});

async function runCapture() {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const escapeHtml = (s: string) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const url = location.href;
  const dpr = Math.max(1, Math.floor(devicePixelRatio || 1));
  const vw = innerWidth,
    vh = innerHeight;
  const totalH = Math.max(
    document.documentElement.scrollHeight,
    document.body.scrollHeight,
    document.documentElement.clientHeight
  );

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(vw * dpr);
  canvas.height = Math.floor(totalH * dpr);
  const ctx = canvas.getContext("2d")!;

  const ox = scrollX,
    oy = scrollY;
  const prevBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";

  let y = 0;
  while (y < totalH) {
    scrollTo(0, y);
    await sleep(120);
    const shot: ShotResponse = await new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "CAPTURE_VISIBLE" }, resolve);
    });
    if (shot.error || !shot.dataUrl)
      throw new Error(shot.error || "captureVisibleTab returned empty");

    const img = new Image();
    img.src = shot.dataUrl;
    await img.decode();

    const drawH = Math.min(vh, totalH - y);
    const srcW = img.naturalWidth;
    const srcDrawH = Math.round(drawH * dpr);

    ctx.drawImage(
      img,
      0,
      0,
      srcW,
      srcDrawH,
      0,
      Math.round(y * dpr),
      srcW,
      srcDrawH
    );
    y += vh;
  }

  scrollTo(ox, oy);
  document.documentElement.style.scrollBehavior = prevBehavior;

  const now = new Date();
  const safeTitle = (document.title || "page").replace(/[\\/:*?"<>|]+/g, "_");
  const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const imgDataUrl = canvas.toDataURL("image/png");

  // standalone image
  chrome.runtime.sendMessage({
    type: "DOWNLOAD_IMAGE",
    dataUrl: imgDataUrl,
    filename: `${safeTitle}__capture_${stamp}.png`,
  });

  // HTML bundle
  const htmlString = `
<!doctype html><html><head><meta charset="utf-8"/>
<title>Capture: ${escapeHtml(document.title || url)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
body{font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:24px;color:#111}
code{background:#f4f4f4;padding:2px 4px;border-radius:4px}
.url{margin-bottom:16px}
img{max-width:100%;height:auto;image-rendering:crisp-edges}
</style>
</head><body>
<h1>Page capture</h1>
<div class="url"><strong>URL:</strong> <code>${escapeHtml(url)}</code></div>
<div><strong>Captured at:</strong> ${escapeHtml(now.toString())}</div>
<hr/>
<h2>Full-page screenshot</h2>
<img alt="Full-page screenshot" src="${imgDataUrl}"/>
</body></html>`.trim();

  chrome.runtime.sendMessage({
    type: "DOWNLOAD_HTML",
    htmlString,
    filename: `${safeTitle}__capture_${stamp}.html`,
  });
}
