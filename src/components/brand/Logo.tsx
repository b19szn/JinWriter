interface LogoProps {
  size?: "sm" | "md";
  showWordmark?: boolean;
}

/** JinWriter brand mark: a fountain-pen nib inside an ink circle, plus a serif wordmark. */
export default function Logo({ size = "md", showWordmark = true }: LogoProps) {
  const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const icon = size === "sm" ? 16 : 18;

  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex-shrink-0 flex items-center justify-center ${box} rounded-full bg-ink-700 text-paper ring-4 ring-ink-100`}
      >
        <svg
          width={icon}
          height={icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2.5 18 10l-6 11.5L6 10z" />
          <path d="M12 13v8.5" />
          <circle cx="12" cy="11" r="1.6" />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`font-heading font-semibold tracking-tight text-stone-900 ${
            size === "sm" ? "text-[17px]" : "text-[19px]"
          }`}
        >
          Jin<span className="text-ink-700">Writer</span>
        </span>
      )}
    </span>
  );
}
