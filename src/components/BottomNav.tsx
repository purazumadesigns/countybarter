"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { useMe } from "@/components/AuthGate";

export function BottomNav() {
  const pathname = usePathname();
  const { me } = useMe();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!me) return;
    let alive = true;
    let seq = 0;
    const load = () => {
      const my = ++seq;
      api<{ unread: number }>("/api/unread")
        .then((data) => {
          if (alive && my === seq) setUnread(data.unread);
        })
        .catch(() => undefined);
    };
    load();
    const timer = setInterval(load, 8000);
    window.addEventListener("cb-unread", load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("cb-unread", load);
    };
  }, [me, pathname]);

  if (!me) return null;
  if (
    pathname === "/welcome" ||
    pathname === "/join" ||
    pathname === "/signin" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password"
  ) {
    return null;
  }

  const items = [
    { href: "/", label: "Browse", icon: "⌂" },
    { href: "/post", label: "Post", icon: "＋" },
    { href: "/messages", label: "Messages", icon: "✉" },
    { href: "/me", label: "Me", icon: "☺" },
  ];

  return (
    <nav className="bottom-nav" aria-label="Main">
      {items.map((item) => {
        const on = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} className={`nav-item${on ? " on" : ""}`}>
            <span className="nav-ico" aria-hidden>
              {item.icon}
            </span>
            {item.label}
            {item.href === "/messages" && unread > 0 ? <span className="dot">{unread > 9 ? "9+" : unread}</span> : null}
            {item.href === "/me" && me.isOrganizer && (me.pendingCount ?? 0) > 0 ? (
              <span className="dot">{(me.pendingCount ?? 0) > 9 ? "9+" : me.pendingCount}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
