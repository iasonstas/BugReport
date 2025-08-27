import { useEffect, useMemo, useState } from "react";

type Format = "png" | "jpeg";

export default function Popup() {
  const [format, setFormat] = useState<Format>("png");
  const [quality, setQuality] = useState(0.92); // only for JPEG
  const [hideSticky, setHideSticky] = useState(true);
  const [busy, setBusy] = useState<"idle" | "working" | "done" | "error">(
    "idle"
  );
  const [msg, setMsg] = useState<string>("");

  const qualityPct = useMemo(() => Math.round(quality * 100), [quality]);

  useEffect(() => {
    if (busy === "done") {
      const t = setTimeout(() => setBusy("idle"), 2000);
      return () => clearTimeout(t);
    }
  }, [busy]);

  const startCapture = async () => {
    setBusy("working");
    setMsg("");
    try {
      await chrome.runtime.sendMessage({
        type: "START_CAPTURE",
        options: { format, quality, hideSticky },
      });
      setBusy("done");
      setMsg("Your capture is downloading…");
    } catch (e: any) {
      console.error(e);
      setBusy("error");
      setMsg(e?.message || "Something went wrong.");
    }
  };

  return (
    <div className="min-w-[280px] max-w-[360px] p-4">
      <header className="mb-3">
        <h1 className="text-base font-semibold tracking-tight">
          Save URL + Full-page Screenshot
        </h1>
        <p className="text-xs text-gray-500">
          One HTML file with the page URL and the stitched screenshot.
        </p>
      </header>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Image format
          </label>
          <div className="flex items-center gap-2">
            <button
              className={`px-3 py-1.5 rounded border text-sm ${
                format === "png"
                  ? "bg-gray-900 text-white border-gray-900"
                  : "border-gray-300 hover:bg-gray-50"
              }`}
              onClick={() => setFormat("png")}
            >
              PNG (lossless)
            </button>
            <button
              className={`px-3 py-1.5 rounded border text-sm ${
                format === "jpeg"
                  ? "bg-gray-900 text-white border-gray-900"
                  : "border-gray-300 hover:bg-gray-50"
              }`}
              onClick={() => setFormat("jpeg")}
            >
              JPEG (compressed)
            </button>
          </div>
        </div>

        {format === "jpeg" && (
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              JPEG quality{" "}
              <span className="text-gray-400">( {qualityPct}% )</span>
            </label>
            <input
              type="range"
              min={50}
              max={100}
              step={1}
              value={qualityPct}
              onChange={(e) => setQuality(Number(e.target.value) / 100)}
              className="w-full accent-gray-900"
              aria-label="JPEG quality"
            />
            <div className="flex justify-between text-[11px] text-gray-500 mt-1">
              <span>Smaller</span>
              <span>Higher fidelity</span>
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-gray-900"
            checked={hideSticky}
            onChange={(e) => setHideSticky(e.target.checked)}
          />
          Hide sticky/fixed headers while capturing
        </label>

        <button
          onClick={startCapture}
          disabled={busy === "working"}
          className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium
            ${
              busy === "working"
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-gray-900 text-white hover:bg-black"
            }`}
        >
          {busy === "working" && (
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4A4 4 0 008 12H4z"
              />
            </svg>
          )}
          {busy === "working" ? "Capturing…" : "Capture full page"}
        </button>

        {msg && (
          <div
            className={`text-xs rounded-md px-3 py-2 ${
              busy === "error"
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-green-50 text-green-700 border border-green-200"
            }`}
          >
            {msg}
          </div>
        )}
      </div>

      <footer className="mt-3 text-[11px] text-gray-400">
        Works on current tab, including localhost.
      </footer>
    </div>
  );
}
