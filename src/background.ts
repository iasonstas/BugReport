// src/background.ts

type AnyMsg =
  | { type: "START_CAPTURE" }
  | { type: "CAPTURE_VISIBLE" }
  | { type: "DOWNLOAD_HTML"; htmlString: string; filename?: string }
  | { type: "DOWNLOAD_IMAGE"; dataUrl: string; filename?: string };

chrome.runtime.onMessage.addListener((msg: AnyMsg, sender, sendResponse) => {
  (async () => {
    switch (msg.type) {
      case "START_CAPTURE": {
        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (!tab?.id || !tab.url) {
          sendResponse({ ok: false, reason: "No active tab" });
          return;
        }

        // Some URLs cannot be scripted at all
        if (
          /^chrome:\/\/|^chromewebstore\.google\.com|^edge:\/\/|^about:|^view-source:/.test(
            tab.url
          )
        ) {
          sendResponse({
            ok: false,
            reason: "This page type cannot be captured.",
          });
          return;
        }

        // 1) Try to ping the registered content script
        chrome.tabs.sendMessage(tab.id, { type: "RUN_CAPTURE" }, () => {
          const err = chrome.runtime.lastError?.message;
          if (!err) {
            sendResponse({ ok: true, used: "content-script" });
            return;
          }

          // 2) Fallback: inject an inline capture function and run it now
          chrome.scripting
            .executeScript({
              target: { tabId: tab.id },
              func: inlineFullPageCapture, // ⬅️ defined below
            })
            .then(() => sendResponse({ ok: true, used: "inline-fallback" }))
            .catch((e) => {
              console.error("executeScript fallback failed:", e);
              sendResponse({ ok: false, reason: String(e?.message || e) });
            });
        });
        return;
      }

      case "CAPTURE_VISIBLE": {
        chrome.tabs.captureVisibleTab(
          sender?.tab?.windowId,
          { format: "png" },
          (dataUrl) => {
            const err = chrome.runtime.lastError?.message;
            if (err) sendResponse({ error: err });
            else sendResponse({ dataUrl });
          }
        );
        return;
      }

      case "DOWNLOAD_HTML": {
        const blob = new Blob([msg.htmlString], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        chrome.downloads.download(
          {
            url,
            filename: `flow-helper/${msg.filename || "page-capture.html"}`,
            conflictAction: "uniquify",
            saveAs: false,
          },
          () => setTimeout(() => URL.revokeObjectURL(url), 10_000)
        );
        sendResponse?.({ ok: true });
        return;
      }

      case "DOWNLOAD_IMAGE": {
        chrome.downloads.download({
          url: msg.dataUrl, // data: URL is allowed
          filename: `flow-helper/${msg.filename || "capture.png"}`,
          conflictAction: "uniquify",
          saveAs: false,
        });
        sendResponse?.({ ok: true });
        return;
      }
    }
  })();

  return true; // keep channel open for async responses
});

/**
 * Inline content-script fallback.
 * NOTE: This runs in the content-script world and can use chrome.runtime.
 */
async function inlineFullPageCapture() {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const escapeHtml = (s: string) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  try {
    const url = location.href;
    const dpr = Math.max(1, Math.floor(devicePixelRatio || 1));
    const vw = innerWidth;
    const vh = innerHeight;
    const totalH = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight,
      document.documentElement.clientHeight
    );

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(totalH * dpr);
    const ctx = canvas.getContext("2d")!;

    const ox = scrollX;
    const oy = scrollY;
    const prevBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";

    let y = 0;
    while (y < totalH) {
      scrollTo(0, y);
      await sleep(120);
      const shot: { dataUrl?: string; error?: string } = await new Promise(
        (resolve) => {
          chrome.runtime.sendMessage({ type: "CAPTURE_VISIBLE" }, resolve);
        }
      );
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

    // save standalone image
    chrome.runtime.sendMessage({
      type: "DOWNLOAD_IMAGE",
      dataUrl: imgDataUrl,
      filename: `${safeTitle}__capture_${stamp}.png`,
    });

    // save bundled HTML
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
  } catch (e: any) {
    console.error("inlineFullPageCapture failed:", e?.message || e);
    alert("Capture failed: " + (e?.message || e));
  }
}
