# Deploy Canta on Fly.io

The repository's Fly configuration uses the [current Base Sepolia deployment](deployment-testnet.json) and includes the public Privy app ID. The browser and server vault addresses must match. Use the funded testnet relayer configured in the vault.

```sh
fly apps create canta-base-sepolia
fly volumes create canta_data --app canta-base-sepolia --region lhr --size 1
node --env-file=.env -e 'const key=process.env.RELAYER_PRIVATE_KEY; if (!/^0x[0-9a-fA-F]{64}$/.test(key ?? "")) process.exit(1); process.stdout.write("RELAYER_PRIVATE_KEY="+key+"\n")' | fly secrets import --app canta-base-sepolia
fly deploy --app canta-base-sepolia
```

Add the configured HTTPS origin to the Privy application. Update the app name and both origin values in `fly.toml` if using a different Fly hostname. Keep a single Machine with the `canta_data` volume. SQLite and the GeoIP database use that volume.

After deployment, check that `/api/stocks` lists the configured vault tokens and run a testnet gift from creation through claim. Use the [release checks](release-checks.md) to verify an expired refund.
