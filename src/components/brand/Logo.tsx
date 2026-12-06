interface LogoProps {
  size?: "sm" | "md";
  showWordmark?: boolean;
}

/** JinWriter brand mark: the ghost glyph in a rounded tile, plus the wordmark. */
export default function Logo({ size = "md", showWordmark = true }: LogoProps) {
  const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const icon = size === "sm" ? 17 : 19;

  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex-shrink-0 flex items-center justify-center ${box} rounded-lg bg-ink-700 text-white`}
      >
        <svg
          width={icon}
          height={icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 10h.01" />
          <path d="M15 10h.01" />
          <path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`font-bold tracking-tight text-stone-900 ${
            size === "sm" ? "text-[16px]" : "text-[17px]"
          }`}
        >
          JinWriter
        </span>
      )}
    </span>
  );
}
