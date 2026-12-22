#!/usr/bin/env node
/**
 * Replace the template's 404 page with one in the site's own design, built
 * from the cloned Blog page, whose "Nothing Found" layout is the theme's own.
 *
 * GitHub Pages serves 404.html at any depth, so its URLs cannot be relative to
 * the page: they are made root-absolute under NEXT_PUBLIC_BASE_PATH.
 *
 * WordPress forwarded near-miss addresses: /about/ and /ABOUT-US/ both opened
 * /about-us/, and /home/ opened the home page. The page does the same.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HEADING = 'Oops! That page can&rsquo;t be found.'
const MESSAGE =
  'It looks like nothing was found at this location. Maybe try one of the menu links or a search?'

export function guessPage(pathname, root, pages) {
  if (pathname.slice(0, root.length).toLowerCase() !== root.toLowerCase()) return null
  const asked = pathname.slice(root.length).replace(/\/+$/, '').toLowerCase()
  if (!asked) return null
  if (asked === 'home' || asked === 'index.php') return root
  const page = pages.find((name) => name.startsWith(asked))
  return page ? `${root}${page}/` : null
}

function forwarder(root, pages) {
  return (
    `<script>${guessPage.toString()}\n` +
    `(function () { const page = guessPage(location.pathname, ${JSON.stringify(root)}, ${JSON.stringify(pages)})\n` +
    `if (page) location.replace(page + location.search + location.hash) })()</script>\n`
  )
}

export function build404(blogHtml, basePath = '', pages = []) {
  const root = `${basePath.replace(/\/$/, '')}/`
  const swap = (html, pattern, value) => {
    if (!pattern.test(html)) throw new Error(`site-404: ${pattern} not found in the Blog page`)
    return html.replace(pattern, () => value)
  }
  let html = String(blogHtml)
  html = swap(
    html,
    /<title>[\s\S]*?<\/title>/i,
    '<title>Page not found &#8211; Fallout Shelter Ecovillage</title>'
  )
  html = html.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>\s*/gi, '')
  html = swap(html, /(?=<title>)/i, forwarder(root, pages))
  html = swap(html, /<body class="blog /, '<body class="error404 ')
  html = swap(
    html,
    /<h1 class="page-title">[\s\S]*?<\/h1>/,
    `<h1 class="page-title">${HEADING}</h1>`
  )
  // The theme put this page's message on a white card, unlike the Blog page's.
  html = swap(
    html,
    /<section class="no-results not-found">/,
    '<div class="post-inner-content"><section class="error-404 not-found">'
  )
  html = swap(html, /<\/section><!-- \.no-results -->/, '</section></div>')
  html = swap(html, /(?<=<div class="page-content">\s*)<p>[\s\S]*?<\/p>/, `<p>${MESSAGE}</p>`)
  html = html.replace(/ current-menu-item[^"]*?(menu-item-\d+) active"/, ' $1"')
  return html
    .replace(/(\s(?:href|src|action)=["'])\.\.\//gi, (m, attr) => attr + root)
    .replace(/(\shref=["'])\.\/(?=["'])/gi, (m, attr) => `${attr}${root}blog/`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outDir = resolve(process.argv[2] || 'out')
  const pages = readdirSync('public', { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join('public', entry.name, 'index.html')))
    .map((entry) => entry.name)
    .sort()
  const page = build404(
    readFileSync(join(outDir, 'blog', 'index.html'), 'utf8'),
    process.env.NEXT_PUBLIC_BASE_PATH || '',
    pages
  )
  for (const file of ['404.html', '404/index.html', '_not-found/index.html']) {
    const path = join(outDir, file)
    if (file === '404.html' || existsSync(path)) writeFileSync(path, page)
  }
  console.log('[site-404] 404 page built in the site design')
}
