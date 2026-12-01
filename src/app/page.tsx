import Link from "next/link";
import { ECONOMY_CONFIG, formatRupiah } from "@/config/economy.config";
import { PLACEHOLDER_ASSET_MANIFEST } from "@/game/config/placeholders.config";

export default function HomePage() {
  return (
    <main className="safe-area-pad mx-auto flex min-h-dvh max-w-4xl flex-col justify-between gap-6 py-6">
      <header className="space-y-2 border-b border-slate-800 pb-4">
        <p className="text-xs font-semibold tracking-widest text-sky-400 uppercase">
          Tahap 07 · Ekonomi & Inventory
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          TOILET TYCOON: SHIFT TERAKHIR
        </h1>
        <p className="text-sm text-slate-300">
          Simulasi penjaga toilet SPBU Indonesia berbasis Next.js App Router,
          TypeScript, dan Phaser 3 untuk perangkat mobile maupun desktop.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Tarif Dasar Toilet</p>
          <p className="mt-1 text-xl font-bold text-emerald-400">
            {formatRupiah(ECONOMY_CONFIG.toiletTariffIdr)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Dapat dikonfigurasi di economy.config.ts
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Saldo Awal & Tabungan</p>
          <p className="mt-1 text-xl font-bold text-sky-400">
            {formatRupiah(ECONOMY_CONFIG.startingCashIdr)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Tabungan: {formatRupiah(ECONOMY_CONFIG.startingSavingsIdr)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Aset Placeholder Terdaftar</p>
          <p className="mt-1 text-xl font-bold text-amber-400">
            {PLACEHOLDER_ASSET_MANIFEST.length} Slot Aset
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Siap diganti aset final tanpa ubah kode
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h2 className="text-sm font-semibold text-white">
          Status Pengembangan Tahap 07
        </h2>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
          <li>Pemisahan kas toilet dan uang pribadi, pemasukan tarif toilet, serta tip pengunjung</li>
          <li>Inventory perlengkapan kebersihan (sabun, tisu, karbol, kantong sampah) yang terpakai saat aksi dan bisa dibeli dari pemasok</li>
          <li>Pembayaran gaji shift, setor dana ke uang pribadi, serta biaya perbaikan fasilitas & perlengkapan</li>
          <li>Peta SPBU, karakter & joystick, interaksi objek, gameplay toilet, NPC pengunjung, serta waktu & kejadian tetap aktif</li>
        </ul>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <Link
          href="/game"
          className="inline-flex items-center justify-center rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Masuk ke Game (/game)
        </Link>
        <span className="text-xs text-slate-400">
          Tahap 07 · Siap Diverifikasi
        </span>
      </footer>
    </main>
  );
}
