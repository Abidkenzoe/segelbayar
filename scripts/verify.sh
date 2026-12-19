#!/usr/bin/env bash
# SegelBayar — verify a shielded invoice payment with a viewing key only.
# No spend key involved. NU8 testnet only.
#
# Usage:
#   UFVK=<seller unified full viewing key> BIRTHDAY=<height near tip> ./verify.sh <invoice_hash>
#
# Requires zingolib-cli v9 (NU8): zingolabs/zingolib tag zingolib_v9.0.0-rc.0
#   cargo build --release -p zingolib-cli --no-default-features --features nakednet-test-mode
# Point ZINGO at the binary if it is not on PATH.
set -euo pipefail

HASH="${1:?usage: verify.sh <invoice_hash>}"
: "${UFVK:?set UFVK to the seller unified full viewing key}"
: "${BIRTHDAY:?set BIRTHDAY to a height before the payment, near the chain tip}"
ZINGO="${ZINGO:-zingolib-cli}"
SERVER="${SERVER:-https://testnet.zec.rocks:443}"
DIR="$(mktemp -d)"
trap 'rm -rf "$DIR"' EXIT

# Watch-only wallet from the viewing key. Birthday must sit close to the tip:
# public lightwalletd throttles long sync ranges (ENHANCE_YOUR_CALM).
"$ZINGO" --chain testnet --data-dir "$DIR/view" --viewkey "$UFVK" \
  --birthday "$BIRTHDAY" --offline wallet_kind >/dev/null

# Sync (state persists progressively; rerun if the server throttles).
"$ZINGO" --chain testnet --data-dir "$DIR/view" --server "$SERVER" \
  --waitsync balance || true

echo "--- value transfers seen by the viewing key ---"
"$ZINGO" --chain testnet --data-dir "$DIR/view" --offline messages

echo
echo "Match check: a transfer is PAID only if memo == INV1:$HASH and value == invoice amount_zat."
echo "Reference spike payment: txid e7d31f0d54f2387a1c57588e6b80c07d4d6fe1a27a33e7d60371f9a264564f34"
echo "  height 4762482, value 1000000 zat, memo INV1:4e6387419b5cf368dd8b48010f43483097573f8ae3ce82cc94c4ca9c14f76e5d"
