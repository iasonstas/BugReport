import { useEffect, useMemo, useState } from "react";
import OptionsAccordion from "./OptionsAccordion";
import CustomButton from "../Button";

type Format = "png" | "jpeg";
type ActionType = "screenshot" | "userText" | "debug" | "idle";

export default function Popup() {
  const [format, setFormat] = useState<Format>("png");
  const [quality, setQuality] = useState(0.92);
  const [hideSticky, setHideSticky] = useState(true);

  const [loading, setLoading] = useState<ActionType>("idle");
  const [message, setMessage] = useState<string>("");
  const [debugInfo, setDebugInfo] = useState<string>("");

  const qualityPct = useMemo(() => Math.round(quality * 100), [quality]);
  const isLoading = loading !== "idle";
  const isError = message && !message.includes("downloading");

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(""), 5000); // Longer timeout for debugging
      return () => clearTimeout(timer);
    }
  }, [message]);

  const handleAction = async (
    action: ActionType,
    messageType: string,
    options?: any
  ) => {
    setLoading(action);
    setMessage("");

    try {
      const response = await chrome.runtime.sendMessage({
        type: messageType,
        options,
      });

      if (response?.ok === false) {
        throw new Error(response.reason || response.error || "Action failed");
      }

      setMessage(getSuccessMessage(action));
    } catch (error: any) {
      console.error(`${action} failed:`, error);
      setMessage(error?.message || "Something went wrong.");
    } finally {
      setLoading("idle");
    }
  };

  const getSuccessMessage = (action: ActionType): string => {
    switch (action) {
      case "screenshot":
        return "Screenshot is downloading…";
      case "userText":
        return "User data is downloading…";
      case "debug":
        return "Debug info logged to console";
      default:
        return "Action completed successfully";
    }
  };

  const captureScreenshot = () => {
    handleAction("screenshot", "CAPTURE_SCREENSHOT", {
      format,
      quality,
      hideSticky,
    });
  };

  const downloadUserText = () => {
    handleAction("userText", "DOWNLOAD_USER_TEXT");
  };

  const runDebug = () => {
    setLoading("debug");
    setMessage("");

    try {
      console.log("=== STARTING DEBUG ===");

      // Run the debug function

      // Try to find user
      // const user = getUserFromSessionStorage();
      // console.log("🌊 : runDebug : user:", user);

      // const info = user
      //   ? `Found user: ${JSON.stringify(user, null, 2)}`
      //   : "No user found";

      // setDebugInfo(info);
      setMessage("Debug completed - check console for details");
    } catch (error: any) {
      console.error("Debug failed:", error);
      setMessage(`Debug failed: ${error.message}`);
    } finally {
      setLoading("idle");
    }
  };

  return (
    <div className="min-w-[280px] max-w-[360px] p-4">
      <header className="mb-4">
        <h1 className="text-base font-semibold tracking-tight">
          Page Capture Tools (Debug)
        </h1>
        <p className="text-xs text-gray-500">
          Capture screenshots, HTML, or download user data from the current
          page.
        </p>
      </header>

      <div className="space-y-3">
        <OptionsAccordion
          options={{
            format,
            setFormat,
            qualityPct,
            setQuality,
            hideSticky,
            setHideSticky,
          }}
        />

        <div className="space-y-2">
          <CustomButton
            onClick={runDebug}
            disabled={isLoading}
            className={`${
              loading === "debug" ? "opacity-75" : ""
            } bg-blue-500 hover:bg-blue-600`}
          >
            {loading === "debug" ? "Debugging..." : "🐛 Debug Session Storage"}
          </CustomButton>

          <CustomButton
            onClick={captureScreenshot}
            disabled={isLoading}
            className={loading === "screenshot" ? "opacity-75" : ""}
          >
            {loading === "screenshot"
              ? "Capturing Screenshot..."
              : "📸 Capture Screenshot"}
          </CustomButton>

          <CustomButton
            onClick={downloadUserText}
            disabled={isLoading}
            className={loading === "userText" ? "opacity-75" : ""}
          >
            {loading === "userText"
              ? "Downloading..."
              : "👤 Download User Data"}
          </CustomButton>
        </div>

        {message && (
          <div
            className={`text-xs rounded-md px-3 py-2 ${
              isError
                ? "bg-red-50 text-red-700 border border-red-200"
                : "bg-green-50 text-green-700 border border-green-200"
            }`}
          >
            {message}
          </div>
        )}

        {debugInfo && (
          <div className="text-xs rounded-md px-3 py-2 bg-blue-50 text-blue-700 border border-blue-200 max-h-32 overflow-y-auto">
            <pre className="whitespace-pre-wrap">{debugInfo}</pre>
          </div>
        )}
      </div>

      <footer className="mt-4 text-[11px] text-gray-400 border-t pt-3">
        <div className="space-y-1">
          <div>🐛 Debug: Inspect session storage structure</div>
          <div>📸 Screenshot: Full-page PNG/JPEG capture</div>
          <div>👤 User Data: Session storage and user info</div>
        </div>
      </footer>
    </div>
  );
}
