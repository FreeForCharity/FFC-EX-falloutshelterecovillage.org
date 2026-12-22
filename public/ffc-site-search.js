// Replaces WordPress's search, which needed its server. The search boxes send
// visitors to the home page with ?s=words, as before; this reads the pages in
// the main menu and shows the matches in the theme's own search layout. It
// follows WordPress's rules, so the same words find the same pages in the same
// order: an empty search lists every page, common words are skipped, "quoted
// words" stay together, and pages with a match in the title come first.
;(function () {
  var query = new URLSearchParams(location.search).get('s')
  if (query === null) return
  query = query.trim()

  // Newest first, the order WordPress used. A page not listed here goes last.
  var NEWEST_FIRST = [
    'events-and-workshops',
    'contact-us',
    'media-policy',
    'donate-to-fose',
    'visit-us',
    'blog',
    'join-us',
    'about-us',
  ]
  var COMMON_WORDS = (
    'about an are as at be by com for from how in is it of on or that the this to was what ' +
    'when where who will with www'
  ).split(' ')

  var main = document.getElementById('main')
  if (!main) return
  // On phones a submenu repeats the page it hangs from; read each page once.
  var links = Array.prototype.slice
    .call(document.querySelectorAll('#menu-main a[href]'))
    .filter(function (link, place, all) {
      return (
        all.findIndex(function (other) {
          return other.href === link.href
        }) === place
      )
    })
  var boxes = document.querySelectorAll('input[name="s"]')
  Array.prototype.forEach.call(boxes, function (box) {
    box.value = query
  })

  function el(tag, className, text) {
    var node = document.createElement(tag)
    if (className) node.className = className
    if (text) node.textContent = text
    return node
  }

  function heading(text, words) {
    var header = el('header', 'page-header')
    var title = el('h1', 'page-title', text)
    if (words) title.appendChild(el('span', '', words))
    header.appendChild(title)
    return header
  }

  function result(page) {
    var article = el('article', 'page type-page status-publish hentry')
    var wrap = el('div', 'blog-item-wrap')
    var inner = el('div', 'post-inner-content')
    var header = el('header', 'entry-header page-header')
    var title = el('h2', 'entry-title')
    var link = el('a', '', page.title)
    link.href = page.url
    title.appendChild(link)
    header.appendChild(title)
    var body = el('div', 'entry-summary')
    var words = page.text.split(' ')
    var excerpt = words.slice(0, 55).join(' ') + (words.length > 55 ? ' […]' : '')
    body.appendChild(el('p', '', excerpt))
    var more = el('p')
    var button = el('a', 'btn btn-default read-more', 'Read More')
    button.href = page.url
    more.appendChild(button)
    body.appendChild(more)
    inner.appendChild(header)
    inner.appendChild(body)
    wrap.appendChild(inner)
    article.appendChild(wrap)
    return article
  }

  function show(pages) {
    var sideForm = document.querySelector('#secondary form[role="search"]')
    main.textContent = ''
    document.body.className =
      'search search-' + (pages.length ? '' : 'no-') + 'results wp-theme-sparkling'
    if (pages.length) {
      main.appendChild(heading('Search Results for: ', query))
      pages.forEach(function (page) {
        main.appendChild(result(page))
      })
    } else {
      var section = el('section', 'no-results not-found')
      section.appendChild(heading('Nothing Found'))
      var content = el('div', 'page-content')
      content.appendChild(
        el(
          'p',
          '',
          'Sorry, but nothing matched your search terms. Please try again with some different keywords.'
        )
      )
      if (sideForm) {
        var form = sideForm.cloneNode(true)
        form.querySelector('input[name="s"]').value = query
        content.appendChild(form)
      }
      section.appendChild(content)
      main.appendChild(section)
    }
    document.title = 'Search Results for “' + query + '” – Fallout Shelter Ecovillage'
    Array.prototype.forEach.call(document.querySelectorAll('#menu-main .active'), function (item) {
      item.classList.remove('active')
    })
  }

  main.textContent = ''
  main.appendChild(heading('Searching…'))

  function plain(text) {
    return text
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
  }

  function searchTerms(text) {
    var found = text.match(/"[^"]*(?:"|$)|[^\s",+]+/g) || []
    var terms = found
      .map(function (term) {
        return term.charAt(0) === '"' ? term.replace(/"/g, '').trim() : term
      })
      .filter(function (term) {
        return term && !/^[a-z]$/.test(term) && COMMON_WORDS.indexOf(term) === -1
      })
    return terms.length && terms.length < 10 ? terms : text ? [text] : []
  }

  function age(page) {
    var slug = page.url.replace(/\/(index\.html)?$/, '').split('/').pop()
    var place = NEWEST_FIRST.indexOf(slug)
    return place === -1 ? NEWEST_FIRST.length : place
  }

  function rank(page) {
    var title = plain(page.title)
    var inTitle = terms.filter(function (term) {
      return title.indexOf(term) !== -1
    }).length
    if (title.indexOf(phrase) !== -1) return 0
    if (inTitle === terms.length) return 1
    if (inTitle) return 2
    return plain(page.text).indexOf(phrase) !== -1 ? 3 : 4
  }

  var phrase = plain(query)
  var terms = searchTerms(phrase)
  Promise.all(
    links.map(function (link) {
      return fetch(link.href)
        .then(function (response) {
          return response.ok ? response.text() : ''
        })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html')
          var title = doc.querySelector('.entry-title')
          var content = doc.querySelector('.entry-content')
          return {
            url: link.href,
            title: (title || link).textContent.trim(),
            text: content ? content.textContent.replace(/\s+/g, ' ').trim() : '',
          }
        })
        .catch(function () {
          return null
        })
    })
  ).then(function (pages) {
    show(
      pages
        .filter(function (page) {
          if (!page) return false
          var haystack = plain(page.title) + '\n' + plain(page.text)
          return terms.every(function (term) {
            if (/^-./.test(term)) return haystack.indexOf(term.slice(1)) === -1
            return haystack.indexOf(term) !== -1
          })
        })
        .sort(function (a, b) {
          return rank(a) - rank(b) || age(a) - age(b)
        })
    )
  })
})()
