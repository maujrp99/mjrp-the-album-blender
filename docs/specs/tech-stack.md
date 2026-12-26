---
status: Draft
updated: 2026-11-20
---
# Tech stack — mjrp-the-album-blender

> Com o que o produto é construído, lido do que o código usa (2026-10-28): `package.json` e `package-lock.json` (raiz), `server/package.json` e `server/package-lock.json`, `server/Dockerfile`, `firebase.json`, `cloudbuild.yaml`, `.github/workflows/ci-firebase.yml` e os cabeçalhos de `public/index.html`. A versão é a que o lockfile fixa; onde nada a fixa, a célula traz `—` e o motivo vai em «Para quê». Decisão: nenhuma escolha da stack tem ADR (as quatro ADRs do v0 tratam de padrões de código, não de tecnologia), então toda a coluna é `—`. Desde 2026-11-19 duas linhas citam ADR: o Node do servidor (ADR-0020) e o Tailwind (ADR-0021, proposta); desde 2026-11-20, as do app (ADR-0022), sobre a constituição v2.0.0. Escrito pelo agente, revisável pelo MJRP; corrigido no mesmo dia depois da crítica independente (`reports/audits/2026-10-28-mjrpalbumblender-v0-architecture-audit.md`). O `arch.md` aponta para cá.

