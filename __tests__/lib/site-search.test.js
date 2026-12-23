// The expected lists are what the WordPress site answered on 2026-12-22, minus
// its empty Blog page and two placeholder "Sample Page" entries, removed since,
// and plus Contact Us where its postal addresses match.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const PUBLIC = join(process.cwd(), 'public')
const read = (path) => readFileSync(join(PUBLIC, path), 'utf8')

const EVENTS = 'Events and Workshops'
const CONTACT = 'Contact Us'
const MEDIA = 'Media Policy'
const DONATE = 'Donate to FoSE'
const VISIT = 'Visit Us'
const JOIN = 'Join Us'
const ABOUT = 'About Us'
const HOME = 'Welcome to the Fallout Shelter Ecovillage'

async function search(query) {
  const page = new DOMParser().parseFromString(read('index.html'), 'text/html')
  document.body.innerHTML = page.body.innerHTML
  window.history.replaceState({}, '', '/?s=' + encodeURIComponent(query))
  global.fetch = async (url) => {
    const path = new URL(url).pathname.replace(/^\/|\/$/g, '')
    const file = path && !path.endsWith('.html') ? path + '/index.html' : path || 'index.html'
    return { ok: true, text: async () => read(file) }
  }
  new Function(read('ffc-site-search.js'))()
  await new Promise((resolve) => setTimeout(resolve, 100))
  return {
    heading: document.querySelector('#main h1').textContent.trim(),
    titles: [...document.querySelectorAll('#main article h2')].map((h) => h.textContent),
  }
}

test.each([
  ['', [EVENTS, CONTACT, MEDIA, DONATE, VISIT, JOIN, ABOUT, HOME]],
  ['shelter', [HOME, EVENTS, CONTACT, MEDIA, DONATE, VISIT, JOIN, ABOUT]],
  ['media', [MEDIA, JOIN]],
  ['blog', [DONATE]],
  ['about us', [ABOUT, CONTACT, VISIT, JOIN, EVENTS, MEDIA, DONATE]],
  ['how to visit', [VISIT, MEDIA, DONATE, JOIN, ABOUT]],
  ['visit us', [VISIT, JOIN, ABOUT, MEDIA, DONATE]],
  ['ecovillage visit', [VISIT, MEDIA, DONATE, JOIN, ABOUT]],
  ['"art"', [MEDIA, DONATE, VISIT, JOIN]],
  ['"slab city"', [CONTACT, DONATE]],
  ['art -media', [DONATE, VISIT]],
  ['welcome', [HOME, EVENTS, MEDIA, VISIT, JOIN]],
  ['fose', [DONATE, EVENTS, MEDIA, VISIT, ABOUT]],
  ['home', [EVENTS, MEDIA, ABOUT]],
])('searching for %j lists the pages WordPress listed', async (query, titles) => {
  const result = await search(query)
  expect(result.titles).toEqual(titles)
  expect(result.heading).toBe(('Search Results for: ' + query).trim())
})

test.each(['zzz', 'community garden'])('searching for %j finds nothing', async (query) => {
  const result = await search(query)
  expect(result.titles).toEqual([])
  expect(result.heading).toBe('Nothing Found')
})
