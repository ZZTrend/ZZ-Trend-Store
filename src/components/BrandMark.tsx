interface BrandMarkProps {
  className?: string;
}

/**
 * Minimalist həndəsi "ZZ" monoqramı və tək sətirli "ZZ Trend" loqosu.
 */
export function BrandMark({className = ''}: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="0.75" y="0.75" width="26.5" height="26.5" rx="6.25" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M6.75 9.25H13.25L7.5 18.75H14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M14.5 9.25H21.25L15.5 18.75H21.75"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
      <span
        className="text-[17px] font-bold tracking-[-0.03em] text-[#141413] leading-none"
        style={{fontFamily: 'var(--font-display)'}}
      >
        ZZ Trend
      </span>
    </span>
  );
}
