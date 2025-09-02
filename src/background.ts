import { captureFullPageScreenshot } from "../functions/captureFullPageScreenshot";

import { getUserFromPage } from "../functions/getUserFromPage";

type AnyMsg =
  | {
      type: "CAPTURE_SCREENSHOT";
      options?: { format?: string; quality?: number; hideSticky?: boolean };
    }
  | { type: "CAPTURE_HTML"; options?: { hideSticky?: boolean } }
  | { type: "DOWNLOAD_USER_TEXT" }
  | { type: "CAPTURE_VISIBLE" }
  | { type: "DOWNLOAD_IMAGE"; dataUrl: string; filename?: string }
  | { type: "DOWNLOAD_HTML"; htmlString: string; filename?: string }
  | { type: "DOWNLOAD_TEXT"; content: string; filename?: string };

chrome.runtime.onMessage.addListener((msg: AnyMsg, sender, sendResponse) => {
  (async () => {
    switch (msg.type) {
      case "CAPTURE_SCREENSHOT": {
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

        // Try to ping the registered content script first
        chrome.tabs.sendMessage(
          tab.id,
          { type: "RUN_SCREENSHOT_CAPTURE", options: msg.options },
          () => {
            const err = chrome.runtime.lastError?.message;
            if (!err) {
              sendResponse({ ok: true, used: "content-script" });
              return;
            }

            // Fallback: inject an inline capture function and run it now
            chrome.scripting
              .executeScript({
                target: { tabId: tab.id as number },
                func: captureFullPageScreenshot,
              })
              .then(() => sendResponse({ ok: true, used: "inline-fallback" }))
              .catch((e) => {
                console.error("executeScript fallback failed:", e);
                sendResponse({ ok: false, reason: String(e?.message || e) });
              });
          }
        );
        return;
      }

      case "DOWNLOAD_USER_TEXT": {
        try {
          // Preflight-ish: find active tab
          const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true,
          });
          if (!tab?.id || !tab.url) {
            sendResponse({ ok: false, error: "No active tab" });
            return;
          }
          if (
            /^(chrome:\/\/|chromewebstore\.google\.com|edge:\/\/|about:|view-source:)/i.test(
              tab.url
            )
          ) {
            sendResponse({
              ok: false,
              error: "This page type cannot be captured.",
            });
            return;
          }

          // Read data from the page
          const userData = await getUserFromPage(tab.id);

          const userText = JSON.stringify(userData, null, 2);
          const stamp = new Date()
            .toISOString()
            .slice(0, 19)
            .replace(/[:T]/g, "-");

          chrome.downloads.download(
            {
              url:
                "data:text/plain;charset=utf-8," + encodeURIComponent(userText),
              filename: `flow-helper/user_${stamp}.txt`,
              conflictAction: "uniquify",
              saveAs: false,
            },
            (downloadId) => {
              const err = chrome.runtime.lastError?.message;
              if (err) sendResponse({ ok: false, error: err });
              else sendResponse({ ok: true, downloadId });
            }
          );
        } catch (e) {
          console.error("Failed to get user data:", e);
          sendResponse({ ok: false, error: "Failed to retrieve user data" });
        }
        return;
      }

      case "CAPTURE_VISIBLE": {
        chrome.tabs.captureVisibleTab(
          sender?.tab?.windowId as number,
          { format: "png" },
          (dataUrl) => {
            const err = chrome.runtime.lastError?.message;
            if (err) sendResponse({ error: err });
            else sendResponse({ dataUrl });
          }
        );
        return;
      }

      case "DOWNLOAD_IMAGE": {
        chrome.downloads.download({
          url: msg.dataUrl,
          filename: `flow-helper/${msg.filename || "capture.png"}`,
          conflictAction: "uniquify",
          saveAs: false,
        });
        sendResponse?.({ ok: true });
        return;
      }

      case "DOWNLOAD_TEXT": {
        const text = msg.content ?? "";
        const dataUrl =
          "data:text/plain;charset=utf-8," + encodeURIComponent(text);

        chrome.downloads.download(
          {
            url: dataUrl,
            filename: `flow-helper/${msg.filename || "user.txt"}`,
            conflictAction: "uniquify",
            saveAs: false,
          },
          (downloadId) => {
            const err = chrome.runtime.lastError?.message;
            if (err) sendResponse({ ok: false, error: err });
            else sendResponse({ ok: true, downloadId });
          }
        );
        return;
      }
    }
  })();

  return true; // keep channel open for async responses
});
