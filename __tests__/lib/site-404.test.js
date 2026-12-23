import { guessPage } from '../../scripts/site-404.mjs'

const PAGES = ['about-us', 'donate-to-fose', 'events-and-workshops', 'visit-us']
const ROOT = '/FFC-EX-example.org/'

test.each([
  ['about/', 'about-us/'],
  ['ABOUT-US/', 'about-us/'],
  ['events', 'events-and-workshops/'],
  ['home/', ''],
  ['index.php', ''],
  ['blog/', ''],
])('%s goes to the page WordPress opened', (asked, page) => {
  expect(guessPage(ROOT + asked, ROOT, PAGES)).toBe(ROOT + page)
  expect(guessPage('/' + asked, '/', PAGES)).toBe('/' + page)
})

test.each(['gallery/', 'about-us/more/', '', 'wp-admin/'])('%s stays not found', (asked) => {
  expect(guessPage(ROOT + asked, ROOT, PAGES)).toBeNull()
})
