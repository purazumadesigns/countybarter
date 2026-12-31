export function Avatar({
  name,
  photoId,
  large,
}: {
  name: string;
  photoId?: string | null;
  large?: boolean;
}) {
  const initial = name.trim().slice(0, 1).toUpperCase() || "?";
  return (
    <div className={`avatar${large ? " lg" : ""}`} aria-hidden>
      {/* Photos are served from our own API, so a plain img is the right fit. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photoId ? <img src={`/api/photos/${photoId}`} alt="" /> : initial}
    </div>
  );
}
