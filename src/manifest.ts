// src/manifest.ts
import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "React Fullpage Capture",
  version: "0.2.2",
  permissions: ["activeTab", "tabs", "downloads", "scripting", "storage"],
  host_permissions: ["<all_urls>"],

  action: {
    default_title: "Save URL + Fullpage",
    default_popup: "src/popup.html",
  },

  background: {
    service_worker: "src/background.ts",
    type: "module",
  },

  // ✅ Let Chrome load the compiled JS content script for all pages
  // content_scripts: [
  //   {
  //     matches: ["<all_urls>"],
  //     js: ["src/content.ts"], // CRX plugin will build this to JS and wire it up
  //     run_at: "document_idle",
  //   },
  // ],
});
