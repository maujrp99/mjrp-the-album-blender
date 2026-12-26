# MJRP "The Album Blender" 🌪️

**Release**: v6.0, in progress (package 3.19.0; see `ROADMAP.md`)
**Last documented delivery**: F137, on `main` since 2026-12-21

> **The Album Blender** is a strategic curation platform designed to restore the depth of music appreciation. It operates as an intelligence layer above streaming services, blending raw data (Albums, Critical Acclaim, Popularity) into coherent, balanced, and personalized listening experiences.

---

## 🚀 Quick Start

### 1. Development
```bash
# Terminal 1: Backend API (Default: 3000)
cd server && npm ci && node index.js

# Terminal 2: Frontend (http://127.0.0.1:5010)
npm install && npm run dev
```
*   **Frontend**: http://127.0.0.1:5010 (the one local address; `localhost` is sent there. See `PORT_INFO.txt`)
*   **Backend**: http://localhost:3000

### 2. Testing
```bash
npm test              # Unit, architecture and security tests (Vitest); `npx vitest run` runs them once
```

---

## 📚 Documentation Index

**Start Here**:
*   [**Product Vision**](VISION.md) - **The "Why"**.
*   [**Roadmap**](ROADMAP.md) - Outcomes and releases.
*   [**What the app does today**](docs/specs/behavior.md), the [**screens**](docs/specs/info-arch.md), the [**architecture**](docs/specs/arch.md) and the [**data model**](docs/specs/data-model.md) - in Portuguese.

**Manuals & Guides**:
*   [**System Architecture**](docs/manual/01_System_Architecture.md) - **The Master Map** (Start Technical Dive Here).
*   [**Deployment Guide**](docs/manual/00_Deployment_and_Setup.md) - CI/CD, Env Vars, and Cloud Run.
*   [**Onboarding**](docs/onboarding/README.md) - Role-based guides (Dev, DevOps, QA).

**Reference**:
*   **UI Style Guide** - Design Tokens.
*   [**Changelog**](docs/CHANGELOG.md) - Historic Versioning.
*   [**Archives**](docs/archive/) - Deprecated Specs & Notes.

---

## 🌟 Core Features

### 1. Track Ranking & Strategy
*   **Hybrid Ranking**: Toggle between "Balanced", "Spotify Popularity", or "BEA Rating".
*   **Scraper-First**: Prioritizes BestEverAlbums.com data, falls back to AI.
*   **Borda Count**: Normalizes scores from multiple sources into a single metric.

### 2. Balanced Playlist Generation
*   **The "Blend"**: Automatically selects Top 2 tracks (P1/P2) + "Deep Cuts" to ensure a balanced listening session.
*   **Duration Targeting**: Fits playlists into exact time windows (e.g., "Max 2 Hours").

### 3. Data Persistence
*   **Firestore Sync**: Cloud storage for Album Collections and Series.
*   **Evidence Caching**: Reduces expensive scraper calls.

### 4. Collection by Genre
*   **Inventory by genre, family and subgenre**: read from Wikipedia, Discogs and Apple Music, sorted by a map the owner edits in the admin panel.
*   **Spreadsheet download**: the whole inventory as Excel or CSV.

---

## 🔗 Key Links
*   **Live Demo**: https://mjrp-playlist-generator.web.app
*   **Repository**: [github.com/maujrp99/MJRP_AlbumsBalancedPlaylists_v0](https://github.com/maujrp99/MJRP_AlbumsBalancedPlaylists_v0)
