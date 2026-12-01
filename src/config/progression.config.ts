export interface CareerTierDefinition {
  minLevel: number;
  minReputation: number;
  title: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  targetValue: number;
  metricKey: "tasks" | "served" | "tipsIdr" | "reputation";
}

export const CAREER_LADDER: CareerTierDefinition[] = [
  {
    minLevel: 1,
    minReputation: 0,
    title: "Petugas Kebersihan Magang",
  },
  {
    minLevel: 2,
    minReputation: 72,
    title: "Penjaga Toilet Andalan SPBU",
  },
  {
    minLevel: 3,
    minReputation: 80,
    title: "Koordinator Sanitasi Shift",
  },
  {
    minLevel: 4,
    minReputation: 88,
    title: "Kepala Shift Toilet Terakhir",
  },
];

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: "ach_clean_3",
    title: "Tangan Cekatan",
    description: "Selesaikan 3 aksi kebersihan atau pengisian perlengkapan.",
    targetValue: 3,
    metricKey: "tasks",
  },
  {
    id: "ach_serve_3",
    title: "Pelayan Ramah SPBU",
    description: "Layani 3 pengunjung toilet tanpa komplain.",
    targetValue: 3,
    metricKey: "served",
  },
  {
    id: "ach_tip_2000",
    title: "Dapat Apresiasi",
    description: "Kumpulkan total tip minimal Rp2.000 dari pengunjung puas.",
    targetValue: 2000,
    metricKey: "tipsIdr",
  },
  {
    id: "ach_rep_80",
    title: "Toilet Kinclong Berkelas",
    description: "Capai reputasi minimal 80.",
    targetValue: 80,
    metricKey: "reputation",
  },
];

export const TUTORIAL_STEPS: { title: string; detail: string }[] = [
  {
    title: "1. Bergerak & Mendekati Fasilitas",
    detail:
      "Gunakan joystick virtual di layar atau tombol WASD / Arrow untuk berjalan ke bilik toilet, wastafel, tempat sampah, atau rak sabun & tisu.",
  },
  {
    title: "2. Membersihkan & Menjaga Stok",
    detail:
      "Pilih aksi kebersihan yang tersedia (Pel Lantai, Sikat Kloset, Bersihkan Wastafel, Kosongkan Sampah, atau Isi Sabun & Tisu). Setiap aksi memakai stok inventory dan stamina.",
  },
  {
    title: "3. Melayani Pengunjung & Meraih Tip",
    detail:
      "Pengunjung akan mengantre dan memakai bilik. Bilik bersih serta reputasi tinggi meningkatkan peluang mendapat tip selain tarif dasar masuk.",
  },
  {
    title: "4. Mengelola Kas, Pemasok, Gaji & Progres",
    detail:
      "Beli paket perlengkapan dari Pemasok, bayar gaji shift, perbaiki fasilitas bila perlu, dan simpan progres ke cloud/lokal lewat panel Firebase.",
  },
];
