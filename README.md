# Canta

Canta packages a stock position as a gift on Base Sepolia. The sender chooses a position they already hold, adds a private message, and can set an unlock date before sharing the link.

## Try the walkthrough

Use Node 22 to run the web workspace.

```sh
npm ci
npm run dev --workspace=@canta/web
```

Open [the interactive demo](http://localhost:3000/#demo). It simulates wallet balances, escrow, claims, and refunds in the browser without a wallet or a deployed vault.

For live API features, copy `.env.example` to `.env` and configure the server settings there, including a deployed vault, its matching relayer key, and either SQLite or `CANTA_ALLOW_MEMORY_STORE=1` for local use. Then start `npm run serve --workspace=@canta/core` in a second terminal. The frontend runs on port 3000 and the local API on port 3001.

- **Eligible claim.** Create a gift, send the demo link, open it as the recipient, choose **Eligible location**, confirm the declaration, and claim. The position moves from the demo sender to escrow, then to the demo recipient.
- **Blocked claim and refund.** Run another gift with **Restricted location**. Canta refuses the claim. Advance to expiry and click **Refund to sender**. Escrow returns to zero and the sender gets the full demo position back.
- **Expired claim.** Choose **After expiry** and attempt to claim. The position stays in escrow until you refund it.
- **Timed release.** Pick a future unlock time before expiry. An early claim stays locked. Advance to the unlock time and try again.

## Custody and deadlines

The CantaVault contract takes custody when a gift is created. The sender retains the right to recover the unclaimed position after expiry. The recipient receives the tokens only when an eligible claim settles. The vault enforces both the optional unlock time and the expiry timestamp. The send form offers 7, 30, or 90 days from creation. The relayer stops submitting claims during the final minute to leave time for settlement.

Canta checks the recipient’s connection location and declaration before it submits a claim. These checks demonstrate a testnet policy. The demo tokens have no backing, market value, or equity rights.

A failed claim leaves the position in escrow. Once the deadline passes, the sender can use **My gifts → Refund to wallet**. The refund transaction always pays the original sender recorded by the vault. For a gift missing from browser history, call `refund(giftId)` on the vault through the explorer or CLI. The caller pays gas. A refund requires a transaction.

## Configure Base Sepolia

The current [Base Sepolia deployment](docs/deployment-testnet.json) records the vault, the three demo stock contracts, and the creation transactions. The deployer wallet received 10,000 test units of each stock.

### Deploy a new vault

Set `CANTA_STOCK_ADDRESSES` to a comma-separated list of ERC-20s already deployed on Base Sepolia. To mint demo positions to the deployer, run the optional demo stock script first.

```sh
cp .env.example .env
cd packages/contracts
./install-deps.sh
./deploy.sh demo-stocks
# Put the printed token addresses in .env as CANTA_STOCK_ADDRESSES.
./deploy.sh testnet
```

Set the funded testnet `DEPLOYER_PRIVATE_KEY` and a separate funded relayer in `.env` before running the scripts. Set `CANTA_VAULT_ADDRESS` and `NEXT_PUBLIC_CANTA_VAULT_ADDRESS` to the printed vault address. Configure `RELAYER_PRIVATE_KEY` for the vault's relayer, set `NEXT_PUBLIC_PRIVY_APP_ID` for a Privy app with Base Sepolia enabled, and configure the app origin and server store. The deployer can transfer demo stock tokens to the sender’s wallet. Restart or rebuild the web app after changing public configuration.

| Setting | Value |
| --- | --- |
| Chain ID | `84532` |
| Currency | Test ETH |
| RPC | `https://sepolia.base.org` |
| Explorer | [Base Sepolia Blockscout](https://base-sepolia.blockscout.com) |

[Base network information](https://docs.base.org/get-started/connect-to-base) · [Test ETH faucets](https://docs.base.org/get-started/get-funds) · [Architecture](ARCHITECTURE.md) · [Vercel frontend](docs/vercel-deployment.md) · [Railway API](docs/railway-deployment.md) · [Release checks](docs/release-checks.md)
