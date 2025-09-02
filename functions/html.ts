const escapeHtml = (s: string) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

// save bundled HTML
export const htmlToString = ({ url, now, imgDataUrl }: any) =>
  `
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
          <div class="url"><strong>URL:</strong> <code>${escapeHtml(
            url
          )}</code></div>
          <div><strong>Captured at:</strong> ${escapeHtml(now.toString())}</div>
          <hr/>
          <h2>Full-page screenshot</h2>
          <img alt="Full-page screenshot" src="${imgDataUrl}"/>
          </body></html>`.trim();
