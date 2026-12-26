const PETALS = [0, 72, 144, 216, 288];

/** The five-petal jasmine from the logo. Marks the current page in the navigation. */
export default function JasmineMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {PETALS.map((angle) => (
        <ellipse key={angle} cx="12" cy="6" rx="3.7" ry="5" fill="#fbfaf5" transform={`rotate(${angle} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="2.4" fill="#e3241d" />
    </svg>
  );
}
