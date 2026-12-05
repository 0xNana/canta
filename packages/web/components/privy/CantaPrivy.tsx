"use client";

import { PrivyProvider, type PrivyClientConfig } from "@privy-io/react-auth";
import { Component, createContext, useContext, useMemo, type ReactNode } from "react";
import { baseSepolia } from "@/lib/chain";

// Privy throws on any app id that is not exactly this long, and the throw would take the whole page down.
const APP_ID_LENGTH = 25;

const SignInUnavailable = createContext(false);

/** False when the page was built without a usable Privy app id, so the page can say so instead of crashing. */
export function useSignInAvailable(): boolean {
  return !useContext(SignInUnavailable);
}

const config = (nonce: string | undefined): PrivyClientConfig => ({
  loginMethods: ["google", "email"],
  embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
  defaultChain: baseSepolia,
  supportedChains: [baseSepolia],
  appearance: {
    theme: "light",
    accentColor: "#0000FF",
    logo: "/logo.svg",
    landingHeader: "Sign in to open your gift",
    loginMessage: "Canta makes a wallet for you. No seed phrase, no fees.",
    walletChainType: "ethereum-only",
  },
  scriptNonce: nonce,
});

/**
 * A browser that blocks site data makes Privy throw as it starts (localStorage raises SecurityError),
 * which would take the whole page down. The page then carries on without sign-in instead, and says so.
 */
class PrivyFailSafe extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Privy's sign-in, mounted only around the parts of the site that need it. It is not in the root
 * layout on purpose: the claim page must take the claim key out of the address bar before this
 * loads, because Privy sends the page address to its server when Google sign-in starts (C12).
 * `nonce` is the response's script nonce from proxy.ts.
 */
export function CantaPrivy({ nonce, children, fallback }: { nonce: string | undefined; children: ReactNode; fallback?: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID ?? "";
  const settings = useMemo(() => config(nonce), [nonce]);
  // Descendants use Privy hooks. Rendering them without a provider also throws during SSR,
  // where an error boundary cannot recover. Keep them unmounted until sign-in is available.
  const unavailable = (
    <SignInUnavailable.Provider value={true}>
      {fallback ?? <p role="status" style={{ padding: "2rem" }}>Canta’s wallet connection is unavailable right now. Please try again later.</p>}
    </SignInUnavailable.Provider>
  );
  if (appId.length !== APP_ID_LENGTH) {
    return unavailable;
  }
  return (
    <PrivyFailSafe fallback={unavailable}>
      <SignInUnavailable.Provider value={false}>
        <PrivyProvider appId={appId} config={settings}>
          {children}
        </PrivyProvider>
      </SignInUnavailable.Provider>
    </PrivyFailSafe>
  );
}
