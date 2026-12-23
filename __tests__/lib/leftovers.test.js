// WordPress filled these blocks from its database. On the static site they can
// only ever be empty, so they were taken out after the move.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const PUBLIC = join(process.cwd(), 'public')
const pages = ['', ...readdirSync(PUBLIC)].filter((name) =>
  existsSync(join(PUBLIC, name, 'index.html'))
)

test.each(pages)('/%s shows no empty WordPress block', (name) => {
  const html = readFileSync(join(PUBLIC, name, 'index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const headings = [...page.querySelectorAll('.widget-title')].map((h) => h.textContent)
  expect(headings).toEqual([])
  expect(page.querySelectorAll('#secondary form[role="search"]')).toHaveLength(1)
  expect(page.body.textContent).not.toMatch(/Contact Form Goes Here|No categories/)
})
