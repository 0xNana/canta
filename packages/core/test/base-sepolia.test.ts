import { describe, expect, it } from "vitest";
import { createBaseSepoliaClient } from "../src/chain.js";
import { baseSepolia } from "../src/network.js";
import { heldAmount, handleHeldQuote } from "../src/quote.js";
import { getAddress, type PublicClient } from "viem";

describe("Base Sepolia", () => {
  it("uses chain 84532 and test ETH for default RPC reads", () => {
    expect(createBaseSepoliaClient().chain?.id).toBe(84532);
    expect(baseSepolia.nativeCurrency.symbol).toBe("ETH");
    expect(baseSepolia.rpcUrls.default.http[0]).toBe("https://sepolia.base.org");
  });
  it("converts a held-token quantity without rounding or floating point", () => {
    expect(heldAmount("1.123456789012345678", 18)).toBe(1123456789012345678n);
    expect(heldAmount("1.1234567", 6)).toBeNull();
    for (const text of ["0", "0.9", "101", "1e2", "-1", "NaN"]) expect(heldAmount(text, 18)).toBeNull();
  });
  it("rejects a restricted place before reading the chain", async () => {
    const response = await handleHeldQuote({ client: {} as PublicClient, vault: "0x0000000000000000000000000000000000000001" }, {}, { country: "IR" });
    expect(response.status).toBe(403);
  });
  it("quotes only listed tokens already held by the sender and refuses insufficient balances", async () => {
    const stock = getAddress("0x0000000000000000000000000000000000000002");
    const wallet = getAddress("0x0000000000000000000000000000000000000003");
    const vault = getAddress("0x0000000000000000000000000000000000000004");
    let balance = 10n * 10n ** 18n;
    const client = {
      getChainId: async () => 84532,
      readContract: async ({ functionName }: { functionName: string }) => {
        if (functionName === "listedTokens") return [stock];
        if (functionName === "decimals") return 18;
        if (functionName === "symbol") return "tNVDA";
        if (functionName === "balanceOf") return balance;
        throw new Error("No multiplier on an ordinary demo ERC-20.");
      },
      call: async () => ({ data: "0x" }),
    } as unknown as PublicClient;
    const body = { stock, wallet, usdAmount: "5" };
    expect(await handleHeldQuote({ client, vault }, body, { country: "GH" })).toEqual({ status: 200, body: { ok: true, step: "held", stock, usdAmount: "5", amount: "5000000000000000000" } });
    balance = 0n;
    expect((await handleHeldQuote({ client, vault }, body, { country: "GH" })).body).toEqual({ ok: false, error: "insufficient_stock" });
    expect((await handleHeldQuote({ client, vault }, { ...body, stock: wallet }, { country: "GH" })).body).toEqual({ ok: false, error: "not_listed" });
  });
});
