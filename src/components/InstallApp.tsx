"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useSiteConfig } from "@/components/SiteConfigProvider";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallContextValue = {
  ready: boolean;
  installed: boolean;
  canPrompt: boolean;
  platform: "ios" | "android" | "other";
  install: () => Promise<void>;
  openHelp: () => void;
};

const InstallContext = createContext<InstallContextValue>({
  ready: false,
  installed: false,
  canPrompt: false,
  platform: "other",
  install: async () => undefined,
  openHelp: () => undefined,
});

const BANNER_KEY = "cb_install_banner_dismissed";

function detectPlatform(): "ios" | "android" | "other" {
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOs) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function InstallProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "other">("other");

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone());
    setReady(true);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setHelpOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const media = window.matchMedia("(display-mode: standalone)");
    const onMode = () => setInstalled(isStandalone());
    media.addEventListener("change", onMode);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      media.removeEventListener("change", onMode);
    };
  }, []);

  const value = useMemo<InstallContextValue>(
    () => ({
      ready,
      installed,
      canPrompt: Boolean(promptEvent),
      platform,
      install: async () => {
        if (promptEvent) {
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          setPromptEvent(null);
          if (choice.outcome === "accepted") setInstalled(true);
          return;
        }
        setHelpOpen(true);
      },
      openHelp: () => setHelpOpen(true),
    }),
    [ready, installed, promptEvent, platform],
  );

  return (
    <InstallContext.Provider value={value}>
      {children}
      {helpOpen && !installed ? <InstallHelpSheet platform={platform} onClose={() => setHelpOpen(false)} /> : null}
    </InstallContext.Provider>
  );
}

export function useInstall() {
  return useContext(InstallContext);
}

export function InstallButton() {
  const { ready, installed, install } = useInstall();
  if (!ready || installed) return null;
  return (
    <button className="btn btn-secondary" type="button" onClick={() => install()}>
      Add to your home screen
    </button>
  );
}

export function InstallBanner() {
  const { ready, installed, install } = useInstall();
  const { appName } = useSiteConfig();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(window.localStorage.getItem(BANNER_KEY) === "yes");
  }, []);

  if (!ready || installed) return null;
  if (dismissed) {
    return (
      <div className="home-install">
        <InstallButton />
      </div>
    );
  }

  return (
    <div className="install-banner">
      <p>
        <strong>Add {appName} to your home screen</strong>
      </p>
      <p>Open it like a phone app, with one tap.</p>
      <button className="btn btn-primary" type="button" onClick={() => install()}>
        Add to your home screen
      </button>
      <button
        className="btn btn-ghost"
        type="button"
        onClick={() => {
          window.localStorage.setItem(BANNER_KEY, "yes");
          setDismissed(true);
        }}
      >
        Not now
      </button>
    </div>
  );
}

function InstallHelpSheet({
  platform,
  onClose,
}: {
  platform: "ios" | "android" | "other";
  onClose: () => void;
}) {
  const { appName } = useSiteConfig();
  const android = (
    <div className="card">
      <h2>Android (Chrome)</h2>
      <ol className="help-steps">
        <li>Tap the three-dot menu at the top right.</li>
        <li>Tap “Add to Home screen” or “Install app”.</li>
        <li>Tap Add or Install.</li>
      </ol>
    </div>
  );
  const ios = (
    <div className="card">
      <h2>iPhone or iPad (Safari)</h2>
      <ol className="help-steps">
        <li>Tap the Share button. It looks like a square with an arrow pointing up.</li>
        <li>Tap “Add to Home Screen”.</li>
        <li>Tap Add.</li>
      </ol>
    </div>
  );

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="install-help-title">
      <div className="sheet">
        <h1 id="install-help-title">Add to your home screen</h1>
        <p>This puts {appName} on your phone, so you can open it with one tap.</p>
        {platform === "ios" ? (
          <>
            {ios}
            {android}
          </>
        ) : (
          <>
            {android}
            {ios}
          </>
        )}
        <button className="btn btn-primary" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
