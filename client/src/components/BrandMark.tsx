interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-7 w-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="16" cy="16" r="11" stroke="#8B6CFF" strokeOpacity="0.72" strokeWidth="1.25" />
      <ellipse
        cx="16"
        cy="16"
        rx="13.5"
        ry="5.1"
        transform="rotate(-26 16 16)"
        stroke="#D9B66C"
        strokeWidth="1.25"
      />
      <circle cx="16" cy="16" r="2.6" fill="#F2F4FA" />
      <circle cx="24.5" cy="9.5" r="1.25" fill="#4DA3FF" />
    </svg>
  );
}
