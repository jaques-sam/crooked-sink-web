// Crooked Sink front end: no build step. Content comes from the TrailBase record APIs.
const $ = (s, r = document) => r.querySelector(s)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const url = (u) => (/^(https?:\/\/|\/)/i.test(u || '') ? esc(u) : '')
const API = '/api/records/v1'
const list = (c, q = '') => fetch(`${API}/${c}?limit=200${q}`).then((r) => r.json()).then((d) => d.records || [])
const file = (c, row, col) => (row[col] ? `${API}/${c}/${row.id}/file/${col}` : '')
const when = (d) => new Date(d)
const fmt = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => when(d).toLocaleDateString('en-GB', o)
const csv = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const ICONS = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.5 2 4 5 4.2"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/>',
  spotify: '<circle cx="12" cy="12" r="9.5"/><path d="M7 9.5c3.5-1 7-.7 10 1M7.5 12.5c3-.8 6-.5 8.5 1M8 15.3c2.5-.6 5-.4 7 .8"/>',
}
const social = (s) => Object.keys(ICONS).filter((k) => url(s[k + '_url']))
  .map((k) => `<a href="${url(s[k + '_url'])}" aria-label="${k}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg></a>`).join('')

const PAGES = [['index.html', 'Home'], ['about.html', 'About'], ['music.html', 'Music'], ['shows.html', 'Shows'], ['contact.html', 'Contact']]

function layout(s) {
  const here = location.pathname.split('/').pop() || 'index.html'
  const nav = PAGES.filter(([p]) => p !== 'shows.html' || s.shows_enabled)
    .map(([p, n]) => `<a href="/${p}"${p === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')
  document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a><header class="site"><div class="wrap"><a class="logo" href="/">Crooked Sink</a><nav aria-label="Main">${nav}</nav></div></header>`)
  document.body.insertAdjacentHTML('beforeend', `<footer><div class="wrap"><div class="social">${social(s)}</div><p>&copy; ${new Date().getFullYear()} Crooked Sink &middot; crookedsink.be &middot; <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p></div></footer>`)
}

