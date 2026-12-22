// Replaces WordPress's search, which needed its server. The search boxes send
// visitors to the home page with ?s=words, as before; this reads the pages in
// the main menu and shows the matches in the theme's own search layout.
;(function () {
  var query = new URLSearchParams(location.search).get('s')
  if (query === null) return
  query = query.trim()
  if (!query) return

  var main = document.getElementById('main')
  if (!main) return
  var links = Array.prototype.slice.call(document.querySelectorAll('#menu-main a[href]'))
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

  function heading(text) {
    var header = el('header', 'page-header')
    header.appendChild(el('h1', 'page-title', text))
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
    var body = el('div', 'entry-content')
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
    if (pages.length) {
      main.appendChild(heading('Search Results for: ' + query))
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

  var terms = query.toLowerCase().split(/\s+/)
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
          if (!title || !content) return null
          return {
            url: link.href,
            title: title.textContent.trim(),
            text: content.textContent.replace(/\s+/g, ' ').trim(),
          }
        })
        .catch(function () {
          return null
        })
    })
  ).then(function (pages) {
    show(
      pages.filter(function (page) {
        if (!page) return false
        var haystack = (page.title + ' ' + page.text).toLowerCase()
        return terms.every(function (term) {
          return haystack.indexOf(term) !== -1
        })
      })
    )
  })
})()
