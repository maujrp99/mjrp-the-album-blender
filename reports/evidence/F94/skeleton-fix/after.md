# UAT-327 · after · 98/98 checks

In ms from the touch, the real clock of the page (requestAnimationFrame + the Animation objects).

| navegador · largura | a tela de agora sai (ms) | esqueleto na página (ms) | esqueleto entra (ms) | a tela troca o esqueleto (ms) | tela rápida termina (ms) |
|---|---|---|---|---|---|
| chromium-1280 | 4–104 | 158 | 158–387 | 2423 | 354 |
| chromium-390 | 6–105 | 156 | 156–389 | 2409 | 322 |
| webkit-1280 | 9–118 | 154 | 154–385 | 2424 | 349 |
| webkit-390 | 7–123 | 156 | 156–390 | 2425 | 324 |
| chromium-1280-novt | 6–121 | 155 | 155–387 | 2418 | 356 |
| chromium-390-novt | 6–105 | 155 | 155–372 | 2408 | 355 |

```
PASS  after · chromium-1280 · fast · no skeleton, ever
PASS  after · chromium-1280 · fast · the screen is there at the end  O Menu de Mistura
PASS  after · chromium-1280 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":34,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":138,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  after · chromium-1280 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":34,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":354,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  after · chromium-1280 · fast · the passage ends ~300 ms after the touch (250–420 ms)  354
PASS  after · chromium-1280 · fast · the whole passage was asked for (not «only come in»)
PASS  after · chromium-1280 · slow · the screen of now leaves on the touch: its copy fades from the first frame  {"first":4,"name":"","pseudo":"","target":"screen-held","duration":90,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":104,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}}
PASS  after · chromium-1280 · slow · it leaves in 90 ms, accelerating, and is gone by ~90 ms (≤ 150 ms)  {"d":90,"e":"cubic-bezier(0.4, 0, 1, 1)","fin":104}
PASS  after · chromium-1280 · slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)  158
PASS  after · chromium-1280 · slow · it starts to come in at once (first seen moving ≤ 200 ms), for 210 ms, decelerating, from 98 %  {"first":158,"name":"","pseudo":"","target":"screen-skeleton screen-skeleton--collection","duration":210,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":387,"from":{"opacity":"0","transform":"scale(0.98)","easing":"linear"},"to":{"opacity":"1","transform":"none","easing":"linear"}}
PASS  after · chromium-1280 · slow · it is whole ~360 ms after the touch (≤ 420 ms)  387
PASS  after · chromium-1280 · slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)
PASS  after · chromium-1280 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  after · chromium-1280 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2423,"fin":2587}
PASS  after · chromium-1280 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  after · chromium-1280 · no error of the page
PASS  after · chromium-1280 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  after · chromium-1280 · slow, in ms from the touch: the screen of now whole until 4; skeleton in the page at 158; first frame seen (opacity > 0, outside a view transition) at 187; whole at 387
PASS  after · chromium-390 · fast · no skeleton, ever
PASS  after · chromium-390 · fast · the screen is there at the end  O Menu de Mistura
PASS  after · chromium-390 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":23,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":122,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  after · chromium-390 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":23,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":322,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  after · chromium-390 · fast · the passage ends ~300 ms after the touch (250–420 ms)  322
PASS  after · chromium-390 · fast · the whole passage was asked for (not «only come in»)
PASS  after · chromium-390 · slow · the screen of now leaves on the touch: its copy fades from the first frame  {"first":6,"name":"","pseudo":"","target":"screen-held","duration":90,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":105,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}}
PASS  after · chromium-390 · slow · it leaves in 90 ms, accelerating, and is gone by ~90 ms (≤ 150 ms)  {"d":90,"e":"cubic-bezier(0.4, 0, 1, 1)","fin":105}
PASS  after · chromium-390 · slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)  156
PASS  after · chromium-390 · slow · it starts to come in at once (first seen moving ≤ 200 ms), for 210 ms, decelerating, from 98 %  {"first":156,"name":"","pseudo":"","target":"screen-skeleton screen-skeleton--collection","duration":210,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":389,"from":{"opacity":"0","transform":"scale(0.98)","easing":"linear"},"to":{"opacity":"1","transform":"none","easing":"linear"}}
PASS  after · chromium-390 · slow · it is whole ~360 ms after the touch (≤ 420 ms)  389
PASS  after · chromium-390 · slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)
PASS  after · chromium-390 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  after · chromium-390 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2409,"fin":2573}
PASS  after · chromium-390 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  after · chromium-390 · no error of the page
PASS  after · chromium-390 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
INFO  after · chromium-390 · slow, in ms from the touch: the screen of now whole until 6; skeleton in the page at 156; first frame seen (opacity > 0, outside a view transition) at 189; whole at 389
PASS  after · webkit-1280 · fast · no skeleton, ever
PASS  after · webkit-1280 · fast · the screen is there at the end  O Menu de Mistura
PASS  after · webkit-1280 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":48,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":148,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  after · webkit-1280 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":48,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":349,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  after · webkit-1280 · fast · the passage ends ~300 ms after the touch (250–420 ms)  349
PASS  after · webkit-1280 · fast · the whole passage was asked for (not «only come in»)
PASS  after · webkit-1280 · slow · the screen of now leaves on the touch: its copy fades from the first frame  {"first":9,"name":"","pseudo":"","target":"screen-held","duration":90,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":118,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}}
PASS  after · webkit-1280 · slow · it leaves in 90 ms, accelerating, and is gone by ~90 ms (≤ 150 ms)  {"d":90,"e":"cubic-bezier(0.4, 0, 1, 1)","fin":118}
PASS  after · webkit-1280 · slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)  154
PASS  after · webkit-1280 · slow · it starts to come in at once (first seen moving ≤ 200 ms), for 210 ms, decelerating, from 98 %  {"first":154,"name":"","pseudo":"","target":"screen-skeleton screen-skeleton--collection","duration":210,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":385,"from":{"opacity":"0","transform":"scale(0.98)","easing":"linear"},"to":{"opacity":"1","transform":"none","easing":"linear"}}
PASS  after · webkit-1280 · slow · it is whole ~360 ms after the touch (≤ 420 ms)  385
PASS  after · webkit-1280 · slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)
PASS  after · webkit-1280 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  after · webkit-1280 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2424,"fin":2587}
PASS  after · webkit-1280 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  after · webkit-1280 · no error of the page
PASS  after · webkit-1280 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  after · webkit-1280 · slow, in ms from the touch: the screen of now whole until —; skeleton in the page at 154; first frame seen (opacity > 0, outside a view transition) at 154; whole at 385
PASS  after · webkit-390 · fast · no skeleton, ever
PASS  after · webkit-390 · fast · the screen is there at the end  O Menu de Mistura
PASS  after · webkit-390 · fast · as before: the screen of now out in 90 ms, cubic-bezier(0.4, 0, 1, 1)  {"first":24,"name":"screen-out","pseudo":"::view-transition-old(app-screen)","target":"moving screen-passage","duration":90,"delay":0,"easing":"linear","finished":124,"from":{"opacity":"1","easing":"cubic-bezier(0.4, 0, 1, 1)"},"to":{"opacity":"0","easing":"cubic-bezier(0.4, 0, 1, 1)"}}
PASS  after · webkit-390 · fast · as before: the new one in 210 ms after 90 ms, from 98 %  {"first":24,"name":"screen-in","pseudo":"::view-transition-new(app-screen)","target":"moving screen-passage","duration":210,"delay":90,"easing":"linear","finished":324,"from":{"opacity":"0","transform":"scale(0.98)","easing":"cubic-bezier(0, 0, 0.2, 1)"},"to":{"opacity":"1","transform":"none","easing":"cubic-bezier(0, 0, 0.2, 1)"}}
PASS  after · webkit-390 · fast · the passage ends ~300 ms after the touch (250–420 ms)  324
PASS  after · webkit-390 · fast · the whole passage was asked for (not «only come in»)
PASS  after · webkit-390 · slow · the screen of now leaves on the touch: its copy fades from the first frame  {"first":7,"name":"","pseudo":"","target":"screen-held","duration":90,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":123,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}}
PASS  after · webkit-390 · slow · it leaves in 90 ms, accelerating, and is gone by ~90 ms (≤ 150 ms)  {"d":90,"e":"cubic-bezier(0.4, 0, 1, 1)","fin":123}
PASS  after · webkit-390 · slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)  156
PASS  after · webkit-390 · slow · it starts to come in at once (first seen moving ≤ 200 ms), for 210 ms, decelerating, from 98 %  {"first":156,"name":"","pseudo":"","target":"screen-skeleton screen-skeleton--collection","duration":210,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":390,"from":{"opacity":"0","transform":"scale(0.98)","easing":"linear"},"to":{"opacity":"1","transform":"none","easing":"linear"}}
PASS  after · webkit-390 · slow · it is whole ~360 ms after the touch (≤ 420 ms)  390
PASS  after · webkit-390 · slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)
PASS  after · webkit-390 · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  after · webkit-390 · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2425,"fin":2591}
PASS  after · webkit-390 · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  after · webkit-390 · no error of the page
PASS  after · webkit-390 · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  after · webkit-390 · slow, in ms from the touch: the screen of now whole until —; skeleton in the page at 156; first frame seen (opacity > 0, outside a view transition) at 189; whole at 390
PASS  after · chromium-1280-novt · fast · no skeleton, ever
PASS  after · chromium-1280-novt · fast · the screen is there at the end  O Menu de Mistura
PASS  after · chromium-1280-novt · fast · the way A as before: #app out in 100 ms, in in 200 ms, only fading  [{"first":7,"name":"","pseudo":"","target":"#app","duration":100,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":122,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}},{"first":125,"name":"","pseudo":"","target":"#app","duration":200,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":356,"from":{"opacity":"0","easing":"linear"},"to":{"opacity":"1","
PASS  after · chromium-1280-novt · fast · the fade ends ~300 ms after the touch (≤ 420 ms)  356
PASS  after · chromium-1280-novt · slow · the screen of now leaves on the touch: its copy fades from the first frame  {"first":6,"name":"","pseudo":"","target":"screen-held","duration":100,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":121,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}}
PASS  after · chromium-1280-novt · slow · it leaves in 100 ms, accelerating, and is gone by ~100 ms (≤ 150 ms)  {"d":100,"e":"cubic-bezier(0.4, 0, 1, 1)","fin":121}
PASS  after · chromium-1280-novt · slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)  155
PASS  after · chromium-1280-novt · slow · it starts to come in at once (first seen moving ≤ 200 ms), for 200 ms, decelerating, only fading  {"first":155,"name":"","pseudo":"","target":"screen-skeleton screen-skeleton--collection","duration":200,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":387,"from":{"opacity":"0","easing":"linear"},"to":{"opacity":"1","easing":"linear"}}
PASS  after · chromium-1280-novt · slow · it is whole ~350 ms after the touch (≤ 420 ms)  387
PASS  after · chromium-1280-novt · slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)
PASS  after · chromium-1280-novt · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  after · chromium-1280-novt · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2418,"fin":2587}
PASS  after · chromium-1280-novt · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  after · chromium-1280-novt · no error of the page
PASS  after · chromium-1280-novt · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
INFO  after · chromium-1280-novt · slow, in ms from the touch: the screen of now whole until 6; skeleton in the page at 155; first frame seen (opacity > 0, outside a view transition) at 187; whole at 371
PASS  after · chromium-390-novt · fast · no skeleton, ever
PASS  after · chromium-390-novt · fast · the screen is there at the end  O Menu de Mistura
PASS  after · chromium-390-novt · fast · the way A as before: #app out in 100 ms, in in 200 ms, only fading  [{"first":5,"name":"","pseudo":"","target":"#app","duration":100,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":122,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}},{"first":125,"name":"","pseudo":"","target":"#app","duration":200,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":355,"from":{"opacity":"0","easing":"linear"},"to":{"opacity":"1","
PASS  after · chromium-390-novt · fast · the fade ends ~300 ms after the touch (≤ 420 ms)  355
PASS  after · chromium-390-novt · slow · the screen of now leaves on the touch: its copy fades from the first frame  {"first":6,"name":"","pseudo":"","target":"screen-held","duration":100,"delay":0,"easing":"cubic-bezier(0.4, 0, 1, 1)","finished":105,"from":{"opacity":"1","easing":"linear"},"to":{"opacity":"0","easing":"linear"}}
PASS  after · chromium-390-novt · slow · it leaves in 100 ms, accelerating, and is gone by ~100 ms (≤ 150 ms)  {"d":100,"e":"cubic-bezier(0.4, 0, 1, 1)","fin":105}
PASS  after · chromium-390-novt · slow · the skeleton is in the page ~150 ms after the touch (140–200 ms)  155
PASS  after · chromium-390-novt · slow · it starts to come in at once (first seen moving ≤ 200 ms), for 200 ms, decelerating, only fading  {"first":155,"name":"","pseudo":"","target":"screen-skeleton screen-skeleton--collection","duration":200,"delay":0,"easing":"cubic-bezier(0, 0, 0.2, 1)","finished":372,"from":{"opacity":"0","easing":"linear"},"to":{"opacity":"1","easing":"linear"}}
PASS  after · chromium-390-novt · slow · it is whole ~350 ms after the touch (≤ 420 ms)  372
PASS  after · chromium-390-novt · slow · no view transition is spent on the skeleton (nothing fades out again at 150 ms)
PASS  after · chromium-390-novt · slow · the skeleton shows the real title and «Carregando…»  {"h1":"Minha coleção","wait":"Carregando…"}
PASS  after · chromium-390-novt · slow · the screen takes the skeleton's place fading in 150 ms, the skeleton shown ≥ 300 ms  {"first":2408,"fin":2572}
PASS  after · chromium-390-novt · slow · the screen arrives, the skeleton gone  Minha coleção
PASS  after · chromium-390-novt · no error of the page
PASS  after · chromium-390-novt · only 127.0.0.1 was reached (the others aborted, none of them needed)  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
INFO  after · chromium-390-novt · slow, in ms from the touch: the screen of now whole until 6; skeleton in the page at 155; first frame seen (opacity > 0, outside a view transition) at 189; whole at 372
```
