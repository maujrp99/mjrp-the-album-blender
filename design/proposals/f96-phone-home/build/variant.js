/* F96 prototype layer, inside the frame. window.__OPT = { v: 'hoje'|'sua'|'esp', acct: 'out'|'in', lang: 'pt'|'en', title: '1'|'2'|'3', mark: 'a'|'b'|'c' }.
   In the real build this markup would be written by the build (it reads without script); here a script rearranges the real page. */
(function () {
  var O = window.__OPT, S = window.__F96_STRINGS, D = document, H = D.documentElement
  var lang = function () { return (H.lang || 'pt').slice(0, 2) === 'en' ? 'en' : 'pt' }
  var el = function (tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
  var STEPS = ['start', 'albums', 'blend', 'playlists', 'inventory']
  var paint = []
  var repaint = function () { var s = S[lang()]; paint.forEach(function (f) { f(s) }) }

  H.classList.add('v-' + O.v)
  if (O.v !== 'hoje') H.classList.add('solo')
  if (O.v === 'esp') H.classList.add('mk-' + O.mark)

  // SAFETY: no button of the prototype leaves the page; in-page links scroll, every other link only says so
  var toast = null, timer = 0, goStep = null
  D.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a')
    if (!a) return
    ev.preventDefault()
    var href = a.getAttribute('href') || ''
    if (href.length > 1 && href.charAt(0) === '#') {
      var id = href.slice(1), t = D.getElementById(id)
      if (goStep && STEPS.indexOf(id) >= 0) { goStep(STEPS.indexOf(id)); return }
      if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      return
    }
    if (!toast) { toast = el('div', 'proto-toast'); toast.setAttribute('role', 'status'); D.body.appendChild(toast) }
    toast.textContent = S[lang()].toast
    toast.hidden = false
    clearTimeout(timer); timer = setTimeout(function () { toast.hidden = true }, 2200)
  }, true)

  // the account: the page asks the browser (no account here); the switch decides
  var account = function () {
    var signedIn = O.acct === 'in'
    H.classList.toggle('in', signedIn)
    STEPS.forEach(function (id) { D.querySelectorAll('.stop[data-for="' + id + '"]').forEach(function (a) { a.setAttribute('href', signedIn ? '/' + id : '#' + id) }) })
  }
  account(); setTimeout(account, 700); setTimeout(account, 1600)

  // the crate's caption: the album and the year, without the artist (the fix being built)
  var who = D.getElementById('who')
  var caption = function () {
    var n = who && who.lastChild
    if (n && n.nodeType === 3 && n.nodeValue.indexOf(' · ') >= 0) n.nodeValue = n.nodeValue.split(' · ').pop()
  }
  if (who) { caption(); new MutationObserver(caption).observe(who, { childList: true, characterData: true, subtree: true }) }

  var albums = [].slice.call(D.querySelectorAll('#box img.sl')).map(function (im) {
    return { t: im.dataset.t, a: im.dataset.a, src: im.getAttribute('src') }
  })
  var main = D.getElementById('main')
  var sections = STEPS.map(function (id) { return D.getElementById(id) })
  sections.forEach(function (s) { s.classList.add('step') })

  // one swipe: the browser's own scroll; arrows to tap; arrow keys; it never moves by itself
  function swipe(scroller, items, label, counted) {
    scroller.classList.add('sw'); scroller.tabIndex = 0; scroller.setAttribute('role', 'region')
    var ctl = el('div', 'sw-ctl'), prev = el('button', '', '‹'), next = el('button', '', '›'), count = el('span', 'sw-count')
    prev.type = next.type = 'button'
    ctl.append(prev, count, next)
    var pos = function (i) { return items[i].offsetLeft - items[0].offsetLeft }
    var max = function () { return scroller.scrollWidth - scroller.clientWidth }
    var index = function () { var x = scroller.scrollLeft, b = 0, d = 1e9; items.forEach(function (it, i) { var dd = Math.abs(pos(i) - x); if (dd < d) { d = dd; b = i } }); return b }
    var to = function (i) { i = Math.max(0, Math.min(items.length - 1, i)); scroller.scrollTo({ left: Math.min(pos(i), max()), behavior: reduce ? 'auto' : 'smooth' }) }
    var step = function (dir) {
      var x = scroller.scrollLeft, i
      if (dir > 0) { for (i = 0; i < items.length; i++) if (pos(i) > x + 4) return to(i); return to(items.length - 1) }
      for (i = items.length - 1; i >= 0; i--) if (pos(i) < x - 4) return to(i)
      to(0)
    }
    var update = function () {
      prev.disabled = scroller.scrollLeft <= 2; next.disabled = scroller.scrollLeft >= max() - 2
      if (counted) count.textContent = (index() + 1) + ' ' + S[lang()].of + ' ' + items.length
    }
    prev.addEventListener('click', function () { step(-1) }); next.addEventListener('click', function () { step(1) })
    scroller.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) }
    })
    // the page's motion wakes with its scroll: a sideways move counts as one
    scroller.addEventListener('scroll', function () { update(); window.dispatchEvent(new Event('scroll')) }, { passive: true })
    paint.push(function (s) { scroller.setAttribute('aria-label', s[label]); prev.setAttribute('aria-label', s.prev); next.setAttribute('aria-label', s.next); update() })
    return { ctl: ctl, to: to, index: index }
  }

  // the shelf «Na caixa do The Album Blender»: every album of the crate, its name and the page's own Apple Music button
  function shelf() {
    var sec = el('section', 'shelf-sec'), title = el('h2', 'shelf-t'), list = el('ol', 'shelf')
    sec.id = 'crate-shelf'; title.id = 't-shelf'; sec.setAttribute('aria-labelledby', 't-shelf')
    var button = D.getElementById('am')
    var cards = albums.map(function (al) {
      var li = el('li', 'al'), im = el('img'), b = el('b', '', al.t), a = button.cloneNode(true)
      im.src = al.src; im.alt = ''; im.width = 150; im.height = 150; im.loading = 'lazy'
      a.removeAttribute('id'); a.setAttribute('href', '#'); a.removeAttribute('target')
      a.setAttribute('aria-label', (a.textContent || '').trim() + ': ' + al.t + ', ' + al.a)
      li.append(im, b, a); list.appendChild(li)
      return li
    })
    var sw = swipe(list, cards, 'shelfAria', false)
    sec.append(title, list, sw.ctl)
    paint.push(function (s) { title.textContent = s.shelf })
    return sec
  }

  if (O.v === 'sua') {
    // swipe 1: the five steps as a carousel, each with its label, title, text and its illustrative element
    var block = el('div', 'steps-block'), track = el('div')
    block.id = 'steps'
    main.insertBefore(block, sections[0])
    sections.forEach(function (s) { track.appendChild(s) })
    var sw = swipe(track, sections, 'stepsAria', true)
    block.append(track, sw.ctl)
    main.insertBefore(shelf(), D.getElementById('end'))
    goStep = function (i) { block.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); sw.to(i) }
    // the bottom bar follows the carousel (the page's own painter reads vertical places only)
    var stops = [].slice.call(D.querySelectorAll('#ms .stop'))
    var bar = function () {
      var vh = window.innerHeight, r = block.getBoundingClientRect()
      var past = r.bottom < vh * 0.45, cur = r.top < vh * 0.55 && !past ? sw.index() : -1
      stops.forEach(function (s, k) {
        s.classList.toggle('cur', k === cur); s.classList.toggle('on', past || (cur >= 0 && k <= cur))
        if (k === cur) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current')
      })
      var bars = D.querySelectorAll('#eqbar i'), lit = past ? bars.length : Math.round(((cur + 1) / 5) * bars.length)
      bars.forEach(function (b, k) { b.classList.toggle('on', k < lit); b.classList.toggle('cur', k < lit && k >= lit - 4) })
    }
    window.addEventListener('scroll', bar, { passive: true }); window.addEventListener('resize', bar)
    setTimeout(bar, 0); setTimeout(bar, 800)
  }

  if (O.v === 'esp') {
    var head = el('div', 'edu-head'), eduT = el('h2', 'edu-t')
    eduT.id = 'edu'; head.appendChild(eduT)
    main.insertBefore(head, sections[0])
    sections.forEach(function (s) { var h = s.querySelector('h2.t'); if (h) h.setAttribute('aria-level', '3') })
    main.insertBefore(shelf(), D.getElementById('end'))
    paint.push(function (s) {
      eduT.textContent = s.edu[O.title]
      if (O.mark === 'b') return
      sections.forEach(function (sec) {
        var k = sec.querySelector('.kicker'), t = k.textContent
        k.textContent = ''
        var m = t.match(/^(.*?)(\d)(.*)$/)
        if (!m) { k.textContent = t; return }
        k.append(m[1], el('span', 'n', m[2]), m[3])
      })
    })
  }

  // the language: the page's own switch; this layer's texts follow it
  new MutationObserver(repaint).observe(H, { attributes: true, attributeFilter: ['lang'] })
  var want = D.querySelector('[data-lang="' + O.lang + '"]')
  if (want && lang() !== O.lang) want.click()
  repaint()
})()
