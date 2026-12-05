"use client";

import { useRef, useState, type FormEvent } from "react";
import { checkEligibility } from "@canta/core/src/eligibility.js";

const STOCKS = { NVDA: "NVIDIA", AAPL: "Apple", MSFT: "Microsoft" };
const DAY_MS = 86_400_000;
const WALLET_UNITS = 100;
const STEPS = ["Create", "Send", "Claim"];

type Stock = keyof typeof STOCKS;
type Stage = "create" | "send" | "sent" | "claim" | "locked" | "ineligible" | "expired" | "claimed" | "refunded";
type Scenario = "eligible" | "ineligible" | "expired";
type Gift = { stock: Stock; units: number; note: string; unlockAt: number; expiry: number };

function timeText(ms: number) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(ms);
}

export function GiftDemo() {
  const [stage, setStage] = useState<Stage>("create");
  const [stock, setStock] = useState<Stock>("NVDA");
  const [units, setUnits] = useState("5");
  const [note, setNote] = useState("Here’s to what you build next.");
  const [unlock, setUnlock] = useState("");
  const [days, setDays] = useState("30");
  const [scenario, setScenario] = useState<Scenario>("eligible");
  const [declaration, setDeclaration] = useState(false);
  const [gift, setGift] = useState<Gift | null>(null);
  const [clock, setClock] = useState(0);
  const [error, setError] = useState("");
  const panel = useRef<HTMLHeadingElement>(null);

  function go(next: Stage) {
    setStage(next);
    setError("");
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = Date.now();
    const quantity = Number(units);
    const expiry = now + Number(days) * DAY_MS;
    const unlockAt = unlock === "" ? 0 : Date.parse(unlock);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > WALLET_UNITS) {
      setError("Enter between 1 and 100 test units.");
      return;
    }
    if (!Number.isFinite(unlockAt) || (unlockAt !== 0 && (unlockAt <= now || unlockAt >= expiry))) {
      setError("Choose an unlock time in the future and before expiry.");
      return;
    }
    setGift({ stock, units: quantity, note: note.trim(), unlockAt, expiry });
    setClock(now);
    go("send");
  }

  function claim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (gift === null) return;
    const now = scenario === "expired" ? gift.expiry : clock;
    setClock(now);
    if (now >= gift.expiry) {
      go("expired");
      return;
    }
    if (now < gift.unlockAt) {
      go("locked");
      return;
    }
    const result = checkEligibility({ country: scenario === "ineligible" ? "US" : "GH" }, declaration);
    if (result.ok) go("claimed");
    else if (result.reason === "no_declaration") setError("Confirm the recipient’s declaration to continue.");
    else go("ineligible");
  }

  function expire() {
    if (gift === null) return;
    setClock(gift.expiry);
    go("expired");
  }

  function reset() {
    setGift(null);
    setDeclaration(false);
    setScenario("eligible");
    go("create");
  }

  const stepIndex = stage === "create" ? 0 : stage === "send" || stage === "sent" ? 1 : 2;
  const ticker = gift?.stock ?? stock;
  const amount = gift?.units ?? 0;
  const inVault = gift !== null && stage !== "claimed" && stage !== "refunded";
  const custody = stage === "claimed" ? "Recipient wallet" : inVault ? "Canta vault" : "Sender wallet";
  const senderBalance = inVault || stage === "claimed" ? Number((WALLET_UNITS - amount).toFixed(2)) : WALLET_UNITS;
  const expiry = gift === null ? `${days} days from creation` : timeText(gift.expiry);
  const title = {
    create: "Create a gift", send: "Share the gift", sent: "Gift link sent", claim: "Open the gift", locked: "This gift is time-locked",
    ineligible: "Recipient ineligible", expired: "Gift expired", claimed: "Gift claimed", refunded: "Refund complete",
  }[stage];

  return (
    <div className="demo-shell">
      <div className="demo-topbar">
        <ol aria-label="Demo progress">
          {STEPS.map((label, index) => <li key={label} aria-current={index === stepIndex ? "step" : undefined} data-done={index < stepIndex}>
            <span aria-hidden="true">{index < stepIndex ? "✓" : index + 1}</span>{label}
          </li>)}
        </ol>
        <span className="demo-mode">Simulation · no wallet required</span>
      </div>
      <div className="demo-grid">
        <div className="demo-panel">
          <h3 ref={panel} tabIndex={-1}>{title}</h3>
          {stage === "create" && (
            <form className="demo-form" onSubmit={create}>
              <div className="demo-form-row">
                <label>Stock<select value={stock} onChange={(event) => setStock(event.target.value as Stock)}>
                  {Object.entries(STOCKS).map(([symbol, name]) => <option value={symbol} key={symbol}>{symbol} · {name}</option>)}
                </select></label>
                <label>Test units<input type="number" min="1" max={WALLET_UNITS} step="0.01" value={units} onChange={(event) => setUnits(event.target.value)} required /></label>
              </div>
              <label>Message <span>Optional</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={160} /></label>
              <div className="demo-form-row">
                <label>Unlock date and time <span>Optional</span><input type="datetime-local" value={unlock} onChange={(event) => setUnlock(event.target.value)} /></label>
                <label>Expires after<select value={days} onChange={(event) => setDays(event.target.value)}>
                  <option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option>
                </select></label>
              </div>
              <button className="home-button" type="submit">Create demo gift <span aria-hidden="true">↗</span></button>
            </form>
          )}
          {stage === "send" && <>
            <p>The gift is ready to share. The position has moved from the sender’s wallet into escrow. Anyone with the private link can attempt to claim it.</p>
            <button className="home-button" type="button" onClick={() => go("sent")}>Send demo link <span aria-hidden="true">↗</span></button>
          </>}
          {stage === "sent" && <>
            <p>The demo recipient received the private link. Open it to see how the claim check works.</p>
            <button className="home-button" type="button" onClick={() => go("claim")}>Open as recipient <span aria-hidden="true">↗</span></button>
          </>}
          {stage === "claim" && <>
            <form className="demo-form" onSubmit={claim}>
              <label>Claim scenario<select value={scenario} onChange={(event) => {
                setScenario(event.target.value as Scenario);
                setDeclaration(false);
                setError("");
              }}>
                <option value="eligible">Eligible location</option>
                <option value="ineligible">Restricted location</option>
                <option value="expired">After expiry</option>
              </select></label>
              {scenario === "eligible" && <label className="demo-check">
                <input type="checkbox" checked={declaration} onChange={(event) => setDeclaration(event.target.checked)} />
                <span>I confirm I am eligible under the demo policy.</span>
              </label>}
              <button className="home-button" type="submit">Check eligibility and claim <span aria-hidden="true">↗</span></button>
            </form>
          </>}
          {stage === "locked" && gift !== null && <>
            <p>The position stays in escrow until {timeText(gift.unlockAt)}.</p>
            <button className="home-button" type="button" onClick={() => { setClock(gift.unlockAt); go("claim"); }}>Advance to unlock time <span aria-hidden="true">→</span></button>
          </>}
          {stage === "ineligible" && <>
            <p>Canta blocked this claim before any transfer. If the gift goes unclaimed, the sender can refund it after expiry.</p>
            <button className="home-button" type="button" onClick={expire}>Advance to expiry <span aria-hidden="true">→</span></button>
          </>}
          {stage === "expired" && <>
            <p>The claim window has closed. In My gifts, the sender can now submit a refund to the wallet that funded the gift.</p>
            <button className="home-button" type="button" onClick={() => go("refunded")}>Refund to sender <span aria-hidden="true">↩</span></button>
          </>}
          {(stage === "claimed" || stage === "refunded") && <>
            <p>{amount} {ticker} test units {stage === "claimed" ? "moved from escrow to the recipient’s wallet." : "returned from escrow to the sender’s original wallet."}</p>
            {stage === "claimed" && gift?.note && <blockquote>{gift.note}</blockquote>}
            <button className="home-button home-button-secondary" type="button" onClick={reset}>Run another demo <span aria-hidden="true">↻</span></button>
          </>}
          {error === "" ? null : <p className="demo-error" role="alert">{error}</p>}
        </div>

        <aside className="demo-receipt" aria-label="Gift status" aria-live="polite">
          <div className="demo-receipt-heading"><span className="journey-icon" aria-hidden="true">◇</span><div><h3>Position status</h3><p>{STOCKS[ticker]} · {ticker} test units</p></div></div>
          <dl>
            <div><dt>Position held by</dt><dd>{custody}</dd></div>
            <div><dt>Claim opens</dt><dd>{gift?.unlockAt ? timeText(gift.unlockAt) : "After creation"}</dd></div>
            <div><dt>Expires</dt><dd>{expiry}</dd></div>
          </dl>
          <dl className="demo-balances">
            <div><dt>Sender</dt><dd>{senderBalance}</dd></div>
            <div><dt>Escrow</dt><dd>{inVault ? amount : 0}</dd></div>
            <div><dt>Recipient</dt><dd>{stage === "claimed" ? amount : 0}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
