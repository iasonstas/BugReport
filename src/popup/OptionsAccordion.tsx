import { useState } from "react";

type Props = {
  // keep your original state/handlers coming from parent, or remove these
  format: "png" | "jpeg";
  setFormat: (f: "png" | "jpeg") => void;

  qualityPct: number; // 50..100
  setQuality: (q: number) => void;

  hideSticky: boolean;
  setHideSticky: (v: boolean) => void;
};

export default function OptionsAccordion({
  options: {
    format,
    setFormat,
    qualityPct,
    setQuality,
    hideSticky,
    setHideSticky,
  },
}: {
  options: Props;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="w-full">
      {/* Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-900/30"
        aria-expanded={open}
        aria-controls="options-panel"
      >
        <span className="inline-flex items-center gap-2">
          {/* Settings icon */}
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M11.983 1.447a1 1 0 0 0-1.966 0l-.137.822a6.94 6.94 0 0 0-1.21.5l-.764-.45a1 1 0 0 0-1.366.366l-.98 1.697a1 1 0 0 0 .366 1.366l.744.436a6.9 6.9 0 0 0-.06 1.398l-.79.456a1 1 0 0 0-.366 1.366l.98 1.697a1 1 0 0 0 1.366.366l.807-.472c.382.275.793.505 1.227.684l.137.822a1 1 0 0 0 1.966 0l.137-.822c.434-.179.845-.409 1.227-.684l.807.472a1 1 0 0 0 1.366-.366l.98-1.697a1 1 0 0 0-.366-1.366l-.79-.456c.046-.462.03-.93-.06-1.398l.744-.436a1 1 0 0 0 .366-1.366l-.98-1.697a1 1 0 0 0-1.366-.366l-.764.45a6.94 6.94 0 0 0-1.21-.5l-.137-.822ZM10 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" />
          </svg>
          <span className="font-medium">Options</span>
        </span>

        {/* caret */}
        <svg
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 10.94l3.71-3.71a.75.75 0 1 1 1.06 1.06l-4.24 4.25a.75.75 0 0 1-1.06 0L5.21 8.29a.75.75 0 0 1 .02-1.08Z" />
        </svg>
      </button>

      {/* Accordion Panel */}
      <div
        id="options-panel"
        className={`overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out grid ${
          open
            ? "grid-rows-[1fr] opacity-100 mt-3"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0">
          {/* --- your original content starts here --- */}
          <div className="space-y-3 rounded-md border border-gray-200 p-3">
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
                  type="button"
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
                  type="button"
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
                  onChange={(e) => setQuality(Number(e.target.value))}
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
          </div>
        </div>
      </div>
    </div>
  );
}
