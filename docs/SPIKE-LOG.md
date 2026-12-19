# Spike log — Shielded Labs × NoirWallet

## 2026-12-19 evening WIB

- Fauzec claim buyer: 1 TAZ confirmed, txid `1c4cb434fe0d2b18a24e752a7d5f8964a06b5e033ef00c7e7108a16f268ed34e`, confirmed_height 4754609 (faucet-reported). Explorer: mined, Orchard actions 2, Ironwood actions 1.
- NU8 live: testnet height 4,726,000 (11 Dec), mainnet 3,685,000 (17 Dec), branch id 0x42e13092. zingolib v8 (NU7) cannot sync; rebuilt zingolib v9.0.0-rc.0 (`zingolib-cli`, nakednet-test-mode) — binary `zingolib/target/release/zingolib-cli`.
- Sandbox egress is CONNECT-proxy only; tonic does not speak CONNECT. Local forwarder `spike/scripts/lwd_tunnel.py`: zingo h2c → 127.0.0.1:9067 → CONNECT+TLS (ALPN h2, verified) → testnet.zec.rocks:443. Works for info/sync. Zaino testnet twin 404s the CompactTxStreamer path; zebra.openlightnodes.org times out.
- lightwalletd info: v0.7.0, chain test, branch 42e13092, latest height 4,762,453 at ~19:55 WIB — ~7,800 blocks past faucet height in ~25 min wall time, so testnet block production is bursting far above the 25s target or timestamps/heights lag. Birthday must sit close to tip or sync range explodes.
- Buyer wallet restored from seed (piped, never printed) into `wallets/buyer2`, birthday 4754000, same address. First sync: ENHANCE_YOUR_CALM / timeout errors, height saved at tip but balance 0, no transactions — note not detected, rescan running.
- Seller recreated `wallets/seller2`, birthday 4762000, address `utest1mjr4uqnvw9384ezpnqpk69jjzw3smwxfuxaa6ah8ywdw8smegfrdn84nwyy90d7pazgm9uqt5gfglx0vr0gfltwc36d3t7ewt5yw7l9j`.
- P3 contract compiled; deploy still blocked on tBNB (user manual Telegram/Discord bot claim).

## Invoice hash spec (spike)
invoice = canonical JSON {seller, amount_zat, currency:"TAZ", item, nonce, issued_at}
invoice_hash = sha256(canonical JSON utf8) hex; memo = "INV1:" + invoice_hash
- FORK: two testnet chains. Fauzec + zexplorer on Zebra 7.1 chain tip ~4,754,677; testnet.zec.rocks (Zebra 8.0) + Valar faucet on NU8 chain tip ~4,762,467. Fauzec 1 TAZ is on the old chain, invisible to NU8 wallet. Hosh dashboard confirms both.
- Valar faucet (NU8 chain, height matches zec.rocks): claimed 0.125 TAZ to buyer, txid `19eaa73ec21564d14ee589bdfd41aeda80308c37ea1adc44f841ed83dd1b9022`, broadcastOk 3/3. Sync buyer2 running.
- Buyer balance detected: 12,500,000 zat Ironwood confirmed, height 4762480. Sync sessions hit timeouts/throttling but state persists progressively; CPU time negligible, network-bound.
- P1 PASS: quicksend buyer2 -> seller2 1,000,000 zat, memo INV1:4e6387419b5cf368dd8b48010f43483097573f8ae3ce82cc94c4ca9c14f76e5d, txid e7d31f0d54f2387a1c57588e6b80c07d4d6fe1a27a33e7d60371f9a264564f34, confirmed height 4762482, fee 2000 zat.
- P2 PASS: seller-view watch-only (UFVK, no spend key) sync detected 1,000,000 zat Ironwood confirmed, memo exact match via `messages`/`transactions`. Viewing-key-only verification pipeline proven end-to-end on NU8 testnet.
- P3: contract compiled, deploy pending tBNB (user manual bot claim).
- P3 PASS 2026-12-19 20:28 WIB: user claimed 0.1 tBNB via Telegram bot. AttestedReceipt deployed BSC testnet chain 97 contract 0x92e3aa957f8d667ac114d2ed930df8b1556df415 deploy tx 0xcd22dfacd068c37e14fa781d41b7e528035a9eb7def25839f98da66b8a7bdb09; spike receipt recorded tx 0xe544c468b0041c02762801e5ecb83ecdbf7badad15d98f024667af365b4a197d block 149393238; invoiceRecorded=true verified via eth_call.
- App SegelBayar built: app/ static (invoice+hash+memo+pay link, NoirWallet wrapper + manual fallback, seller dashboard demo row = spike proof, CSV export), scripts/verify.sh, README trust model. Hash parity with spike invoice verified in node.
