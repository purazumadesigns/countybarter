"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMe } from "@/components/AuthGate";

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
    </footer>
  );
}
