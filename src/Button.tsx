const CustomButton = ({ children, onClick, busy }: any) => {
  return (
    <button
      onClick={onClick}
      className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-gray-900 text-white hover:bg-black ${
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
      {busy === "working" ? "Loading…" : children}
    </button>
  );
};

export default CustomButton;
