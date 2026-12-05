#!/usr/bin/env bash
# Blockscout verification on Base Sepolia.
set -euo pipefail
cd "$(dirname "$0")"
[ "$#" -eq 2 ] || { echo "usage: ./verify.sh <vault-address> <ABI-encoded-constructor-args>" >&2; exit 2; }
forge verify-contract "$1" src/CantaVault.sol:CantaVault --chain 84532 \
    --verifier blockscout --verifier-url https://base-sepolia.blockscout.com/api/ \
    --constructor-args "$2" --watch
