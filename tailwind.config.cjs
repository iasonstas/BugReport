/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx,html}"],
  // Optional for content scripts to avoid clobbering site CSS:
  // prefix: "tw-",
  theme: { extend: {} },
  plugins: [],
};
