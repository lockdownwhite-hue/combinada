import type { ArcadeAssetCategory } from "./assetManifest";

export interface SourceSheetAsset {
  readonly id: string;
  readonly category: ArcadeAssetCategory;
  readonly relativePath: string;
  readonly sourceFilename: string;
  readonly status: "reference_only";
}

export const sourceSheetAssets = {
  logos: [
    referenceAsset(
      "source-logo-wide",
      "logos",
      "source-sheets/combinada_asset_pack_generated/a_high_resolution_pixel_art_8_bit_style_logo_ban_1.png"
    ),
    referenceAsset(
      "source-logo-clear",
      "logos",
      "source-sheets/combinada_asset_pack_generated/a_clean_graphic_logo_on_a_transparent_clear_checke_2_batch_1.png"
    ),
    referenceAsset(
      "source-logo-white",
      "logos",
      "source-sheets/combinada_asset_pack_generated/a_clean_graphic_logo_on_a_transparent_white_checke_3_batch_2.png"
    )
  ],
  branding: [
    referenceAsset(
      "source-brand-board",
      "screens",
      "source-sheets/combinada_asset_pack_generated/a_dark_themed_brand_asset_board_image_like_a_logo_8_batch_8.png"
    )
  ],
  clubBadges: [
    referenceAsset(
      "source-badge-emblems",
      "badges",
      "source-sheets/combinada_asset_pack_generated/a_clean_isolated_vector_pixel_art_style_emblem_on_4_batch_3.png"
    )
  ],
  marketIcons: [
    referenceAsset(
      "source-icon-reference",
      "icons",
      "source-sheets/combinada_asset_pack_generated/a_clean_flat_graphic_asset_sheet_ui_icon_refere_2_batch_2.png"
    ),
    referenceAsset(
      "source-pixel-icons",
      "icons",
      "source-sheets/combinada_asset_pack_generated/a_clean_flat_pixel_art_game_ui_sprite_sheet_ico_3_batch_3.png"
    )
  ],
  cabalaIcons: [
    referenceAsset(
      "source-cabala-emoji",
      "cabalas",
      "source-sheets/combinada_asset_pack_generated/a_clean_flat_pixel_art_ui_asset_sheet_emoji_st_1_batch_1.png"
    )
  ],
  uiKit: [
    referenceAsset(
      "source-ui-kit",
      "ui",
      "source-sheets/combinada_asset_pack_generated/a_dark_ui_style_game_asset_sheet_design_system_p_4_batch_4.png"
    )
  ],
  stampsBanners: [
    referenceAsset(
      "source-banner-poster",
      "banners",
      "source-sheets/combinada_asset_pack_generated/a_wide_cinematic_ui_game_poster_style_image_divid_6_batch_6.png"
    )
  ],
  screenArt: [
    referenceAsset(
      "source-screen-art",
      "screens",
      "source-sheets/combinada_asset_pack_generated/a_clean_graphic_design_scene_on_a_dark_black_backg_5_batch_5.png"
    )
  ],
  textures: [
    referenceAsset(
      "source-textures",
      "textures",
      "source-sheets/combinada_asset_pack_generated/a_flat_graphic_design_ui_texture_sheet_poster_o_7_batch_7.png"
    )
  ]
} as const;

function referenceAsset(
  id: string,
  category: ArcadeAssetCategory,
  relativePath: string
): SourceSheetAsset {
  return {
    id,
    category,
    relativePath,
    sourceFilename: relativePath.split("/").pop() ?? relativePath,
    status: "reference_only"
  };
}
