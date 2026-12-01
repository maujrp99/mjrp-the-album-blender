/* F95 prototype layer, inside the frame. window.__OPT = { name: 'week'|'sel'|'crate', place: 'ref'|'seal'|'band', lang: 'pt'|'en' }.
   In the real build this markup would be written by the build (it reads without script); here a script adds it to the real page. */
(function () {
  var O = window.__OPT || { name: 'sel', place: 'ref', lang: 'pt' }, D = document, H = D.documentElement
  var S = window.__CUR_STRINGS
  var lang = function () { return (H.lang || 'pt').slice(0, 2) === 'en' ? 'en' : 'pt' }
  var el = function (tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }

  // no button of the prototype leaves the page: in-page links scroll, every other link only says so
  var toast = null, timer = 0
  D.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a')
    if (!a) return
    ev.preventDefault()
    var href = a.getAttribute('href') || ''
    if (href.length > 1 && href.charAt(0) === '#') {
      var t = D.getElementById(href.slice(1))
      if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' })
      return
    }
    if (!toast) { toast = el('div', 'proto-toast'); toast.setAttribute('role', 'status'); D.body.appendChild(toast) }
    toast.textContent = S[lang()].toast
    toast.hidden = false
    clearTimeout(timer); timer = setTimeout(function () { toast.hidden = true }, 2200)
  }, true)

  var want = D.querySelector('[data-lang="' + O.lang + '"]')
  if (want && lang() !== O.lang) want.click()
  if (O.place === 'ref') return

  var albums = [].slice.call(D.querySelectorAll('#box img.sl')).map(function (im) {
    return { k: im.dataset.k, t: im.dataset.t, a: im.dataset.a, y: im.dataset.y, src: im.getAttribute('src') }
  })
  var paint = []

  // the seal, where the real page puts a tag over the crate
  var seal = el(O.place === 'band' ? 'a' : 'span', 'credit-tag cur-seal')
  if (O.place === 'band') seal.setAttribute('href', '#curadoria')
  var eq = el('span', 'cur-eq'); eq.setAttribute('aria-hidden', 'true'); eq.innerHTML = '<i></i><i></i><i></i><i></i>'
  var sName = el('span', 'cur-name'), sDate = el('span', 'cur-date'), sGo = el('span', 'cur-go')
  seal.append(eq, sName, sDate)
  var sGoWord = el('span', 'cur-go-word'), sArrow = el('span', '', ' ↓'); sArrow.setAttribute('aria-hidden', 'true'); sGo.append(sGoWord, sArrow)
  if (O.place === 'band') seal.append(sGo)
  D.getElementById('scene').appendChild(seal)
  paint.push(function (s) {
    sName.textContent = s.name[O.name]
    sDate.textContent = s.sealDate[O.name] || ''
    sDate.hidden = !s.sealDate[O.name]
    sGoWord.textContent = s.seeAll
  })

  if (O.place === 'band') {
    var band = el('section', 'cur-band'); band.id = 'curadoria'; band.setAttribute('aria-labelledby', 'cur-title')
    var wrap = el('div', 'wrap'), head = el('div', 'cur-head'), left = el('div')
    var kick = el('p', 'kicker'), title = el('h2', 't'), lead = el('p', 'cur-lead'), list = el('ol', 'cur-list')
    title.id = 'cur-title'
    left.append(kick, title); head.append(left, lead); wrap.append(head, list); band.appendChild(wrap)
    list.setAttribute('tabindex', '0')
    var cards = albums.map(function (al) {
      var li = el('li', 'cur-card'), im = el('img'), note = el('span', 'cur-note'), gap = el('span', 'cur-gap')
      im.src = al.src; im.alt = ''; im.width = 360; im.height = 360; im.loading = 'lazy'; im.decoding = 'async'
      var am = el('a', 'am'); am.setAttribute('href', '#')
      var mk = el('span', 'mk', '♫'); mk.setAttribute('aria-hidden', 'true')
      var amText = el('span')
      am.append(mk, amText)
      li.append(im, el('b', '', al.t), el('span', 'cur-meta', al.a + ' · ' + al.y), note, gap, am)
      list.appendChild(li)
      return { al: al, note: note, am: am, amText: amText }
    })
    D.querySelector('main').after(band)
    paint.push(function (s) {
      kick.textContent = s.kicker[O.name]
      title.textContent = s.name[O.name]
      lead.textContent = s.lead
      list.setAttribute('aria-label', s.name[O.name])
      cards.forEach(function (c) {
        var n = s.notes[c.al.k]
        c.note.textContent = n || ''; c.note.hidden = !n
        c.amText.textContent = s.listen
        c.am.setAttribute('aria-label', s.listen + ': ' + c.al.t + ', ' + c.al.a)
      })
    })
  }
  var render = function () { var s = S[lang()]; paint.forEach(function (p) { p(s) }) }
  render()
  new MutationObserver(render).observe(H, { attributes: true, attributeFilter: ['lang'] })
})()
