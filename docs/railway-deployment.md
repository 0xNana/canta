# Deploy the Canta API on Railway

The Railway service runs only the API. The Next.js frontend is deployed separately on Vercel; browser requests go directly to the Railway domain. Railway Infrastructure as Code in [`.railway/railway.ts`](../.railway/railway.ts) creates one GitHub-connected API service and a 500 MB persistent volume mounted at `/data`. It is pinned to one replica because SQLite claim records must not be shared across replicas. The local GeoIP database also lives on this volume.

Create or select a Railway project and connect this repository to GitHub. Install the Railway CLI, authenticate, link the repository to the target project and environment, then inspect and apply the configuration:

```sh
railway login
railway link
railway config plan
railway config apply
```

The service uses the `main` branch and `europe-west2` region. Change the branch or set a matching service and volume region in `.railway/railway.ts` if needed. Generate a public domain for the `canta` service. Set the runtime variables below in Railway; do not put the relayer key in Vercel or a build argument.

| Variable | Value |
| --- | --- |
| `HOST` | `0.0.0.0` |
| `PORT` | `3000` (Railway supplies this) |
| `CANTA_VAULT_ADDRESS` and `NEXT_PUBLIC_CANTA_VAULT_ADDRESS` | The vault in [the Base Sepolia deployment record](deployment-testnet.json) |
| `NEXT_PUBLIC_PRIVY_APP_ID` | The Privy app ID |
| `CANTA_PUBLIC_ORIGIN` | Exact HTTPS origin of the Vercel frontend, with no path |
| `BASE_SEPOLIA_RPC_URL` | `https://sepolia.base.org` |
| `RELAYER_PRIVATE_KEY` | Funded key matching the vault's relayer |
| `CANTA_SQLITE_PATH` | `/data/canta.sqlite` |
| `ILA_FIELDS` | `country,region1` |
| `ILA_DATA_DIR` | `/data/geoip` |
| `ILA_TMP_DATA_DIR` | `/data/geoip-tmp` |
| `ILA_SKIP_INITIAL_RELOAD` and `ILA_SILENT` | `true` |

Set `CANTA_PUBLIC_ORIGIN` to the production Vercel origin, for example `https://canta.example`, not to the Railway API domain. This exact value controls browser CORS and public gift links. Preview deployments have different origins and are not allowed by the production API.

Set `NEXT_PUBLIC_CANTA_API_ORIGIN` in the Vercel project to the Railway service's HTTPS origin, for example `https://canta-api.up.railway.app`. Then redeploy the frontend so the public value is included in its build.

The API is ready when `https://<railway-domain>/api/stocks` returns the listed Base Sepolia tokens. Eligibility requests use the visitor IP supplied by Railway and resolve location against the local GeoIP database; visitor addresses are not sent to an external lookup service.
