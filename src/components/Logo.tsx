"use client";

import { useSiteConfig } from "@/components/SiteConfigProvider";

export function Logo({
  variant = "lockup",
  size = 48,
}: {
  variant?: "lockup" | "icon" | "full";
  size?: number;
}) {
  const { appName } = useSiteConfig();
  if (variant === "full") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="logo-full" src="/logo.svg" alt={appName} width={280} height={66} />
    );
  }

  return (
    <span className="brand-lockup">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="brand-logo" src="/logo-icon.svg" alt="" width={size} height={size} />
      {variant === "lockup" ? <span className="brand-name">{appName}</span> : null}
    </span>
  );
}
