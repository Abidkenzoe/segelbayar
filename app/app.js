"use strict";
// SegelBayar — invoice canonicalisation must match scripts/verify.sh and the spike.
// invoice_hash = sha256(canonical JSON) hex; memo = "INV1:" + invoice_hash

function canonicalInvoice(inv) {
  const ordered = {
    amount_zat: inv.amount_zat,
    currency: inv.currency,
    issued_at: inv.issued_at,
    item: inv.item,
    nonce: inv.nonce,
    seller: inv.seller,
  };
  return JSON.stringify(ordered);
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function buildInvoice({ item, amountTaz, seller }) {
  const inv = {
    amount_zat: Math.round(amountTaz * 1e8),
    currency: "TAZ",
    issued_at: new Date().toISOString(),
    item,
    nonce: "inv-" + Math.random().toString(36).slice(2, 10),
    seller,
  };
  const hash = await sha256Hex(canonicalInvoice(inv));
  return { ...inv, hash, memo: "INV1:" + hash };
}

function encodePayLink(inv) {
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify(inv))));
  return location.origin + location.pathname + "#pay=" + payload;
}

function decodePayLink() {
  const m = location.hash.match(/#pay=([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    return JSON.parse(decodeURIComponent(escape(atob(m[1]))));
  } catch {
    return null;
  }
}

const DEMO_ROWS = [
  {
    id: "INV-001 (spike)",
    item: "Spike invoice INV-001 - desain logo",
    amount_zat: 1000000,
    status: "LUNAS · terverifikasi viewing key",
    proof: "txid e7d31f0d…4f34 · height 4762482 · memo INV1:4e638741…f76e5d",
  },
];

function renderDashboard() {
  const tbody = document.querySelector("#inv-table tbody");
  tbody.innerHTML = "";
  for (const r of DEMO_ROWS) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${r.id}</td><td>${r.item}</td><td>${(r.amount_zat / 1e8).toFixed(8)} TAZ</td>` +
      `<td class="ok">${r.status}</td><td><code>${r.proof}</code></td>`;
    tbody.appendChild(tr);
  }
}

document.getElementById("invoice-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const item = document.getElementById("f-item").value.trim();
  const amountTaz = parseFloat(document.getElementById("f-amount").value);
  const rate = parseFloat(document.getElementById("f-rate").value);
  const seller = document.getElementById("f-seller").value.trim();
  const inv = await buildInvoice({ item, amountTaz, seller });
  document.getElementById("o-hash").textContent = inv.hash;
  document.getElementById("o-memo").textContent = inv.memo;
  document.getElementById("o-amount").textContent =
    `${amountTaz} TAZ` + (rate > 0 ? ` ≈ Rp${Math.round(amountTaz * rate).toLocaleString("id-ID")}` : "");
  document.getElementById("o-link").value = encodePayLink(inv);
  document.getElementById("invoice-out").hidden = false;
});

document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const el = document.getElementById(btn.dataset.copy);
    navigator.clipboard.writeText(el.value || el.textContent);
    btn.textContent = "Tersalin ✓";
    setTimeout(() => (btn.textContent = "Salin"), 1500);
  });
});

const payInv = decodePayLink();
if (payInv) {
  document.getElementById("bayar").hidden = false;
  document.getElementById("p-item").textContent = payInv.item;
  document.getElementById("p-amount").textContent = (payInv.amount_zat / 1e8).toFixed(8) + " TAZ";
  document.getElementById("p-seller").textContent = payInv.seller;
  document.getElementById("p-memo").textContent = payInv.memo;
  document.getElementById("pay-cli").textContent =
    `zingolib-cli --chain testnet --server https://testnet.zec.rocks:443 \\\n` +
    `  quicksend ${payInv.seller} ${payInv.amount_zat} "${payInv.memo}"`;
  document.getElementById("bayar").scrollIntoView();
}

document.getElementById("pay-noir").addEventListener("click", async () => {
  const status = document.getElementById("pay-status");
  if (!payInv) return;
  const noir = window.noirwallet;
  if (!noir || typeof noir.sendTransaction !== "function") {
    status.textContent =
      "NoirWallet tidak terdeteksi. Install ekstensi NoirWallet (testnet), atau bayar manual di bawah.";
    return;
  }
  try {
    status.textContent = "Membuka NoirWallet…";
    const res = await noir.sendTransaction({
      to: payInv.seller,
      amount: payInv.amount_zat / 1e8,
      memo: payInv.memo,
      fundingSource: "shielded",
    });
    status.textContent = "Terkirim: " + JSON.stringify(res);
  } catch (err) {
    status.textContent = "Gagal: " + (err && err.message ? err.message : err);
  }
});

document.getElementById("export-csv").addEventListener("click", () => {
  const rows = [["invoice", "item", "amount_zat", "status", "proof"],
    ...DEMO_ROWS.map((r) => [r.id, r.item, r.amount_zat, r.status, r.proof])];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "segelbayar-pembukuan.csv";
  a.click();
});

renderDashboard();
