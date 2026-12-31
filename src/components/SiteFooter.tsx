"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMe } from "@/components/AuthGate";
import { APP_VERSION, OFFICIAL_REPO } from "@/lib/version";

export function SiteFooter() {
  const pathname = usePathname();
  const { me } = useMe();
  const hideNav =
    !me ||
    pathname === "/welcome" ||
    pathname === "/join" ||
    pathname === "/signin" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  return (
    <footer className={`site-footer${hideNav ? "" : " with-nav"}`}>
      <Link href="/sites">County Barter sites</Link>
      <p className="site-version">
        <a href={OFFICIAL_REPO}>Official County Barter v{APP_VERSION}</a>
      </p>
    </footer>
  );
}
