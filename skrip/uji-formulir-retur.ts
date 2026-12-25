import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PemilihBarisRetur from "../src/komponen/penjualan/PemilihBarisRetur";
import { pastikan } from "./bantuan";

const retur = renderToStaticMarkup(createElement(PemilihBarisRetur, { daftarBaris: [{ id: "a", barangId: "b", labelBarang: "Tenda", jumlah: 4, sisa: 3 }] }));
pastikan(/<table class="[^"]*tabel-kartu/.test(retur) && retur.includes('aria-label="Kuantitas retur Tenda"') && retur.includes('max="3"'), "formulir retur tampil sebagai kartu di HP dan kolom isiannya bernama");
console.log("=== DONE, all formulir-retur checks passed ===");
