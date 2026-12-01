# UAT sweep 2026-12-01 — checks on production, read-only

Production: https://mjrp-playlist-generator.web.app, `main` e3cdd9e (entry-page bundle `assets/splash-BqPLJ-sH.js`).
Built-in browser of Claude Code, no sign-in, nothing written. Only the entry page (`/home`) was opened: it reads the
browser's Firebase storage and never signs in (`public/splash/gate.js`). The app screens (`/start`, `/albums`, …) were
not opened, because the app signs every visitor in anonymously against the production Firebase (`AuthService.js`).
The «signed-in» state of the entry page was simulated by adding the class the page itself sets (`html.in`,
`public/splash/menu.js` `applyAccount`), then removed.

## 320 × 568 (UAT-262, UAT-263, UAT-271, UAT-241)

- Header, no account: logo 16–115, PT 128–172, EN 172–216, «Entrar» 223–304; `scrollWidth` 320 (UAT-262).
- Header, with `html.in` (simulated): logo 16–84, PT 97–141, EN 141–185, «Criar» 192–304; `scrollWidth` 320;
  «Entrar» and «Abrir o app» hidden (UAT-262, UAT-241).
- Bottom bar labels at their size (12 px): text boxes Criar 16.8–47.2, Álbuns 74.5–117.4, Blend 141.9–178.1,
  Playlists 198.5–249.5, Inventário 256.8–319.2; gaps 27.3 / 24.5 / 20.4 / 7.3 px (UAT-263).
- Same labels set to 18 px in the page (a simulation of larger text, not the system setting): boxes Playlists
  189–259 and Inventário 253–323, overlapping 6 px; both clipped with an ellipsis (UAT-263).
- First screen: the stage (crate) starts at y 346, the bottom bar at y 493; the records of the crate are
  recognizable above the bar (`prod-home-320x568-first-screen.jpg`) (UAT-271).

## 1280 × 800 (UAT-240, UAT-312)

- One continuous bar under the top is the menu: Criar, Álbuns, Blend, Playlists, Inventário; the pause is an icon
  in the corner of the stage; the label «NA CAIXA DO THE ALBUM BLENDER» with the equalizer bars sits over the crate
  (`prod-home-1280x800-pt.jpg`).

## HTTP, read-only GETs (UAT-241, UAT-324, UAT-303, UAT-261)

- `GET /` → 200, `<html lang="pt-BR" data-page="entry">`: the main address shows the entry page (UAT-241).
- `GET /start` → the app's place is `<div id="app" class="min-h-screen" aria-busy="true"></div>`, with no
  «Loading...» text (the only occurrence is inside an HTML comment) (UAT-324).
- `GET /country.json` → see `uat-303-country-production.txt`.
- `GET /api/musickit-status` with three `Origin` headers → see `uat-261-cors-production.txt`.
- `GET /home` → the HTML carries the Portuguese text (`<h1 id="h1" …>Mergulhe nos álbuns que você ama.<`) and the
  only script is the module at the end; the English of a remembered choice comes after the module runs (UAT-275).
