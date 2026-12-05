# Deploy the Canta frontend on Vercel

The Vercel project serves the Next.js frontend only. The API is a separate Railway service; see [Railway API deployment](railway-deployment.md).

## Create the Vercel project

Import this repository and configure:

- **Framework preset:** Next.js
- **Root Directory:** `packages/web`
- **Include files outside the Root Directory:** enabled, because the web app imports the `packages/core` workspace
- **Build command:** use the detected Next.js build command
- **Output directory:** leave the default

Vercel builds the frontend from the monorepo. The API route is not deployed with it.

## Configure environment variables

Set these for Production before the first build. Use the same values for Preview only if those deployments should be able to call the production API.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_CANTA_API_ORIGIN` | The Railway API's HTTPS origin, with no path, e.g. `https://canta-api.up.railway.app` |
| `NEXT_PUBLIC_CANTA_VAULT_ADDRESS` | The deployed Base Sepolia vault address |
| `NEXT_PUBLIC_PRIVY_APP_ID` | The Privy app ID configured for Base Sepolia |
| `CANTA_PUBLIC_ORIGIN` | The Vercel production HTTPS origin, with no path |

`NEXT_PUBLIC_CANTA_API_ORIGIN` and `NEXT_PUBLIC_CANTA_VAULT_ADDRESS` are public build-time settings. Never put `RELAYER_PRIVATE_KEY` or other server secrets in Vercel. Add the production frontend origin to the Privy app's allowed domains.

In Railway, set `CANTA_PUBLIC_ORIGIN` to the exact same Vercel production origin. The API accepts browser requests only from that origin. Vercel Preview deployments have distinct origins and therefore cannot call the production API unless its origin policy is deliberately changed.

After deployment, check that the frontend loads and that `https://<railway-domain>/api/stocks` returns a JSON stock list. In the browser, verify the API requests target the Railway domain and are not blocked by CORS or Content Security Policy.

## Local development

Copy `.env.example` to `.env`, then run the frontend and API in separate terminals:

```sh
npm run serve --workspace=@canta/core
npm run dev --workspace=@canta/web
```

The frontend runs on `http://localhost:3000`; the API listens on `http://localhost:3001`. The web app defaults to that local API origin in development. To use live API flows, configure the local server with a deployed vault, its matching relayer key, and either `CANTA_SQLITE_PATH` or `CANTA_ALLOW_MEMORY_STORE=1`. The browser-only walkthrough works without starting the API.
