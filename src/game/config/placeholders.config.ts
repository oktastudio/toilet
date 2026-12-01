import { PlaceholderAssetManifestEntry } from "@/types/game.types";

export const PLACEHOLDER_ASSET_MANIFEST: PlaceholderAssetManifestEntry[] = [
  {
    key: "player_attendant_sheet",
    category: "spritesheet",
    placeholderPath: "/assets/spritesheets/player-placeholder.png",
    finalAssetPath: "/assets/spritesheets/player-attendant.png",
    frameWidth: 32,
    frameHeight: 32,
    description: "Placeholder spritesheet karakter penjaga toilet SPBU (4 arah gerak).",
  },
  {
    key: "npc_visitor_sheet",
    category: "spritesheet",
    placeholderPath: "/assets/spritesheets/visitor-placeholder.png",
    finalAssetPath: "/assets/spritesheets/npc-visitor.png",
    frameWidth: 32,
    frameHeight: 32,
    description: "Placeholder spritesheet pengunjung dan NPC SPBU.",
  },
  {
    key: "spbu_ground_tiles",
    category: "tilemap",
    placeholderPath: "/assets/tilemaps/spbu-placeholder.png",
    finalAssetPath: "/assets/tilemaps/spbu-ground.png",
    width: 64,
    height: 64,
    description: "Placeholder tile aspal jalan raya, parkir, kanopi SPBU, dan ubin toilet.",
  },
  {
    key: "toilet_fixtures_sprite",
    category: "sprite",
    placeholderPath: "/assets/sprites/fixtures-placeholder.png",
    finalAssetPath: "/assets/sprites/toilet-fixtures.png",
    width: 64,
    height: 64,
    description: "Placeholder objek kloset, wastafel, meja kasir, rak gudang, dan warung.",
  },
  {
    key: "sfx_cash_register",
    category: "audio",
    placeholderPath: "/assets/audio/cash-placeholder.wav",
    finalAssetPath: "/assets/audio/cash-register.wav",
    description: "Placeholder efek suara transaksi pembayaran dan uang kembalian.",
  },
  {
    key: "sfx_mop_clean",
    category: "audio",
    placeholderPath: "/assets/audio/clean-placeholder.wav",
    finalAssetPath: "/assets/audio/mop-clean.wav",
    description: "Placeholder efek suara pembersihan lantai, kloset, dan wastafel.",
  },
];
