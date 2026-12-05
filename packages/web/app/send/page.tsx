import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { SiteNav } from "@/components/nav/SiteNav";
import { CantaPrivy } from "@/components/privy/CantaPrivy";
import { SendPage } from "@/components/send/SendPage";

// The script nonce is per request, so this page must be rendered for each one.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Send a gift",
  description: "Send stocks to someone you love. Pick a stock, add a personal note, and share a gift link. Currently on Base Sepolia.",
};

export default async function Send() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const fallback = (
    <div className="send-page">
      <SiteNav page="send" />
      <main className="send-main" id="main-content">
        <header className="send-head">
          <p className="send-label">BASE SEPOLIA</p>
          <h1 className="send-title">Create a stock gift</h1>
          <p className="send-intro">Wallet connection is unavailable. You can still create, send, claim, and refund a gift in the interactive demo.</p>
          <Link className="send-link" href="/#demo">Open the interactive demo ↗</Link>
        </header>
      </main>
    </div>
  );
  return (
    <CantaPrivy nonce={nonce} fallback={fallback}>
      <SendPage />
    </CantaPrivy>
  );
}
