# SegelBayar — Invoice privat, bukti terbuka

Private invoice settlement for Indonesian digital sellers and freelancers.
Buyer pays in **shielded ZEC** with an invoice-hash memo; the seller verifies
payment with a **viewing key only** (non-custodial, no spend key); an
**attested receipt on BNB Chain testnet** gives accounting proof without
exposing amounts or counterparties.

Built for the BNB Privacy Hackathon, Shielded Labs × NoirWallet track.

## How it works

1. Seller creates an invoice in the web app. `invoice_hash = sha256(canonical JSON)`,
   payment memo = `INV1:<invoice_hash>`. The pay link carries the invoice in the URL hash.
2. Buyer pays from a shielded pool via NoirWallet (`sendTransaction`, shielded funding)
   or any shielded wallet / `zingolib-cli quicksend` with the exact memo.
3. Seller (or an attester service) scans with the seller UFVK in a watch-only wallet.
   Paid status comes **only** from a chain scan matching memo + amount. There is no
   manual "mark paid" anywhere in the system.
4. The attester records the receipt on BSC testnet via `AttestedReceipt.sol`:
   invoice hash + Zcash txid + seller + timestamp. Nothing else.

## Proven on NU8 testnet (2026-12-19)

- Faucet: 0.125 TAZ from Valar (NU8 chain) to the buyer wallet.
- Payment: 1,000,000 zat shielded, memo `INV1:4e638741…f76e5d`,
  txid `e7d31f0d54f2387a1c57588e6b80c07d4d6fe1a27a33e7d60371f9a264564f34`,
  confirmed height 4762482, fee 2,000 zat.
- Verification: seller watch-only wallet (UFVK, no spend key) detected the note,
  amount and memo matching exactly.
- Reproduce: `scripts/verify.sh` (needs zingolib-cli v9, NU8).

## Trust model — honestly

- Shielded payment hides amount, sender, receiver, memo from the public.
- Shield/unshield entry and exit are public. A UFVK sees the account's full
  history, so the demo account is dedicated and disposable.
- The BNB receipt is **attested, not trustless**: trustless ZEC→EVM verification
  is not feasible in this scope. The attester is whoever scanned the viewing key.
- Why ZEC not USDT: USDT on BSC is fully transparent — amounts, counterparties and
  a seller's cash-flow pattern are public. Shielded ZEC hides that; the memo hash
  gives selective, auditable proof.
- Demo is testnet (TAZ has no value). The same flow runs on mainnet ZEC + BSC.

## Testnet fork warning

Zcash NU8 activated on testnet at height 4,726,000 (11 Dec 2026) and mainnet
3,685,000 (17 Dec 2026), branch id `0x42e13092`. Public testnet is currently
split: Fauzec/zexplorer sit on the pre-NU8 chain, while `testnet.zec.rocks`
lightwalletd and the Valar faucet are on the NU8 chain. Use Valar + zec.rocks,
zingolib v9, and a wallet birthday close to the tip (public lightwalletd
throttles long sync ranges).

## Layout

- `app/` — static web app (invoice, pay page with NoirWallet wrapper, seller
  dashboard, CSV export). No build step; host anywhere static.
- `contracts/AttestedReceipt.sol` — BSC testnet attested receipt registry.
- `scripts/verify.sh` — viewing-key-only verification for judges.
- `docs/SPIKE-LOG.md` — dated spike evidence log.
