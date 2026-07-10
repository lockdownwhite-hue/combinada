# Asset Integration

The current generated asset pack lives in:

`public/assets/combinada/source-sheets/combinada_asset_pack_generated/`

These files are reference sheets and boards, not a final sliced sprite atlas. For this pass, only assets that were safe to use without guessing crop bounds were processed.

## Source Sheets

- `a_high_resolution_pixel_art_8_bit_style_logo_ban_1.png`: wide Combinada logo.
- `a_clean_graphic_logo_on_a_transparent_clear_checke_2_batch_1.png`: alternate logo reference.
- `a_clean_graphic_logo_on_a_transparent_white_checke_3_batch_2.png`: alternate logo reference.
- `a_clean_isolated_vector_pixel_art_style_emblem_on_4_batch_3.png`: badge reference sheet.
- `a_clean_flat_graphic_asset_sheet_ui_icon_refere_2_batch_2.png`: icon reference sheet.
- `a_clean_flat_pixel_art_game_ui_sprite_sheet_ico_3_batch_3.png`: market/UI icon reference sheet.
- `a_clean_flat_pixel_art_ui_asset_sheet_emoji_st_1_batch_1.png`: cábala icon reference sheet.
- `a_dark_ui_style_game_asset_sheet_design_system_p_4_batch_4.png`: machine UI kit reference.
- `a_dark_themed_brand_asset_board_image_like_a_logo_8_batch_8.png`: branding board reference.
- `a_clean_graphic_design_scene_on_a_dark_black_backg_5_batch_5.png`: screen art reference.
- `a_wide_cinematic_ui_game_poster_style_image_divid_6_batch_6.png`: banner/stamp reference.
- `a_flat_graphic_design_ui_texture_sheet_poster_o_7_batch_7.png`: texture/surface reference.

## Processed Assets

- `public/assets/combinada/processed/logos/combinada-wide.png`

This logo is a manual crop from the dark branding board, loaded through `src/arcade/assets/assetManifest.ts`, and appears on Start, Game Over, and Run Won screens.

## Runtime Asset Status

After the visual strategy reset, Phaser does not load the generated badge,
market, cábala, stamp, or machine SVG placeholders. They are useful only as
historical references unless a future pass explicitly verifies that an
individual file is clean enough for runtime.

Current live visual assets:

- `public/assets/combinada/processed/logos/combinada-wide.png`
- Procedural Phaser shapes for badges, market glyphs, boleto paper, stamps,
  cábala sockets, warning bulbs, machine panels, CRT frames, phone, lever, and
  coins.

Future art should follow `docs/ART_REQUESTS.md`: individual transparent PNG/SVG
files, not giant sheets.

## Crop Decisions

Automatic slicing was deliberately avoided for the packed source sheets. The sheets mix presentation art, references, shadows, and partial UI elements, so blind crop grids would create noisy sprites.

The only safe processed crop is the wide logo from `a_dark_themed_brand_asset_board_image_like_a_logo_8_batch_8.png`:

- crop: `900x230+36+126`
- output: `processed/logos/combinada-wide.png`

## Manual Cleanup TODO

1. Generate or request individual transparent badge PNGs instead of cropping the badge sheet.
2. Generate or request individual market icon PNGs for Local, Visitante, Empate, Goles, Under, Tarjetas, 80+, VAR, Mufa, Seguro, Boss, Cierre, Saldo, Boleto, Printer, CRT, and Final.
3. Generate or request individual cábala icons and map each one by ID in `assetManifest.ts`.
4. Generate or request individual stamp/banner art for PEGÓ, CAYÓ, VIVA, PENDIENTE, VOID, CÁBALA ACTIVADA, Fecha Jefe, Cierre Final, and La Casa Ofrece.
5. Replace Phaser primitive UI kit pieces only when the final individual pieces improve readability.

## Pipeline

Run:

```bash
npm run assets:prepare
```

The script creates the processed folders, copies safe processed assets, and
prints the current source sheet inventory.

Do not add guessed automatic grid slicing. Prefer new individual assets described
in `docs/ART_REQUESTS.md`.
