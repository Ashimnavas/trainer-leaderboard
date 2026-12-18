interface MemoryCardIconProps {
  className?: string;
}

export function MemoryCardIcon({ className = 'h-4 w-4' }: MemoryCardIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Classic SD / Memory Card silhouette with notched top-right corner */}
      <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
      {/* Gold/contact pins along top */}
      <path d="M8 5v3" />
      <path d="M11 5v3" />
      <path d="M14 5v3" />
      {/* Label area */}
      <rect x="7" y="12" width="10" height="6" rx="1" />
    </svg>
  );
}
