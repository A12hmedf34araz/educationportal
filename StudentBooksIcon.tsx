interface StudentBooksIconProps {
  size?: number;
  className?: string;
}

export default function StudentBooksIcon({ size = 24, className = '' }: StudentBooksIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="24" cy="9" r="4.5" fill="currentColor" />
      <path d="M16 24.5c1.1-5.2 4-8 8-8s6.9 2.8 8 8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M19 22v13.5M29 22v13.5M19 35.5l-3.5 7M29 35.5l3.5 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 26.5h10.5v13H12z" fill="currentColor" opacity=".18" />
      <path d="M11 25h12v3H11zM11 30h12v3H11zM11 35h12v3H11z" fill="currentColor" />
      <path d="M19 23.5c-2 1-4.5 2.2-6.5 3.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
