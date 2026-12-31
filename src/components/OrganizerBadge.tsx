export function OrganizerBadge({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="badge badge-organizer">
      <svg className="organizer-check" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M6.4 11.2 3.2 8l1.1-1.1 2.1 2.1 5.3-5.3L12.8 4.8z"
          fill="currentColor"
        />
      </svg>
      Organizer
    </span>
  );
}

export function VerifiedBadge({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="badge badge-verified">
      <svg className="organizer-check" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M6.4 11.2 3.2 8l1.1-1.1 2.1 2.1 5.3-5.3L12.8 4.8z" fill="currentColor" />
      </svg>
      Verified neighbor
    </span>
  );
}

export function NameWithBadge({
  name,
  organizer,
  verified,
}: {
  name: string;
  organizer?: boolean;
  verified?: boolean;
}) {
  return (
    <span className="name-with-badge">
      <span>{name}</span>
      <OrganizerBadge show={organizer} />
      <VerifiedBadge show={verified} />
    </span>
  );
}
