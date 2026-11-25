# UAT-327 · before · 62/62 checks

In ms from the touch, the real clock of the page (requestAnimationFrame + the Animation objects).

| navegador · largura | a tela de agora sai (ms) | esqueleto na página (ms) | esqueleto entra (ms) | a tela troca o esqueleto (ms) | tela rápida termina (ms) |
|---|---|---|---|---|---|
| chromium-1280 | 193–287 | 193 | 283–487 | 2419 | 338 |
| chromium-390 | 189–288 | 189 | 279–505 | 2409 | 321 |
| webkit-1280 | 218–318 | 218 | 308–518 | 2423 | 349 |
| webkit-390 | 190–291 | 190 | 280–491 | 2424 | 323 |
| chromium-1280-novt | 155–288 | 289 | 289–522 | 2420 | 340 |
| chromium-390-novt | 154–271 | 272 | 272–488 | 2409 | 339 |

```
PASS  before · chromium-1280 · fast · no skeleton, ever
PASS  before · chromium-1280 · fast · the screen is there at the end  O Menu de Mistura
PASS  before · chromium-1280 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":35,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":138,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  before · chromium-1280 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":35,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":338,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  before · chromium-1280 · fast · the passage ends ~300 ms after the touch (250–420 ms)  338
PASS  before · chromium-1280 · fast · the whole passage was asked for (not «only come in»)
PASS  before · chromium-1280 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  before · chromium-1280 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2419,"fin":2587}
PASS  before · chromium-1280 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  before · chromium-1280 · no error of the page
PASS  before · chromium-1280 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  before · chromium-1280 · slow, in ms from the touch: the screen of now whole until 137; skeleton in the page at 193; first frame seen (opacity > 0, outside a view transition) at 504; whole at 504
PASS  before · chromium-390 · fast · no skeleton, ever
PASS  before · chromium-390 · fast · the screen is there at the end  O Menu de Mistura
PASS  before · chromium-390 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":22,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":122,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  before · chromium-390 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":22,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":321,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  before · chromium-390 · fast · the passage ends ~300 ms after the touch (250–420 ms)  321
PASS  before · chromium-390 · fast · the whole passage was asked for (not «only come in»)
PASS  before · chromium-390 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  before · chromium-390 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2409,"fin":2572}
PASS  before · chromium-390 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  before · chromium-390 · no error of the page
PASS  before · chromium-390 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
INFO  before · chromium-390 · slow, in ms from the touch: the screen of now whole until 139; skeleton in the page at 189; first frame seen (opacity > 0, outside a view transition) at 522; whole at 522
PASS  before · webkit-1280 · fast · no skeleton, ever
PASS  before · webkit-1280 · fast · the screen is there at the end  O Menu de Mistura
PASS  before · webkit-1280 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":48,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":149,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  before · webkit-1280 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":48,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":349,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  before · webkit-1280 · fast · the passage ends ~300 ms after the touch (250–420 ms)  349
PASS  before · webkit-1280 · fast · the whole passage was asked for (not «only come in»)
PASS  before · webkit-1280 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  before · webkit-1280 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2423,"fin":2586}
PASS  before · webkit-1280 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  before · webkit-1280 · no error of the page
PASS  before · webkit-1280 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  before · webkit-1280 · slow, in ms from the touch: the screen of now whole until 151; skeleton in the page at 218; first frame seen (opacity > 0, outside a view transition) at 551; whole at 551
PASS  before · webkit-390 · fast · no skeleton, ever
PASS  before · webkit-390 · fast · the screen is there at the end  O Menu de Mistura
PASS  before · webkit-390 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":23,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":123,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  before · webkit-390 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":23,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":323,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  before · webkit-390 · fast · the passage ends ~300 ms after the touch (250–420 ms)  323
PASS  before · webkit-390 · fast · the whole passage was asked for (not «only come in»)
PASS  before · webkit-390 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  before · webkit-390 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2424,"fin":2593}
PASS  before · webkit-390 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  before · webkit-390 · no error of the page
PASS  before · webkit-390 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  before · webkit-390 · slow, in ms from the touch: the screen of now whole until 125; skeleton in the page at 190; first frame seen (opacity > 0, outside a view transition) at 525; whole at 525
PASS  before · chromium-1280-novt · fast · no skeleton, ever
PASS  before · chromium-1280-novt · fast · the screen is there at the end  O Menu de Mistura
PASS  before · chromium-1280-novt · fast · the way A as before: #app out in 100 ms, in in 200 ms, only fading  [{"first":8,"name":"","pseudo":"","target":"#app","duration":100,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":106,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}},{"first":109,"name":"","pseudo":"","target":"#app","duration":200,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":340,"from":{"opacity":"0","easing":"linear"},"to":{"opacity":"1","
PASS  before · chromium-1280-novt · fast · the fade ends ~300 ms after the touch (≤ 420 ms)  340
PASS  before · chromium-1280-novt · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  before · chromium-1280-novt · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2420,"fin":2588}
PASS  before · chromium-1280-novt · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  before · chromium-1280-novt · no error of the page
PASS  before · chromium-1280-novt · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  before · chromium-1280-novt · slow, in ms from the touch: the screen of now whole until 272; skeleton in the page at 289; first frame seen (opacity > 0, outside a view transition) at 289; whole at 289
PASS  before · chromium-390-novt · fast · no skeleton, ever
PASS  before · chromium-390-novt · fast · the screen is there at the end  O Menu de Mistura
PASS  before · chromium-390-novt · fast · the way A as before: #app out in 100 ms, in in 200 ms, only fading  [{"first":6,"name":"","pseudo":"","target":"#app","duration":100,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":106,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}},{"first":109,"name":"","pseudo":"","target":"#app","duration":200,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":339,"from":{"opacity":"0","easing":"linear"},"to":{"opacity":"1","
PASS  before · chromium-390-novt · fast · the fade ends ~300 ms after the touch (≤ 420 ms)  339
PASS  before · chromium-390-novt · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  before · chromium-390-novt · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2409,"fin":2571}
PASS  before · chromium-390-novt · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  before · chromium-390-novt · no error of the page
PASS  before · chromium-390-novt · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
INFO  before · chromium-390-novt · slow, in ms from the touch: the screen of now whole until 255; skeleton in the page at 272; first frame seen (opacity > 0, outside a view transition) at 272; whole at 272
```
