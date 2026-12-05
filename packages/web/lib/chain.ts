import { createPublicClient, getAddress, http, zeroAddress } from "viem";
import { baseSepolia } from "@canta/core/src/network.js";

export { baseSepolia };
export const BASE_SEPOLIA_RPC = baseSepolia.rpcUrls.default.http[0];
export const publicClient = createPublicClient({ chain: baseSepolia, transport: http(BASE_SEPOLIA_RPC) });

// A fresh testnet deployment is required. No mainnet address is reused.
const configuredVault = process.env.NEXT_PUBLIC_CANTA_VAULT_ADDRESS;
export const VAULT = configuredVault ? getAddress(configuredVault) : zeroAddress;
export const VAULT_CONFIGURED = VAULT !== zeroAddress;
