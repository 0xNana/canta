# Canta release checks

- Confirm the deployment, browser wallet and RPC use Base Sepolia, chain 84532.
- Run `npm test`, the web type check, and a production build. Run `forge test` in `packages/contracts`.
- Create a gift with a message and a future unlock. Verify that the wallet is debited, the vault holds the position, and a claim cannot settle before unlock.
- Claim an eligible gift after unlock. Check the recipient’s balance and the `GiftClaimed` receipt.
- Attempt a claim from a restricted region. Check that no claim is submitted and the position stays in escrow.
- When the gift expires, use **My gifts** to submit a refund. Confirm the `GiftRefunded` receipt and the original sender’s token balance.
- Verify that the home-page simulation displays the eligible, ineligible, expired, and refunded states without live settings.