const pages = {
  async index(s) {
    $('#tagline').textContent = s.tagline
    $('#intro').textContent = s.intro
    const slides = await list('slides', '&order=position')
    $('#slider').innerHTML = slides.map((x, i) => `<img src="${file('slides', x, 'image') || `/img/slide-${(i % 3) + 1}.svg`}" alt="${esc(x.alt)}" width="1200" height="600"${i ? ' loading="lazy"' : ''}>`).join('')
    slider($('#slider'), slides.length)
    const next = (await list('shows', '&order=date')).find((x) => when(x.date) >= new Date())
    $('#next').innerHTML = next
      ? `<p class="muted">Next show</p><h3>${esc(next.venue)}, ${esc(next.city)}</h3><p>${fmt(next.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>${url(next.tickets_url) ? `<p><a class="btn green" href="${url(next.tickets_url)}">Tickets</a></p>` : ''}`
      : '<p class="muted">Next show</p><h3>New dates coming soon</h3>'
  },

  async about(s) {
    $('#story').textContent = s.story
    $('#genres').innerHTML = csv(s.genres).map((g) => `<li>${esc(g)}</li>`).join('')
    $('#members').innerHTML = (await list('members', '&order=position')).map((m, i) =>
      `<div class="member"><img src="${file('members', m, 'photo') || `/img/member-${(i % 4) + 1}.svg`}" alt="${esc(m.name)}" width="72" height="72" loading="lazy"><div><strong>${esc(m.name)}</strong> <span class="muted">${esc(m.role)}</span><br>${esc(m.bio)}</div></div>`).join('')
  },

  async music() {
    const [members, tracks] = await Promise.all([list('members', '&order=position'), list('tracks', '&order=position')])
    $('#tracks').innerHTML = tracks.map((t) => {
      const a = file('tracks', t, 'audio')
      return `<div class="track"><h3>${esc(t.title)}</h3><div>${esc(t.original_artist)} &rarr; ${esc(t.our_version)}</div><div class="muted">${esc(t.note)}</div>${a ? `<audio controls preload="none" src="${a}" aria-label="${esc(t.title)}"></audio>` : '<p class="muted"><small>Audio coming soon</small></p>'}</div>`
    }).join('')
    $('#videos').innerHTML = members.map((m) => `<div class="vid">${video(m.video_url, m.name) || `<div><strong>${esc(m.name)}</strong>video coming soon</div>`}</div>`).join('')
    poll()
  },

  async shows(s) {
    $('#off').hidden = !!s.shows_enabled
    $('#on').hidden = !s.shows_enabled
    if (!s.shows_enabled) { document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex">'); return }
    const all = await list('shows', '&order=date')
    const now = new Date()
    const up = all.filter((x) => when(x.date) >= now)
    const past = all.filter((x) => !up.includes(x)).reverse().slice(0, 8)
    $('#upcoming').innerHTML = up.length ? up.map((x) =>
      `<div class="show"><time datetime="${esc(x.date)}">${fmt(x.date)}</time><div class="grow"><strong>${esc(x.venue)}</strong><br><span class="muted">${esc(x.city)}</span></div>${url(x.tickets_url) ? `<a class="btn green" href="${url(x.tickets_url)}">Tickets</a>` : ''}</div>`).join('') : '<p class="muted">No upcoming shows yet.</p>'
    if (up.length) countdown(when(up[0].date))
    else $('#countdown').innerHTML = '<p class="muted">New dates coming soon.</p>'
    $('#past').innerHTML = past.map((x, i) => `<figure><img src="${file('shows', x, 'image') || `/img/past-${(i % 8) + 1}.svg`}" alt="" width="400" height="300" loading="lazy"><figcaption>${esc(x.venue)} &middot; ${fmt(x.date)}</figcaption></figure>`).join('')
  },

  contact(s) {
    $('#needs').innerHTML = csv(s.requirements).map((r) => `<li>${esc(r)}</li>`).join('')
    $('#phone').textContent = s.phone; $('#phone').href = 'tel:' + s.phone.replace(/\s/g, '')
    $('#mail').textContent = s.email; $('#mail').href = 'mailto:' + s.email
    const [la, lo] = [+s.map_lat, +s.map_lon], d = 0.01
    $('#map').src = `https://www.openstreetmap.org/export/embed.html?bbox=${lo - d},${la - d / 2},${lo + d},${la + d / 2}&layer=mapnik&marker=${la},${lo}`
    $('#cal').innerHTML = url(s.calendly_url)
      ? `<iframe class="embed cal" title="Book an intro call" loading="lazy" src="${url(s.calendly_url)}?embed_domain=${location.hostname}&embed_type=Inline"></iframe>`
      : '<p class="muted">Intro call scheduling coming soon. Set the Calendly link in the admin (Settings).</p>'
    const f = $('#form'), msg = $('#msg')
    f.addEventListener('submit', async (e) => {
      e.preventDefault()
      const r = await fetch(`${API}/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))) })
      msg.textContent = r.ok ? 'Thanks! We will reply within 48 hours.' : 'Something went wrong. Please email us instead.'
      if (r.ok) f.reset()
    })
  },
}

// Photo slider: native scroll-snap (swipe, keys, scrollbar). Autoplay only if the visitor allows motion; stops on hover/focus/hidden tab.
function slider(el, n) {
  if (reduced || n < 2) return
  let i = 0, hold = false
  el.addEventListener('pointerenter', () => (hold = true)); el.addEventListener('pointerleave', () => (hold = false))
  el.addEventListener('focusin', () => (hold = true)); el.addEventListener('focusout', () => (hold = false))
  setInterval(() => { if (hold || document.hidden) return; i = (i + 1) % n; el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' }) }, 5000)
}

function video(u, name) {
  u = url(u)
  if (!u) return ''
  const yt = u.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" allowfullscreen loading="lazy" title="Video of ${esc(name)}"></iframe>`
  if (/\.(mp4|webm)(\?|$)/i.test(u)) return `<video src="${u}" controls preload="none" aria-label="Video of ${esc(name)}"></video>`
  return `<iframe src="${u}" allowfullscreen loading="lazy" title="Video of ${esc(name)}"></iframe>`
}

function countdown(to) {
  const el = $('#countdown')
  const tick = () => {
    let s = Math.max(0, Math.floor((to - new Date()) / 1000))
    el.innerHTML = [['days', 86400], ['hours', 3600], ['min', 60], ['sec', 1]].map(([n, v]) => { const x = Math.floor(s / v); s -= x * v; return `<div><b>${x}</b>${n}</div>` }).join('')
  }
  tick(); setInterval(tick, 1000)
}

// Monthly poll: votes are create-only for visitors, counts live in poll_tally. The server's UTC month decides which month counts.
async function poll() {
  const box = $('#poll')
  const load = async () => {
    const r = await fetch(`${API}/poll_tally?limit=200&order=-month`)
    const month = new Date(r.headers.get('date') || Date.now()).toISOString().slice(0, 7)
    const tally = ((await r.json()).records || []).filter((t) => t.month === month)
    const options = (await list('poll_options', '&order=position&filter[active]=1')).map((o) => ({ ...o, votes: tally.find((t) => t.option_id === o.id)?.votes || 0 }))
    return { month, options }
  }
  const results = (d) => {
    const total = d.options.reduce((a, o) => a + o.votes, 0) || 1
    box.innerHTML = d.options.map((o) => `<div class="bar" role="img" aria-label="${esc(o.label)}: ${o.votes} votes"><i style="width:${Math.round((o.votes / total) * 100)}%"></i><span><b>${esc(o.label)}</b><span>${o.votes}</span></span></div>`).join('') + '<p class="muted">Thanks for voting. Results reset every month.</p>'
  }
  const data = await load()
  const key = 'cs-vote-' + data.month
  if (localStorage.getItem(key)) return results(data)
  box.innerHTML = '<fieldset style="border:0;padding:0;margin:0"><legend class="muted">Pick one</legend>' + data.options.map((o) => `<label><input type="radio" name="o" value="${esc(o.id)}"> ${esc(o.label)}</label>`).join('') + '</fieldset><button class="btn" id="vote">Vote</button>'
  $('#vote').onclick = async () => {
    const o = $('input[name=o]:checked', box)
    if (!o) return
    let id = localStorage.getItem('cs-voter')
    if (!id) localStorage.setItem('cs-voter', (id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()))
    await fetch(`${API}/poll_votes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ option_id: +o.value, visitor: id }) })
    localStorage.setItem(key, '1') // a repeat vote is rejected server-side (unique visitor+month), so show results either way
    results(await load())
  }
}

;(async () => {
  const s = (await list('settings'))[0] || {}
  layout(s)
  await pages[document.body.dataset.page](s)
})()