## Stack
| Camada | Tecnologia | Versão | Para quê | Decisão |
|---|---|---|---|---|
| Linguagem | JavaScript, ES Modules no navegador e na raiz (`"type": "module"`, `package.json`) | — | o código do site, do núcleo (`shared/`) e do servidor, com JSDoc; o servidor é CommonJS (`require`, `server/index.js`). TypeScript é permitido no produto (constituição v2.0.0, *Tipagem*); passar uma dessas partes a TypeScript é um ADR por passo | — |
| Linguagem | TypeScript, no app (`app/`) | — | o código do app; a pasta `app/` ainda não existe, a versão entra com ela | [[ADR-0022]] |
| Runtime | Node.js | 24 | roda o servidor (`FROM node:24-slim`, `server/Dockerfile`); a CI e a máquina do dono rodam os testes em Node 26 (`.github/workflows/ci.yml`); era 18, fora de suporte, até 2026-11-19 | [[ADR-0020]] |
| Front | JavaScript (ES Modules e JSDoc) debaixo das telas | — | regras, serviços, stores, repositórios, **controladores** e o roteador da casa (`router.js`; a decisão de mantê-lo está no `plan.md` da F83, TASK-29) seguem em JavaScript, sem conhecer o React; a página de entrada (`public/splash/`) é feita à mão, de propósito (F80). Não há mais tela feita à mão: `views/` e `components/` não existem (`noHandMadeScreens.test.js`) | [[ADR-0023]] |
| Front | React e react-dom | 19.3.0 | as telas do site, todas, em `public/js/screens/` e `ui/`, ligadas ao roteador da casa por `public/js/react-bridge/` (a tela é uma «view» do roteador); versão exata e **a mesma do app** (`overrides` da raiz: um React só, `oneReact.test.js`); o React sai num arquivo à parte (`react-vendor`), baixado na abertura desde a moldura em React (onda 3). A ADR está em «Proposed», à espera do aceite do MJRP | [[ADR-0023]] |
| Front | TypeScript (nas telas, nas peças e na moldura) | 6.0.3 | `.ts`/`.tsx` em `public/js/screens`, `ui`, `shell`, `react-bridge` e nos testes deles (o resto do site segue JavaScript: passar os controladores para TypeScript está fora do escopo da F83); estrito, com `allowJs` e sem `checkJs` (o JavaScript antigo é lido pelos tipos do JSDoc e não verificado por dentro); `npm run typecheck` está dentro de `npm run lint`, do CI e da publicação (`tsconfig.json`) | [[ADR-0023]] |
| Front | `@vitejs/plugin-react` | 4.7.0 | o plugin do React no Vite que já constrói o site e no Vitest (`vite.config.js`, `vitest.config.js`). Dependência de desenvolvimento | [[ADR-0023]] |
| Front | Textos por idioma (`public/js/i18n/`) | — | `en` e `pt`, JavaScript puro, um dicionário por idioma e por área, `t()`; o inglês no script principal, o português num arquivo à parte, fechado ao público por `OPEN_LOCALES` até a F81 abri-lo | [[ADR-0023]] |
| Front | Vite | 5.4.21 | servidor de desenvolvimento (porta 5000, proxy de `/api` para a 3000) e build para `dist` (`vite.config.js`) | — |
| Front | Tailwind CSS, compilado junto com o site | 3.4.19 | classes utilitárias da interface. Dependência de desenvolvimento; o Vite o roda pelo PostCSS (`vite.config.js`, `css.postcss`) no servidor de desenvolvimento e no build, a partir de `public/css/tailwind.css` (importado por `public/js/app.js`). O tema e a lista dos arquivos onde há classes (`public/index.html`, `public/js/**/*.js`) ficam no `tailwind.config.js` da raiz; classe montada na hora entra na `safelist` de lá. Até 2026-11-19 vinha por `<script>` do CDN `cdn.tailwindcss.com`, sem versão fixa. A ADR está em «Proposed», à espera do aceite do MJRP | [[ADR-0021]] |
| Front | SortableJS | 1.15.6 | arrastar e soltar (séries, área de montagem da Home, tabela de faixas) | — |
| Front | uFuzzy | 1.0.14 | busca aproximada de álbuns, copiada para `public/js/vendor/uFuzzy.js` (não vem do npm) | — |
| Front | Google Fonts, família Syne | — | tipografia, por `<link>` (`public/index.html:15-17`) | — |
| Back | Express | 4.21.2 | servidor HTTP da API sob `/api` (`server/index.js`) | — |
| Back | cors | 2.8.5 | CORS pela lista `ALLOWED_ORIGIN` em produção | — |
| Back | dotenv | 16.6.1 | lê `server/.env` em desenvolvimento | — |
| Back | Cheerio | 1.1.2 | raspa o HTML do BestEverAlbums (`server/lib/scrapers/besteveralbums.js`) | — |
| Back | AJV | 8.17.1 | valida o álbum contra `server/schema/album.schema.json` | — |
| Back | Axios | 1.13.2 | chamadas HTTP do servidor (Gemini, raspador). A raiz também o declara, para os testes da raiz que carregam módulos do servidor; o cliente não o importa (a importação sem uso de `public/js/api/client.js` saiu na F65): as chamadas dele são `fetch` | — |
| Back | jsonwebtoken | 9.0.3 | assina o token de desenvolvedor do Apple MusicKit (ES256) | — |
| Dados | Firebase SDK (Firestore e Auth) pelo npm | 10.14.1 | persistência do usuário e login anônimo, direto do navegador. O servidor lê um documento público do Firestore por REST, sem o SDK: `published/site`, a chave do Discogs, em cache de 60 s com prazo de 1,5 s (`server/lib/valueSources/cmsSwitches.js`, F93) | [[ADR-0024]] |
| Dados | IndexedDB `mjrp-cache` e `localStorage` | — | cache em duas camadas no navegador (L1 memória, L2 IndexedDB) e preferências | — |
| Integrações externas | Google Gemini, por REST (`generativelanguage.googleapis.com`), modelo padrão `gemini-2.5-flash` | — | enriquecimento de ranking e metadados pela IA (`server/lib/aiClient.js:7, 15`) | — |
| Integrações externas | Apple MusicKit JS | v3 | busca no catálogo, biblioteca e exportação para o Apple Music; carregado de `js-cdn.music.apple.com` (`services/musickit/MusicKitAuth.js:124`) | — |
| Integrações externas | posthog-js, build `module.no-external`, pelo npm | 1.447.0 | medição do uso (F77): carregado só com a medição ligada, num pedaço próprio do build (419,64 kB, 129,20 kB com gzip); só `services/usage/posthogAdapter.js` o importa | — |
| Integrações externas | Spotify Web API, com OAuth PKCE | — | busca, popularidade e exportação; token guardado no navegador | — |
| Integrações externas | API da Wikipedia em inglês (`en.wikipedia.org/w/api.php`) | — | a primeira fonte do gênero de um álbum no inventário (F124): o campo «Genre» do «Infobox album», lido pelo servidor em `server/lib/wikipedia/wikipediaGenres.js`, sem chave, um pedido por vez | — |
| Integrações externas | BestEverAlbums (raspagem) | — | a fonte das notas de faixa; não tem API | — |
| Testes | Vitest com jsdom | 1.6.1 / 23.2.0 | testes unitários da raiz (`test/**/*.test.{js,ts,tsx}`, `vitest.config.js`); as telas em React são testadas com o próprio React (`createRoot` e `act`) por `test/support/renderScreen.tsx`, sem biblioteca de teste | [[ADR-0023]] |
| Testes | @vitest/coverage-v8 | 1.6.1 | cobertura | — |
| Testes | @firebase/rules-unit-testing, com o emulador do Firestore | 3.0.4 | as regras do banco (`firestore.rules`) provadas no emulador, um passo próprio da suíte (`test/security/firestoreRules.emulator.js`); dependência de desenvolvimento | [[ADR-0024]] |
| Testes | @playwright/test | 1.63.0 | o sensor visual do projeto (F84): `test/visual/visual.config.mjs`, rodado pelo kit do kernel `mjrp-scripts/visual_parity/` (`.mjrp-project.yml` § `sensors.visual`, na reconferência pré-merge, pela fila da máquina); fora do Vitest. Os navegadores ficam no cache comum da máquina: instalar sempre pelo nome (`npx playwright install chromium`). Dependência de desenvolvimento | — |
| Testes | espree e postcss | 10.4.0 / 8.5.6 | leem o código e o CSS nos testes de arquitetura (`test/architecture/`); declarados na raiz desde a F65 | — |
| Testes | ESLint | 9.39.2 | lint do repositório inteiro, pela raiz (`eslint.config.mjs`, um bloco por tipo de código desde a F65); portão da publicação e do CI. Um bloco para `.ts`/`.tsx` (`typescript-eslint` 8.73.0, `eslint-plugin-react-hooks` 7.1.1): complexidade 10, regras dos hooks, sem `dangerouslySetInnerHTML`, sem `any` nem `as unknown as` em `screens/`, `ui/` e `shell/` | [[ADR-0023]] |
| Build | Docker, imagem base `node:24-slim` | 24 | empacota o servidor (`server/Dockerfile`) | [[ADR-0020]] |
| Build | `gcloud run deploy --source` (Cloud Build por baixo) | — | constrói a imagem pelo `server/Dockerfile` e implanta o servidor no Cloud Run (`scripts/deploy-server.sh`); o `cloudbuild.yaml` foi removido na F64 | — |
| Build | GitHub Actions (`actions/checkout@v4`, `actions/setup-node@v4`) e `firebase-tools` por `npx` | — | CI e implantação do frontend; `firebase-tools` sem versão fixa (`.github/workflows/ci-firebase.yml`) | — |
| Observabilidade | `server/lib/logger.js`, com `console` de reserva | — | log do servidor; sem coletor de erros nem de métricas no repositório | — |
| App | TypeScript, estrito (`app/tsconfig.json` sobre `expo/tsconfig.base`) | 6.0 | a linguagem de `app/`; o núcleo (`shared/`) continua JavaScript com JSDoc | [[ADR-0022]] |
| App | Expo | SDK 58 (`expo` 58.0.26) | o app para iPhone e Android, em `app/` (espaço de trabalho da raiz); o Metro configura o monorepo sozinho desde o SDK 52 (docs.expo.dev/guides/monorepos); pede Node 22.13+, Xcode 26.4+, iOS 16.4+, Android 7+ (docs.expo.dev/versions/latest) | [[ADR-0022]] |
| App | React Native e React | 0.88.1 / 19.3.0 | a interface nativa; Nova Arquitetura, a única desde o 0.82; um React só no repositório (`overrides` na raiz) | [[ADR-0022]] |
| App | Expo Router (abas em JavaScript, `Tabs`) | 58.0.32 | as rotas em `app/src/app/`, a barra de baixo com os cinco destinos | [[ADR-0022]] |
| App | React Native Firebase (`app`, `auth`, `firestore`) | 27.1.1 | os dados e a conta no app, pelo SDK nativo; **não provado** até o spike S2 rodar num aparelho (`app/src/data/firebaseStore.ts`, `app/src/auth/nativeAuth.ts`) | [[ADR-0022]] |
| App | `@invertase/react-native-apple-authentication`, `@react-native-google-signin/google-signin` | 2.5.1 / 17.0.0 | entrar com a Apple e com o Google (rnfirebase.io/auth/social-auth); **não provados** | [[ADR-0022]] |
| App | expo-crypto | 58.0.8 | a fonte do `newId()` do núcleo no app (`app/src/platform/wiring.ts`) | [[ADR-0022]] |
| App | posthog-react-native | 4.87.1 | a medição do app (F77), desligada sem chave; **não provada** (`app/src/usage/posthogAdapter.ts`) | [[ADR-0022]] |
| Testes do app | Jest com jest-expo, React Native Testing Library | 30.5 / 58.0.15 / 14.1 | testes de unidade e de componente do app (`app/jest.config.js`; docs.expo.dev/develop/unit-testing) | [[ADR-0022]] |
| Testes do app | ESLint com `eslint-config-expo` | 9.39.2 / 58.0.4 | lint do app (`app/eslint.config.js`), à parte do da raiz | [[ADR-0022]] |
| Build do app | `expo export` (Metro e Babel, bytecode Hermes) | — | empacota o JavaScript do app para iOS e Android sem build nativo; o `check` do app o roda e procura segredos nos pacotes (`scripts/app-bundle-scan.mjs`); o build nativo (Xcode, Android Studio ou o serviço do Expo) ainda não roda nesta máquina | [[ADR-0022]] |
| App | Swift e Kotlin, só onde a plataforma exige | — | módulo nativo pequeno, a começar pelo token do usuário do Apple Music | [[ADR-0022]] |
| Testes | Maestro | — | ponta a ponta do app, no simulador do iPhone e no emulador do Android; entra com `app/` | [[ADR-0022]] |

