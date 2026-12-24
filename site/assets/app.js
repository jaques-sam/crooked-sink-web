// Crooked Sink front end: no build step. Content comes from the TrailBase record APIs.
const $ = (selector, root = document) => root.querySelector(selector)
const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
const url = (link) => (/^(https?:\/\/|\/)/i.test(link || '') ? esc(link) : '')
const csv = (text) => (text || '').split(',').map((item) => item.trim()).filter(Boolean)
const fmt = (date, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(date).toLocaleDateString('en-GB', opts)

// TrailBase record APIs (see seed/config.textproto for what visitors may read or create).
const API = '/api/records/v1'
const get = (table, query = '') => fetch(`${API}/${table}?limit=200${query}`)
const records = async (res) => (await res.json()).records || []
const list = (table, query) => get(table, query).then(records)
const ordered = (table) => list(table, '&order=position')
const post = (table, body) => fetch(`${API}/${table}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
const file = (table, row, col) => (row[col] ? `${API}/${table}/${row.id}/file/${col}` : '')

// Stand-ins in /img for rows without an uploaded image: <kind>-1.svg .. <kind>-<count>.svg
const PLACEHOLDERS = { slide: 3, member: 4, past: 8 }
const placeholder = (kind, i) => `/img/${kind}-${(i % PLACEHOLDERS[kind]) + 1}.svg`
// Band portraits in /img, matched on the member's name. A photo uploaded in the admin wins.
const PORTRAITS = { Frederik: '/img/member-frederik.jpg', Maarten: '/img/member-maarten.jpg', Sam: '/img/member-sam.jpg', Stefanie: '/img/member-stefanie.jpg' }
const upcoming = (shows, now = new Date()) => shows.filter((show) => new Date(show.date) >= now)
const STORAGE = { voter: 'cs-voter', vote: (month) => `cs-vote-${month}` }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// Every name has an icon in /img/social.svg and a <name>_url column in settings.
const SOCIALS = ['instagram', 'tiktok', 'youtube', 'spotify']
const social = (settings) => SOCIALS.filter((k) => url(settings[k + '_url']))
  .map((k) => `<a href="${url(settings[k + '_url'])}" aria-label="${k}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="/img/social.svg#${k}"/></svg></a>`).join('')

const PAGES = [['index.html', 'Home'], ['about.html', 'About'], ['music.html', 'Music'], ['shows.html', 'Shows'], ['contact.html', 'Contact']]

function layout(settings) {
  // Browser chrome follows the page background, so the palette in style.css stays the only place with colours.
  document.head.insertAdjacentHTML('beforeend', `<meta name="theme-color" content="${getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()}">`)
  const here = location.pathname.split('/').pop() || 'index.html'
  const nav = PAGES.filter(([p]) => p !== 'shows.html' || settings.shows_enabled)
    .map(([p, n]) => `<a href="/${p}"${p === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')
  document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a><img class="art scene" src="/img/crooked-sink.svg#only-scene" alt="" width="1520" height="840"><header class="site"><div class="wrap"><a class="logo" href="/" aria-label="Crooked Sink, home"><img src="/img/icon.svg" alt="" width="34" height="34"><svg viewBox="230 483 1352 62" aria-hidden="true"><use href="/img/crooked-sink.svg#wordmark"/></svg></a><nav aria-label="Main">${nav}</nav></div></header>`)
  document.body.insertAdjacentHTML('beforeend', `<footer><div class="wrap"><div class="social">${social(settings)}</div><p>&copy; ${new Date().getFullYear()} Crooked Sink &middot; crookedsink.be &middot; <a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a></p></div></footer>`)
}

// Home: the big title fades into the dimmed scene behind the page while the header logo takes over (see --scroll in style.css).
function dockTitle() {
  const update = () => document.body.style.setProperty('--scroll', Math.min(1, scrollY / (innerHeight * 0.3)).toFixed(3))
  addEventListener('scroll', update, { passive: true }); addEventListener('resize', update)
  update()
}

const pages = {
  async index(settings) {
    dockTitle()
    $('#tagline').textContent = settings.tagline
    $('#intro').textContent = settings.intro
    const slides = await ordered('slides')
    $('#slider').innerHTML = slides.map((slide, i) => `<img src="${file('slides', slide, 'image') || placeholder('slide', i)}" alt="${esc(slide.alt)}" width="1200" height="600"${i ? ' loading="lazy"' : ''}>`).join('')
    slider($('#slider'), slides.length)
    const [next] = upcoming(await list('shows', '&order=date'))
    $('#next').innerHTML = next
      ? `<p class="muted">Next show</p><h3>${esc(next.venue)}, ${esc(next.city)}</h3><p>${fmt(next.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>${url(next.tickets_url) ? `<p><a class="btn alt" href="${url(next.tickets_url)}">Tickets</a></p>` : ''}`
      : '<p class="muted">Next show</p><h3>New dates coming soon</h3>'
  },

  async about(settings) {
    $('#story').textContent = settings.story
    $('#genres').innerHTML = csv(settings.genres).map((g) => `<li>${esc(g)}</li>`).join('')
    $('#members').innerHTML = (await ordered('members')).map((m, i) =>
      `<div class="member"><img src="${file('members', m, 'photo') || PORTRAITS[m.name] || placeholder('member', i)}" alt="${esc(m.name)}" width="160" height="160" loading="lazy"><div><strong>${esc(m.name)}</strong> <span class="muted">${esc(m.role)}</span><br>${esc(m.bio)}</div></div>`).join('')
  },

  async music() {
    const [members, tracks] = await Promise.all([ordered('members'), ordered('tracks')])
    $('#tracks').innerHTML = tracks.map((t) => {
      const audio = file('tracks', t, 'audio')
      return `<div class="track"><h3>${esc(t.title)}</h3><div>${esc(t.original_artist)} &rarr; ${esc(t.our_version)}</div><div class="muted">${esc(t.note)}</div>${audio ? `<audio controls preload="none" src="${audio}" aria-label="${esc(t.title)}"></audio>` : '<p class="muted"><small>Audio coming soon</small></p>'}</div>`
    }).join('')
    $('#videos').innerHTML = members.map((m) => `<div class="vid">${video(m.video_url, m.name) || `<div><strong>${esc(m.name)}</strong>video coming soon</div>`}</div>`).join('')
    poll()
  },

  async shows(settings) {
    $('#off').hidden = !!settings.shows_enabled
    $('#on').hidden = !settings.shows_enabled
    if (!settings.shows_enabled) { document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex">'); return }
    const all = await list('shows', '&order=date')
    const up = upcoming(all)
    const past = all.filter((show) => !up.includes(show)).reverse().slice(0, PLACEHOLDERS.past)
    $('#upcoming').innerHTML = up.length ? up.map((show) =>
      `<div class="show"><time datetime="${esc(show.date)}">${fmt(show.date)}</time><div class="grow"><strong>${esc(show.venue)}</strong><br><span class="muted">${esc(show.city)}</span></div>${url(show.tickets_url) ? `<a class="btn alt" href="${url(show.tickets_url)}">Tickets</a>` : ''}</div>`).join('') : '<p class="muted">No upcoming shows yet.</p>'
    if (up.length) countdown(new Date(up[0].date))
    else $('#countdown').innerHTML = '<p class="muted">New dates coming soon.</p>'
    $('#past').innerHTML = past.map((show, i) => `<figure><img src="${file('shows', show, 'image') || placeholder('past', i)}" alt="" width="400" height="300" loading="lazy"><figcaption>${esc(show.venue)} &middot; ${fmt(show.date)}</figcaption></figure>`).join('')
  },

  contact(settings) {
    $('#needs').innerHTML = csv(settings.requirements).map((need) => `<li>${esc(need)}</li>`).join('')
    $('#phone').textContent = settings.phone; $('#phone').href = 'tel:' + settings.phone.replace(/\s/g, '')
    $('#mail').textContent = settings.email; $('#mail').href = 'mailto:' + settings.email
    const [lat, lon] = [+settings.map_lat, +settings.map_lon], span = 0.01   // map width in degrees around the marker
    $('#map').src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - span},${lat - span / 2},${lon + span},${lat + span / 2}&layer=mapnik&marker=${lat},${lon}`
    $('#cal').innerHTML = url(settings.calendly_url)
      ? `<iframe class="embed cal" title="Book an intro call" loading="lazy" src="${url(settings.calendly_url)}?embed_domain=${location.hostname}&embed_type=Inline"></iframe>`
      : '<p class="muted">Intro call scheduling coming soon. Set the Calendly link in the admin (Settings).</p>'
    const form = $('#form'), msg = $('#msg')
    form.addEventListener('submit', async (e) => {
      e.preventDefault()
      const res = await post('bookings', Object.fromEntries(new FormData(form)))
      msg.textContent = res.ok ? 'Thanks! Your request is in.' : 'Something went wrong. Please email us instead.'
      if (res.ok) form.reset()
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
    let left = Math.max(0, Math.floor((to - new Date()) / 1000))
    el.innerHTML = [['days', 86400], ['hours', 3600], ['min', 60], ['sec', 1]].map(([unit, secs]) => { const n = Math.floor(left / secs); left -= n * secs; return `<div><b>${n}</b>${unit}</div>` }).join('')
  }
  tick(); setInterval(tick, 1000)
}

// Monthly poll: votes are create-only for visitors, counts live in poll_tally. The server's UTC month decides which month counts.
async function poll() {
  const box = $('#poll')
  const load = async () => {
    const res = await get('poll_tally', '&order=-month')
    const month = new Date(res.headers.get('date') || Date.now()).toISOString().slice(0, 7)
    const tally = (await records(res)).filter((t) => t.month === month)
    const options = (await list('poll_options', '&order=position&filter[active]=1')).map((o) => ({ ...o, votes: tally.find((t) => t.option_id === o.id)?.votes || 0 }))
    return { month, options }
  }
  const results = ({ options }) => {
    const total = options.reduce((sum, o) => sum + o.votes, 0) || 1
    box.innerHTML = options.map((o) => `<div class="bar" role="img" aria-label="${esc(o.label)}: ${o.votes} votes"><i style="width:${Math.round((o.votes / total) * 100)}%"></i><span><b>${esc(o.label)}</b><span>${o.votes}</span></span></div>`).join('') + '<p class="muted">Thanks for voting. Results reset every month.</p>'
  }
  const data = await load()
  const voted = STORAGE.vote(data.month)
  if (localStorage.getItem(voted)) return results(data)
  box.innerHTML = '<fieldset><legend class="muted">Pick one</legend>' + data.options.map((o) => `<label><input type="radio" name="o" value="${esc(o.id)}"> ${esc(o.label)}</label>`).join('') + '</fieldset><button class="btn" id="vote">Vote</button>'
  $('#vote').onclick = async () => {
    const choice = $('input[name=o]:checked', box)
    if (!choice) return
    let visitor = localStorage.getItem(STORAGE.voter)
    if (!visitor) localStorage.setItem(STORAGE.voter, (visitor = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()))
    await post('poll_votes', { option_id: +choice.value, visitor })
    localStorage.setItem(voted, '1') // a repeat vote is rejected server-side (unique visitor+month), so show results either way
    results(await load())
  }
}

;(async () => {
  const settings = (await list('settings'))[0] || {}
  layout(settings)
  await pages[document.body.dataset.page](settings)
})()
