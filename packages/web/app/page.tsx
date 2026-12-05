import Link from "next/link";
import { GiftDemo } from "@/components/demo/GiftDemo";
import { SiteNav } from "@/components/nav/SiteNav";
import "./home.css";

const steps = [
  { icon: "＋", title: "Create", description: "Choose a stock position, write a message, and set an optional unlock time." },
  { icon: "↗", title: "Send", description: "Share the private link while the position is held in the Canta vault." },
  { icon: "✓", title: "Claim", description: "The recipient passes eligibility checks before the vault releases the stock." },
];

export default function Home() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main-content">
        <section className="landing-hero home-container" aria-labelledby="home-title">
          <div className="landing-copy">
            <p className="home-kicker"><span className="base-square" aria-hidden="true" /> Built on Base Sepolia</p>
            <h1 id="home-title">Give a piece of<br />the <em>upside.</em></h1>
            <p className="landing-description">Turn a stock position into a gift. Add your message, choose when it can open, and send it with a link.</p>
            <div className="landing-actions">
              <Link className="home-button" href="/send" prefetch={false}>Create a gift <span aria-hidden="true">↗</span></Link>
              <a className="home-button home-button-secondary" href="#demo">Try the demo <span aria-hidden="true">↓</span></a>
            </div>
            <p className="landing-footnote">Base Sepolia test tokens have no monetary value.</p>
          </div>

          <div className="gift-art" aria-label="Preview of a gift containing 5.00 test units of NVIDIA">
            <div className="gift-art-grid" aria-hidden="true" />
            <div className="gift-art-squares" aria-hidden="true"><i /><i /><i /></div>
            <div className="gift-art-caption"><span>GIFT PREVIEW</span><span><i /> BASE SEPOLIA</span></div>
            <div className="gift-ticket">
              <div className="gift-ticket-top"><span><i className="ticket-mark" aria-hidden="true" /> canta</span><span>STOCK GIFT</span></div>
              <div className="gift-ticket-position">
                <div><strong>NVDA</strong><small>NVIDIA</small></div>
                <div><strong>5.00</strong><small>TEST UNITS</small></div>
              </div>
              <p>“Here’s to what you build next.”</p>
              <div className="gift-ticket-bottom"><span><i aria-hidden="true" /> In escrow</span><span>Ready after eligibility check</span></div>
            </div>
            <span className="gift-art-index" aria-hidden="true">+</span>
          </div>
        </section>

        <section className="home-journey" id="how" aria-label="How a Canta gift works">
          <ol className="home-container">
            {steps.map((step) => (
              <li key={step.title}>
                <span className="journey-icon" aria-hidden="true">{step.icon}</span>
                <div><h2>{step.title}</h2><p>{step.description}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-demo-section home-container" id="demo" aria-labelledby="demo-heading">
          <div className="demo-heading-row">
            <div><p className="home-kicker"><span className="base-square" aria-hidden="true" /> Interactive demo</p><h2 id="demo-heading">Follow a gift.</h2></div>
            <p>Play the sender and recipient. Try an eligible claim, a blocked claim, or an expired link that returns the position to the sender.</p>
          </div>
          <GiftDemo />
        </section>

        <section className="home-rules" aria-labelledby="rules-heading">
          <div className="home-container home-rules-inner">
            <h2 id="rules-heading">Where the position goes</h2>
            <dl>
              <div><dt>Before acceptance</dt><dd>The vault holds the tokens in escrow. The sender retains the right to a refund after expiry. The recipient owns the tokens once the claim settles.</dd></div>
              <div><dt>At expiry</dt><dd>Gifts expire 7, 30, or 90 days after creation. When the deadline arrives, claiming closes and refunds open.</dd></div>
              <div><dt>If a recipient is ineligible</dt><dd>The claim stops before any transfer. If the gift goes unclaimed, the sender can use My gifts to return the position to their original wallet after expiry.</dd></div>
            </dl>
          </div>
        </section>
      </main>

      <footer className="home-footer home-container">
        <Link href="/" className="footer-mark"><span className="base-square" aria-hidden="true" /> canta</Link>
        <p>Independent stock gifting on Base Sepolia.</p>
        <nav aria-label="Footer"><Link href="/docs">Docs ↗</Link><Link href="/send">Send a gift ↗</Link></nav>
      </footer>
    </div>
  );
}
