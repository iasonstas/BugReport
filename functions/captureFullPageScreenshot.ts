export async function captureFullPageScreenshot(
  options: {
    format?: string;
    quality?: number;
    hideSticky?: boolean;
  } = {}
) {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

    // Hide sticky elements if requested
    let hiddenElements: HTMLElement[] = [];
    if (options.hideSticky) {
      hiddenElements = hideTemporaryElements();
    }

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

    // Restore scroll position and sticky elements
    scrollTo(ox, oy);
    document.documentElement.style.scrollBehavior = prevBehavior;
    if (options.hideSticky && hiddenElements.length > 0) {
      restoreHiddenElements(hiddenElements);
    }

    const now = new Date();
    const safeTitle = (document.title || "page").replace(/[\\/:*?"<>|]+/g, "_");
    const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, "-");

    const format = options.format || "png";
    const quality = options.quality || 0.92;
    const imgDataUrl =
      format === "jpeg"
        ? canvas.toDataURL("image/jpeg", quality)
        : canvas.toDataURL("image/png");

    // Save standalone image
    chrome.runtime.sendMessage({
      type: "DOWNLOAD_IMAGE",
      dataUrl: imgDataUrl,
      filename: `${safeTitle}_screenshot_${stamp}.${format}`,
    });

    return {
      success: true,
      filename: `${safeTitle}_screenshot_${stamp}.${format}`,
    };
  } catch (e: any) {
    console.error("Screenshot capture failed:", e?.message || e);
    throw new Error("Capture failed: " + (e?.message || e));
  }
}

/**
 * Hide sticky/fixed positioned elements temporarily
 */
function hideTemporaryElements(): HTMLElement[] {
  const hiddenElements: HTMLElement[] = [];
  const elements = document.querySelectorAll("*");

  elements.forEach((el) => {
    const element = el as HTMLElement;
    const style = window.getComputedStyle(element);

    if (style.position === "fixed" || style.position === "sticky") {
      // Store original display value
      element.dataset.originalDisplay = style.display;
      element.style.display = "none";
      hiddenElements.push(element);
    }
  });

  return hiddenElements;
}

/**
 * Restore previously hidden elements
 */
function restoreHiddenElements(elements: HTMLElement[]) {
  elements.forEach((element) => {
    const originalDisplay = element.dataset.originalDisplay || "";
    element.style.display = originalDisplay;
    delete element.dataset.originalDisplay;
  });
}

/**
 * Content script message listener for different capture types
 */
if (typeof chrome !== "undefined" && chrome.runtime) {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    (async () => {
      switch (msg.type) {
        case "RUN_SCREENSHOT_CAPTURE": {
          try {
            const result = await captureFullPageScreenshot(msg.options || {});
            sendResponse({ ok: true, result });
          } catch (e: any) {
            sendResponse({ ok: false, error: e?.message || String(e) });
          }
          break;
        }
      }
    })();

    return true; // Keep message channel open for async response
  });
}
