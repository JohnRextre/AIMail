interface BrandLogoProps {
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  compact?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "text-base",
  md: "text-xl sm:text-2xl",
  lg: "text-2xl sm:text-3xl",
};

export function BrandLogo({
  tone = "light",
  size = "md",
  compact = false,
  className = "",
}: BrandLogoProps) {
  const accentClass =
    tone === "dark"
      ? "from-[#C4B5FD] to-[#E879F9]"
      : "from-[#7625B6] to-[#962FE1]";
  const wordColor = tone === "dark" ? "text-white" : "text-[#14092A]";

  return (
    <span
      aria-label="AImail"
      className={`brand-logo group inline-flex items-center gap-[0.12em] font-black tracking-[-0.035em] ${compact ? "text-lg" : sizeClasses[size]} ${className}`}
    >
      <span aria-hidden="true" className="inline-flex items-baseline">
        <span
          className={`bg-gradient-to-r ${accentClass} bg-clip-text text-transparent`}
        >
          A
        </span>
        <span
          className={`bg-gradient-to-r ${accentClass} bg-clip-text text-transparent`}
        >
          I
        </span>
        <span className={wordColor}>mail</span>
      </span>
      <span
        aria-hidden="true"
        className={`mt-[0.18em] h-[0.32em] w-[0.32em] shrink-0 rounded-full bg-gradient-to-r ${accentClass} transition-transform duration-300 ease-out group-hover:-translate-y-[0.35em] group-hover:scale-110`}
      />
    </span>
  );
}