## Decidido não usar
| Tecnologia | Por que não | Decisão |
|---|---|---|
| Vue e Next.js no site | o MJRP escolheu o React em 2026-11-21 (análise `reports/audits/2026-11-21-mjrpalbumblender-v0-frontend-framework-analysis.md`); o Next volta à mesa só se o produto público ganhar muitas páginas abertas e indexáveis. Nenhuma biblioteca de estado, de rotas, de formulário, de estilos nem de componentes prontos com o React (`oneStyleSystem.test.js`) | [[ADR-0023]] |

## Restrições
- O site em JavaScript com ES Modules e JSDoc, Vite, variáveis CSS e Tailwind compilado com o site; as telas do site, todas, em React com TypeScript ([[ADR-0023]], em «Proposed»: a emenda da constituição v2.0.0, *Tipagem*, *Proibições* e artigo II, é do MJRP); TypeScript obrigatório no app — constituição v2.0.0, *Tipagem* e artigo II.
- A lógica de negócio nova entra como Service e a rota ou o componente só orquestra — [[ADR-0016]].
- A Store guarda apenas estado; a lógica, o Firestore e a persistência ficam no Service — [[ADR-0017]].
- Backend em Node.js, contêiner sem estado no Cloud Run, lógica compartilhada com o frontend pelo diretório `/shared` e validação (AJV) de todo dado externo — constituição v2.0.0, artigo II.
- Frontend em SPA com roteamento pela History API, hospedado no Firebase Hosting; o celular pela camada da F76 — constituição v2.0.0, artigo II e artigo I, item 4.
- Segredos por variável de ambiente ou Secret Manager, nunca no código — constituição v2.0.0, artigo V, item 7; `PRINCIPLES.md` §I.14.
- A stack só muda por ADR, e a coluna Decisão a cita — harness, nota CM-0071.
