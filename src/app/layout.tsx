import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { I18nProvider } from "@/lib/i18n";
import { Toaster } from "sonner";
import "./globals.css";

const display = localFont({ src: "../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2", variable: "--font-display", weight: "100 900", display: "swap" });
const body = localFont({ src: "../../node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2", variable: "--font-body", weight: "300 900", display: "swap" });
const hindi = localFont({ src: "../../node_modules/@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-wght-normal.woff2", variable: "--font-hi", weight: "100 900", display: "swap", preload: false }); // only fetched when Hindi text is shown

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL && /^https?:\/\//.test(process.env.APP_URL) ? process.env.APP_URL : "http://localhost:3000"),
  title: { default: "HeritageHub: heritage site tickets and crowd forecasts", template: "%s | HeritageHub" },
  description: "Book timed tickets for India's heritage sites and see how busy each hour is expected to be.",
  applicationName: "HeritageHub",
  keywords: ["heritage tickets", "Taj Mahal tickets", "India monuments", "crowd forecast", "timed entry"],
  appleWebApp: { capable: true, title: "HeritageHub", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  openGraph: { type: "website", siteName: "HeritageHub", title: "HeritageHub: walk into history, not a queue", description: "Timed tickets and honest crowd forecasts for India's heritage sites.", images: [{ url: "/og.png", width: 1200, height: 630, alt: "HeritageHub" }] },
  twitter: { card: "summary_large_image", title: "HeritageHub", description: "Timed tickets and honest crowd forecasts for India's heritage sites.", images: ["/og.png"] },
};
/** Works on every screen: phones with notches (viewport-fit=cover), tablets and desktops. Zooming stays allowed for accessibility. */
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1F4D3A" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hindi.variable}`}>
      <head><link rel="preconnect" href="https://upload.wikimedia.org" crossOrigin="" /><link rel="dns-prefetch" href="https://upload.wikimedia.org" /></head>
      <body><a href="#main" className="sr-only z-[100] rounded bg-forest px-4 py-2 text-ivory focus:not-sr-only focus:fixed focus:left-2 focus:top-2">Skip to content</a><I18nProvider>{children}</I18nProvider><Toaster position="top-center" richColors closeButton /></body>
    </html>
  );
}
