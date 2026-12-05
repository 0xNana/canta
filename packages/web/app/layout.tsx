import type { Metadata } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";
import { siteOrigin } from "@/lib/site";

const sans = localFont({ src: "./fonts/Geist.woff2", weight: "100 900", variable: "--font-canta-sans", display: "swap" });
const mono = localFont({ src: "./fonts/GeistMono.woff2", weight: "100 900", variable: "--font-mono", display: "swap" });

// Each response has its own script nonce from proxy.ts, and only a page rendered for that request
// can carry it; a page prerendered at build time would have its scripts blocked.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: "Canta · Stock gifts on Base", template: "%s · Canta" },
  description: "Gift a test stock position with a private note and an optional unlock date on Base Sepolia.",
  openGraph: { type: "website", siteName: "Canta" },
  twitter: { card: "summary_large_image" },
};

// A browser that blocks site data throws on the first touch of localStorage, and Privy touches it as
// its module loads, before React can catch anything, so every page would fail. This runs first and
// puts a memory-only store in its place; window.__cantaStorageBlocked tells the send page nothing can
// really be saved, so it still refuses to send (storage.ts storageWorks).
const STORAGE_GUARD = `(function () {
  function memory() {
    var data = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; },
      clear: function () { data = {}; },
      key: function (i) { var keys = Object.keys(data); return i < keys.length ? keys[i] : null; },
      get length() { return Object.keys(data).length; }
    };
  }
  ["localStorage", "sessionStorage"].forEach(function (name) {
    try { void window[name].length; } catch (e) {
      try { Object.defineProperty(window, name, { value: memory(), configurable: true }); window.__cantaStorageBlocked = true; } catch (e2) {}
    }
  });
})();`;

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: STORAGE_GUARD }} />
      </head>
      <body className="bg-bg text-ink font-body antialiased">
        <a className="skip-link" href="#main-content">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
