# Deploy Canta on Railway

The project is configured with Railway Infrastructure as Code in [`.railway/railway.ts`](../.railway/railway.ts). It creates one GitHub-connected service, builds with the repository Dockerfile, and mounts a 1 GB persistent volume at `/data`. The service is pinned to one replica because SQLite and its claim records must not be shared across replicas. The same volume holds the local GeoIP database.

Create or select a Railway project and connect this repository to GitHub. Install the Railway CLI, authenticate, then link the repository to the target project and environment. Review the planned resources before applying:

```sh
railway login
railway link
railway config plan
railway config apply
```

The configured service uses the `main` branch and the `europe-west2` region. Change the branch or set a matching service and volume region in `.railway/railway.ts` if needed. Applying the config may trigger an initial deployment before the service has a generated domain or relayer key; create the domain, set `CANTA_PUBLIC_ORIGIN` to its full HTTPS origin, add `RELAYER_PRIVATE_KEY`, and redeploy. Allow the origin in the Privy app.

The IaC configuration supplies the public build-time values and non-secret runtime settings. Add `RELAYER_PRIVATE_KEY` as a Railway service variable; it must belong to the vault's funded relayer. Confirm these configured values before deployment:

| Variable | Value |
| --- | --- |
| `PORT` | `3000` |
| `CANTA_VAULT_ADDRESS` and `NEXT_PUBLIC_CANTA_VAULT_ADDRESS` | The vault in [the Base Sepolia deployment record](deployment-testnet.json) |
| `NEXT_PUBLIC_PRIVY_APP_ID` | The configured Privy app ID |
| `CANTA_PUBLIC_ORIGIN` | The Railway HTTPS origin |
| `BASE_SEPOLIA_RPC_URL` | `https://sepolia.base.org` |
| `CANTA_SQLITE_PATH` | `/data/canta.sqlite` |
| `ILA_FIELDS` | `country,region1` |
| `ILA_DATA_DIR` | `/data/geoip` |
| `ILA_TMP_DATA_DIR` | `/data/geoip-tmp` |
| `ILA_SKIP_INITIAL_RELOAD` and `ILA_SILENT` | `true` |

The deployment is ready when `/api/stocks` returns the three listed Base Sepolia tokens. For public requests, the service resolves eligibility from the Railway HTTP edge's visitor IP using the local GeoIP database.
