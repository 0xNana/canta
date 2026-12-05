import { defineRailway, github, preserve, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  const data = volume("canta-data", {
    region: "europe-west2",
    sizeMB: 500,
  });

  const api = service("canta", {
    source: github("0xNana/canta", { branch: "main" }),
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    deploy: {
      region: "europe-west2",
      numReplicas: 1,
      healthcheckPath: "/api/stocks",
      healthcheckTimeout: 300,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 3,
    },
    volumeMounts: {
      "/data": data,
    },
    env: {
      NODE_ENV: "production",
      HOST: "0.0.0.0",
      PORT: "3000",
      BASE_SEPOLIA_RPC_URL: "https://sepolia.base.org",
      CANTA_VAULT_ADDRESS: "0x6815D8d4E3a306AfC20B05b7c1dEb8beF6441936",
      NEXT_PUBLIC_CANTA_VAULT_ADDRESS: "0x6815D8d4E3a306AfC20B05b7c1dEb8beF6441936",
      NEXT_PUBLIC_PRIVY_APP_ID: "cmmansa0x009y0cjgu4ucs56n",
      CANTA_SQLITE_PATH: "/data/canta.sqlite",
      CANTA_PUBLIC_ORIGIN: "https://sendcanta.vercel.app",
      RELAYER_PRIVATE_KEY: preserve(),
      ILA_FIELDS: "country,region1",
      ILA_DATA_DIR: "/data/geoip",
      ILA_TMP_DATA_DIR: "/data/geoip-tmp",
      ILA_SKIP_INITIAL_RELOAD: "true",
      ILA_SILENT: "true",
    },
  });

  return project("canta", {
    resources: [api, data],
  });
});
