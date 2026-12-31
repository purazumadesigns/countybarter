import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Fraunces } from "next/font/google";
import { AuthGate } from "@/components/AuthGate";
import { BottomNav } from "@/components/BottomNav";
import { InstallProvider } from "@/components/InstallApp";
import { RegisterSW } from "@/components/RegisterSW";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureSiteConfig, publicSiteConfig } from "@/lib/siteConfig";
import "./globals.css";

const bodyFont = Atkinson_Hyperlegible({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-body",
});

const displayFont = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = publicSiteConfig(await ensureSiteConfig());
  return {
    title: site.appName,
    description: site.appTagline,
    applicationName: site.appName,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      title: site.appName,
      statusBarStyle: "default",
    },
    icons: {
      icon: [
        { url: "/logo-icon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: "/icons/apple-touch-icon.png",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#2f5d3a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const site = publicSiteConfig(await ensureSiteConfig());
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logo-icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content={site.appName} />
        <meta property="og:title" content={site.appName} />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        <RegisterSW />
        <div className="app-frame">
          <SiteConfigProvider value={site}>
            <InstallProvider>
              <AuthGate>
                {children}
                <SiteFooter />
                <BottomNav />
              </AuthGate>
            </InstallProvider>
          </SiteConfigProvider>
        </div>
      </body>
    </html>
  );
}
