"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/client";

export type Me = {
  id: string;
  email: string;
  displayName: string;
  bio: string;
  photoId: string | null;
  countyFips: string;
  countyLabel: string;
  vouchCount: number;
  isOrganizer: boolean;
  isVerified?: boolean;
  contactPhone?: string;
  pendingCount?: number;
};

const MeContext = createContext<{ me: Me | null; refresh: () => Promise<void> }>({
  me: null,
  refresh: async () => undefined,
});

export function useMe() {
  return useContext(MeContext);
}

const OPEN = new Set([
  "/",
  "/browse",
  "/welcome",
  "/join",
  "/signin",
  "/forgot-password",
  "/reset-password",
  "/guidelines",
  "/about",
  "/mission",
  "/sites",
  "/governance",
]);

function isOpenPath(pathname: string): boolean {
  return OPEN.has(pathname) || /^\/listings\/[^/]+$/.test(pathname);
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  async function refresh() {
    try {
      const data = await api<Me & { signedIn?: boolean }>("/api/me");
      setMe(data.signedIn === false ? null : data);
    } catch {
      setMe(null);
    }
  }

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    const open = isOpenPath(pathname);
    if (!me && !open) router.replace("/");
    if (
      me &&
      (pathname === "/welcome" ||
        pathname === "/join" ||
        pathname === "/signin" ||
        pathname === "/forgot-password")
    ) {
      router.replace("/");
    }
  }, [ready, me, pathname, router]);

  if (!ready) {
    return (
      <div className="page no-nav">
        <p>Loading…</p>
      </div>
    );
  }

  return <MeContext.Provider value={{ me, refresh }}>{children}</MeContext.Provider>;
}
