"use client";

import { useEffect, useState } from "react";

export function ListingPhoto({
  photoId,
  alt,
  variant = "card",
}: {
  photoId: string;
  alt: string;
  variant?: "card" | "detail";
}) {
  const [open, setOpen] = useState(false);
  const src = `/api/photos/${photoId}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`photo-frame${variant === "detail" ? " photo-frame-detail" : ""}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} />
      </button>
      {open ? (
        <div
          className="photo-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Full size photo"
          onClick={() => setOpen(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} />
          <button type="button" className="btn btn-secondary photo-lightbox-close" onClick={() => setOpen(false)}>
            Close photo
          </button>
        </div>
      ) : null}
    </>
  );
}
