#!/usr/bin/env node
/**
 * Replace the template's 404 page with one in the site's own design, built
 * from the cloned Blog page, whose "Nothing Found" layout is the theme's own.
 *
 * GitHub Pages serves 404.html at any depth, so its URLs cannot be relative to
 * the page: they are made root-absolute under NEXT_PUBLIC_BASE_PATH.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HEADING = 'Oops! That page can&rsquo;t be found.'
const MESSAGE =
  'It looks like nothing was found at this location. Maybe try one of the menu links or a search?'

export function build404(blogHtml, basePath = '') {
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
  html = swap(html, /<body class="blog /, '<body class="error404 ')
  html = swap(
    html,
    /<h1 class="page-title">[\s\S]*?<\/h1>/,
    `<h1 class="page-title">${HEADING}</h1>`
  )
  html = swap(html, /(?<=<div class="page-content">\s*)<p>[\s\S]*?<\/p>/, `<p>${MESSAGE}</p>`)
  html = html.replace(/ current-menu-item[^"]*?(menu-item-\d+) active"/, ' $1"')
  return html
    .replace(/(\s(?:href|src|action)=["'])\.\.\//gi, (m, attr) => attr + root)
    .replace(/(\shref=["'])\.\/(?=["'])/gi, (m, attr) => `${attr}${root}blog/`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outDir = resolve(process.argv[2] || 'out')
  const page = build404(
    readFileSync(join(outDir, 'blog', 'index.html'), 'utf8'),
    process.env.NEXT_PUBLIC_BASE_PATH || ''
  )
  for (const file of ['404.html', '404/index.html', '_not-found/index.html']) {
    const path = join(outDir, file)
    if (file === '404.html' || existsSync(path)) writeFileSync(path, page)
  }
  console.log('[site-404] 404 page built in the site design')
}
