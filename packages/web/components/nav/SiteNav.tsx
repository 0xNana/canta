import Link from "next/link";
import "./nav.css";

export function SiteNav({ page = "landing" }: { page?: "landing" | "send" }) {
  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main">
        <Link className="site-brand" href="/" aria-label="Canta home">
          <span className="canta-mark" aria-hidden="true"><i /></span>
          <span className="site-wordmark">canta</span>
        </Link>
        <div className="site-links">
          <Link className="site-link" href="/#how">How it works</Link>
          <Link className="site-link" href="/#demo">Demo</Link>
          <Link className="site-link" href="/docs" prefetch={false}>Docs</Link>
        </div>
        <div className="site-nav-right">
          <span className="site-network"><i aria-hidden="true" /> Base Sepolia</span>
          {page === "landing" && <Link className="site-nav-cta" href="/send" prefetch={false}>Send a gift <span aria-hidden="true">↗</span></Link>}
        </div>
      </nav>
    </header>
  );
}
