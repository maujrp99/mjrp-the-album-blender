# Changelog

All notable changes to the "The Album Blender" (MJRP) project will be documented in this file.

> **Note**: This changelog starts fresh from **January 2026**.
> Historical changes (2025) are archived in docs/archive/CHANGELOG_ARCHIVED_20260108.md and [docs/ROADMAP.md](../ROADMAP.md).

---

## [6.0] - in progress

Deliveries between 3.20.0 and 2026-12-18 are not listed here: they are in `docs/log.md` and `docs/specs/features/`.

### Added (2026-12-19 to 2026-12-21)
- **Inventory by genre**: family and subgenre from the owner's map, a «Genres» section in the admin panel, one «Sync genres» button (F111, F119, F120, F124, F125, F126, F130).
- **Series from the inventory**, and search of an album by its name (F110, F115).
- **Split by disc**: an album of two or more discs becomes one album per disc (F122).
- **By Ranking in blocks**: tracks per block (1 to 10), spread artists, and the block in the playlist name (F117, F118, F129).
- **Inventory download** as Excel or CSV (F127).
- **Blend a series from its row**, straight to the recipe (F132).
- **Progress of the Apple Music export** (F137).

### Changed
- **Mauctus filter bar and icons** on Album Series, Playlists and Inventory; series fold and are listed in alphabetical order in the filter (F113, F114).
- **Inventory screens**: a wall of covers on the phone, a side panel on the computer (F128, F133).
- **Album Series rows** with stacked covers that open into a sliding shelf (F134).
- **Drag to reorder** in «Your series», and resizable areas in «Edit series» (F121, F131).
- **Saved playlists** say the album and the year of each track (F135).
- **Apple Music folders**: «New folder» first, then the recent ones (F116).

### Fixed
- **Search and export use the region of the account**: tracks of another store are swapped for the same recording or reported as unavailable (F136).

---

## [Unreleased]

### Added
- **Manual v3.0**: Published the Reference Guide ("Deep Dive") to `docs/`.
- **New Protocols**: Implemented `onboarding_protocol_v2` and `documentation_audit_v2`.
- **Docs**: Created `docs/manual/00_Deployment_and_Setup.md` as the unified deployment guide.
- **Testing**: Added `blending-wizard.test.js` for golden path verification.

### Changed
- **Documentation Overhaul**: Restructured `docs/` folder.
    - Established **Snapshot Strategy**: `docs/manual/MasterManualSnapshot_*.md` is now the static content source.
    - Created **Reference Guide**: `docs/MJRP_Album_Blender_Ref_Guide.md` as the primary index.
    - Archived legacy technical specs to `docs/archive/2025_technical/`.
    - Consolidated `PROJECT_SUMMARY.md` into the Root `README.md`.
- **Code Structure**:
    - Moved root test scripts to `test/scripts/`.
    - Archived `deprecated_curation.js` and removed legacy `api.js`.
- **Test Suite**:
    - Revamped `helpers.js` to support V3 Home View workflow (Batch/Process/Initialize).
    - Removed deprecated `waitForTimeout` in favor of implementation-agnostic `sleep`.
    - Updated `topn.test.js` to match Sprint 17.5 Generic Algorithm architecture.

### Fixed
- **Link Rot**: Updated all internal links in `proj-documentation-task.md` and architecture maps.
- **Redundancy**: Removed duplicate READMEs and Project Summary files.

---

## [3.20.0] - 2026-01-12
### Added
- **User Ranking System**: Drag-and-drop modal for custom track ranking within albums.
- **"My Own Ranking" Recipe**: New blending recipe that prioritizes user-defined track orders.
- **Persistence Layer**: Firestore and IndexedDB storage for user rankings with full hydration on load.
- **UGR Prefix**: Integrated "UGR" (User-Generated Rank) prefix in playlist titles.

### Changed
- **TracksTable**: Repositioned average statistics to a cleaner header row.
- **System Architecture**: Codified Ground Rules for modularity and componentization in `01_System_Architecture.md`.

### Fixed
- **Hydration Race Condition**: Ensured rankings are fully loaded before rendering the Blending Menu (Issue #148).
- **PlaylistsView TypeError**: Fixed method call mismatch (`setBatchName` vs `updateBatchName`) in the batch naming input (Issue #149).

---

## [3.16.0] - 2026-01-08
### Added
- **SafeDOM**: Full migration to `SafeDOM` utility for XSS prevention.
- **Batch Naming**: Implemented new naming convention for generated playlists.

### Fixed
- **Export Data Loss**: Resolved issue where exporting large playlists dropped tracks.
