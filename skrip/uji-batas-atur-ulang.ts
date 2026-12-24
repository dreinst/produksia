process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { ipDariKepala, ipPublik } from "../src/lib/batasMasuk";
import { mintaAturUlangFormulir } from "../src/lib/aksi/otentikasi";
import { formulir, pastikan } from "./bantuan";

const AWALAN = "uji-batas-reset-";
const IP_A = "203.0.113.41";
const IP_B = "203.0.113.42";
const IP_C = "203.0.113.43";

async function bersihkan() {
  const ids = (await db.pengguna.findMany({ where: { namaPengguna: { startsWith: AWALAN } }, select: { id: true } })).map((p) => p.id);
  const minta = await db.permintaanAturUlang.findMany({ where: { penggunaId: { in: ids } }, select: { id: true } });
  await db.notifikasi.deleteMany({ where: { kunci: { in: minta.map((m) => `atur-ulang:${m.id}`) } } });
  await db.permintaanAturUlang.deleteMany({ where: { penggunaId: { in: ids } } });
  await db.pengguna.deleteMany({ where: { id: { in: ids } } });
  await db.percobaanMasuk.deleteMany({ where: { ip: { in: [IP_A, IP_B, IP_C].map((ip) => `atur-ulang:${ip}`) } } });
}

const minta = async (ip: string | null, nama: string) => {
  if (ip === null) delete process.env.UJI_IP;
  else process.env.UJI_IP = ip;
  return JSON.stringify(await mintaAturUlangFormulir({ galat: null }, formulir({ namaPengguna: nama })));
};

async function main() {
  await bersihkan();
  const ada = AWALAN + "ada";
  const lain = AWALAN + "lain";
  for (const namaPengguna of [ada, lain]) await db.pengguna.create({ data: { namaPengguna, nama: "Uji Batas Reset", peran: "KASIR", kataSandiHash: "uji-bukan-hash" } });
  try {
    const biasa = await minta(IP_A, AWALAN + "tidak-ada");
    for (let i = 2; i <= 5; i++) pastikan((await minta(IP_A, AWALAN + `acak-${i}`)) === biasa, `permintaan ke-${i} dari satu IP dilayani`);
    const lewatAda = await minta(IP_A, ada);
    const lewatTidakAda = await minta(IP_A, AWALAN + "tidak-ada");
    pastikan(lewatAda.includes("Terlalu banyak permintaan atur ulang"), "permintaan keenam dari IP yang sama ditolak");
    pastikan(lewatAda === lewatTidakAda, "pesan penolakannya sama untuk akun yang ada dan yang tidak ada");
    pastikan(!lewatAda.includes(ada), "pesan penolakan tidak menyebut nama akun");
    pastikan((await db.permintaanAturUlang.count({ where: { pengguna: { namaPengguna: ada } } })) === 0, "permintaan yang ditolak tidak tercatat");
    pastikan((await minta(IP_B, ada)) === biasa, "IP lain tidak ikut terkena batas, dan jawabannya sama dengan akun yang tidak ada");
    pastikan((await db.permintaanAturUlang.count({ where: { pengguna: { namaPengguna: ada } } })) === 1, "permintaan dari IP lain tercatat");
    pastikan((await db.percobaanMasuk.count({ where: { ip: IP_A } })) === 0, "penghitungnya terpisah dari kunci masuk");

    await db.percobaanMasuk.updateMany({ where: { ip: `atur-ulang:${IP_A}` }, data: { waktu: new Date(Date.now() - 16 * 60_000) } });
    pastikan((await minta(IP_A, lain)) === biasa, "sesudah 15 menit IP itu dilayani lagi");

    const bersamaan = await Promise.all(Array.from({ length: 12 }, () => minta(IP_C, AWALAN + "tidak-ada")));
    pastikan(bersamaan.filter((x) => x === biasa).length === 5, "12 permintaan bersamaan dari satu IP: tepat 5 dilayani");

    for (const ip of [null, "10.0.1.5", "172.18.0.2", "127.0.0.1"]) {
      for (let i = 0; i < 7; i++) if ((await minta(ip, AWALAN + "tidak-ada")) !== biasa) pastikan(false, `alamat ${ip} tidak boleh mengunci semua orang`);
      pastikan(true, `alamat ${ip ?? "kosong"} tidak dihitung sebagai satu orang`);
    }

    pastikan(ipDariKepala("198.51.100.7", null, 1) === "198.51.100.7", "satu proxy: alamat yang ditulis proxy dipakai");
    pastikan(ipDariKepala("1.1.1.1, 198.51.100.7", null, 1) === "198.51.100.7", "alamat palsu yang dikirim klien di depan diabaikan");
    pastikan(ipDariKepala("198.51.100.7, 104.16.0.1", null, 2) === "198.51.100.7", "dua proxy: alamat sebelum proxy kedua dipakai");
    pastikan(ipDariKepala("198.51.100.7", null, 2) === "198.51.100.7", "rantai lebih pendek dari jumlah proxy tetap terbaca");
    pastikan(ipDariKepala(null, "198.51.100.8", 1) === "198.51.100.8", "tanpa X-Forwarded-For memakai X-Real-IP");
    pastikan(ipDariKepala("198.51.100.7", null, Number("salah")) === "198.51.100.7", "JUMLAH_PROXY yang tidak sah dianggap satu");
    pastikan(ipPublik("8.8.8.8") && ipPublik("2001:db8::1") && !ipPublik("::1") && !ipPublik("fd7a::1") && !ipPublik("100.71.1.1") && !ipPublik("::ffff:10.0.0.1") && !ipPublik("tidak-diketahui"), "alamat publik dan bukan publik dibedakan");
  } finally {
    await bersihkan();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
