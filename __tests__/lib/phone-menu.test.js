// On a phone, tapping a menu entry that has a submenu only opens the submenu.
// The live site left About Us and Visit Us out of reach there, so each submenu
// also carries its own page, shown at phone width only.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const PUBLIC = join(process.cwd(), 'public')
const pages = ['', ...readdirSync(PUBLIC)].filter((name) =>
  existsSync(join(PUBLIC, name, 'index.html'))
)

test.each(pages)('every submenu on /%s starts with its own page', (name) => {
  const html = readFileSync(join(PUBLIC, name, 'index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const parents = [...page.querySelectorAll('#menu-main a[data-toggle="dropdown"]')]
  expect(parents.map((link) => link.title)).toEqual(['About Us', 'Visit Us'])
  for (const parent of parents) {
    const own = parent.parentElement.querySelector('.dropdown-menu > li:first-child')
    expect(own.classList.contains('visible-xs')).toBe(true)
    expect(own.querySelector('a').getAttribute('href')).toBe(parent.getAttribute('href'))
  }
})
