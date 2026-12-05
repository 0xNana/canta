// Dry run by default. CANTA_LIVE=1 sends test tokens already held by a dedicated sponsor wallet.
import { createWalletClient, getAddress, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { fileURLToPath } from "node:url";
import { assertChain, balanceOf, CHAIN_ID, createBaseSepoliaClient, readTokenInfo } from "../src/chain.js";
import { buildApproveVaultTx, buildCreateGiftTx, defaultExpiry, readGiftIdFromReceipt } from "../src/create.js";
import { deriveJudgeKey, MAX_JUDGE_INDEX, parseJudgePool } from "../src/judge.js";
import { sealNote, signKeyProof } from "../src/gift.js";
import { baseSepolia } from "../src/network.js";
import { heldAmount } from "../src/quote.js";
import { readListedTokens } from "../src/vault.js";

async function main() {
  try { process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url))); }
  catch (err) { if (!(err instanceof Error && "code" in err && err.code === "ENOENT")) throw new Error("Cannot read .env."); }
  const env = process.env;
  if (!env.CANTA_VAULT_ADDRESS || !env.CANTA_JUDGE_STOCK || !env.CANTA_AGENT_PRIVATE_KEY || !env.CANTA_JUDGE_SEED) throw new Error("Set CANTA_VAULT_ADDRESS, CANTA_JUDGE_STOCK, CANTA_AGENT_PRIVATE_KEY and CANTA_JUDGE_SEED.");
  const vault = getAddress(env.CANTA_VAULT_ADDRESS);
  const token = getAddress(env.CANTA_JUDGE_STOCK);
  const count = Number(env.CANTA_JUDGE_COUNT ?? "10");
  const start = Number(env.CANTA_JUDGE_START ?? "0");
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(start) || start < 0 || start + count > MAX_JUDGE_INDEX + 1) throw new Error("Invalid judge count or start index.");
  const account = privateKeyToAccount(env.CANTA_AGENT_PRIVATE_KEY as Hex);
  const client = createBaseSepoliaClient(env.BASE_SEPOLIA_RPC_URL);
  await assertChain(client);
  if (!(await readListedTokens(client, vault)).includes(token)) throw new Error("Judge token is not listed.");
  const info = await readTokenInfo(token, client);
  const amount = heldAmount(env.CANTA_JUDGE_TOKENS_EACH ?? "1", info.decimals);
  if (amount === null || await balanceOf(token, account.address, client) < amount * BigInt(count)) throw new Error("Invalid quantity or insufficient test tokens.");
  // Validate the seed before signing anything.
  await deriveJudgeKey(env.CANTA_JUDGE_SEED as Hex, start);
  console.log(`Canta: ${count} stock gifts of ${env.CANTA_JUDGE_TOKENS_EACH ?? "1"} ${info.symbol} on chain ${CHAIN_ID}.`);
  if (env.CANTA_LIVE !== "1") { console.log("Dry run. Set CANTA_LIVE=1 to create the gifts."); return; }
  const wallet = createWalletClient({ account, chain: baseSepolia, transport: http(env.BASE_SEPOLIA_RPC_URL, { retryCount: 0 }) });
  const pool: string[] = [];
  const send = async (tx: ReturnType<typeof buildApproveVaultTx>) => {
    await client.call({ account: account.address, ...tx });
    const hash = await wallet.sendTransaction(tx);
    const receipt = await client.waitForTransactionReceipt({ hash, timeout: 180_000 });
    if (receipt.status !== "success") throw new Error("Transaction failed.");
    return receipt;
  };
  for (let index = start; index < start + count; index += 1) {
    const key = await deriveJudgeKey(env.CANTA_JUDGE_SEED as Hex, index);
    const keyAddress = privateKeyToAccount(key).address;
    await send(buildApproveVaultTx({ token, amount, vault }));
    const nowSeconds = (await client.getBlock()).timestamp;
    const tx = buildCreateGiftTx({ vault, token, amount, claimKeyAddress: keyAddress, expiry: defaultExpiry(nowSeconds), sealedNote: await sealNote(key, "Your first stock gift from Canta. A little stock, a lot of love. On Base Sepolia."), keyProof: await signKeyProof(key, vault, CHAIN_ID, account.address), nowSeconds });
    const giftId = readGiftIdFromReceipt(await send(tx), vault);
    pool.push(`${giftId}:${index}`);
    parseJudgePool(pool.join(","));
    // Print after each gift so an interrupted run retains the completed pool and next index.
    console.log(`CANTA_JUDGE_POOL=${pool.join(",")}`);
    console.log(`Next CANTA_JUDGE_START=${index + 1}`);
  }
}
try { await main(); }
catch { console.error("Canta could not prepare judge gifts. Check the testnet settings, balances and completed pool output before resuming."); process.exitCode = 1; }
