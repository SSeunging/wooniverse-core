// The catalog reads window.UNITS. File paths are relative to index.html.
(() => {
  'use strict'

  function pathFor(value, type) {
    if (typeof value !== 'string') return ''
    const path = value.trim().replace(/^\.\//, '')
    if (!path || /[\\:\x00-\x1f\x7f]/.test(path)) return ''
    if (!(type === 'pdf' ? /\.pdf$/i : /\.html?$/i).test(path)) return ''
    const parts = path.split('/')
    if (parts.some(p => !p || p === '.' || p === '..' || /%[\da-f]{2}/i.test(p))) return ''
    // Encode the actual filename, including spaces, Korean and # characters.
    try { return './' + parts.map(encodeURIComponent).join('/') } catch { return '' }
  }

  const normalize = s => String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, '')
  const units = window.UNITS.map(unit => ({
    ...unit,
    topics: (unit.topics || []).map((topic, i) => ({
      title: topic.title,
      number: String(i + 1).padStart(2, '0'),
      key: normalize(unit.title + ' ' + topic.title),
      pdf: pathFor(topic.pdf, 'pdf'),
      html: pathFor(topic.html, 'html')
    }))
  }))

  const paths = {
    book: 'M12 6Q8 3 2.5 5V19Q8 17 12 20Q16 17 21.5 19V5Q16 3 12 6V20',
    close: 'M6 6L18 18M18 6L6 18',
    search: 'M17.5 10.5a7 7 0 1 0-14 0a7 7 0 1 0 14 0M16 16l5 5',
    download: 'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
    pdf: 'M14 3H5v18h14V8ZM14 3v5h5M9 13h6m-6 4h4',
    html: 'M7 7l-5 5 5 5m10 0 5-5-5-5M14 4l-4 16',
    clock: 'M21 12a9 9 0 1 0-18 0a9 9 0 1 0 18 0M12 7v5l3 2'
  }
  const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[k] + '"/></svg>'
  function element(tag, cls, text) {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  const dialog = element('dialog')
  dialog.id = 'core-library'
  dialog.setAttribute('aria-labelledby', 'cl-heading')
  dialog.innerHTML = `
    <div class="cl-head">
      <h2 id="cl-heading" tabindex="-1" autofocus>${icon('book')}단원별 수업 자료</h2>
      <button class="cl-close" aria-label="자료실 닫기" title="닫기">${icon('close')}</button>
      <label class="cl-search">${icon('search')}<input type="search" aria-label="단원 또는 주제 검색" autocomplete="off" placeholder="단원 또는 주제 검색"></label>
    </div>
    <nav class="cl-filter" aria-label="단원 선택"></nav>
    <div class="cl-scroll" tabindex="0" aria-label="수업 자료 목록">
      <p class="cl-notice">PDF와 HTML 수업 자료를 준비하고 있어요. 등록되면 이 목록에서 바로 열 수 있어요.</p>
      <div class="cl-list"></div>
    </div>
    <div class="cl-summary" role="status"></div>`
  document.body.append(dialog)

  const get = sel => dialog.querySelector(sel)
  const input = get('input'), filter = get('.cl-filter'), list = get('.cl-list'), scroll = get('.cl-scroll')
  let selected = null
  const choices = [null, ...units].map(unit => {
    const button = element('button', 'cl-choice', unit?.title || '전체')
    if (unit) button.style.setProperty('--cl-unit', unit.color)
    button.onclick = () => select(unit, false)
    filter.append(button)
    return [unit, button]
  })

  function topicRow(topic) {
    const row = element('li', 'cl-row')
    const number = element('span', 'cl-number', topic.number)
    number.setAttribute('aria-hidden', 'true')
    row.append(number, element('span', 'cl-topic', topic.title))
    const links = element('div', 'cl-links')
    function link(kind, symbol, text, download = false) {
      const a = element('a', 'cl-' + symbol)
      a.href = topic[kind]
      a.innerHTML = icon(symbol)
      if (download) { a.download = ''; a.title = text }
      else { a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(text) }
      a.setAttribute('aria-label', topic.title + ' ' + text + (download ? '' : ' (새 탭)'))
      links.append(a)
    }
    if (topic.pdf) {
      link('pdf', 'pdf', 'PDF 보기')
      link('pdf', 'download', 'PDF 저장', true)
    }
    if (topic.html) link('html', 'html', 'HTML 열기')
    if (topic.pdf || topic.html) row.append(links)
    else {
      const pending = element('span', 'cl-pending')
      pending.innerHTML = icon('clock') + '자료 준비 중'
      row.append(pending)
    }
    return row
  }

  function render() {
    const terms = input.value.trim().split(/\s+/).map(normalize).filter(Boolean)
    let count = 0, available = false
    list.replaceChildren()
    for (const unit of selected ? [selected] : units) {
      const topics = unit.topics.filter(t => terms.every(term => t.key.includes(term)))
      if (!topics.length && terms.length) continue
      count += topics.length
      available ||= topics.some(t => t.pdf || t.html)
      const section = element('section', 'cl-unit')
      section.style.setProperty('--cl-unit', unit.color)
      const heading = element('h3', '', unit.title)
      heading.append(element('small', '', '주제 ' + topics.length + '개'))
      section.append(heading)
      if (topics.length) {
        const rows = element('ul', 'cl-rows')
        for (const topic of topics) rows.append(topicRow(topic))
        section.append(rows)
      } else section.append(element('p', 'cl-empty', '자료 준비 중'))
      list.append(section)
    }
    const noMatch = !count && terms.length > 0
    get('.cl-notice').hidden = available || noMatch
    if (noMatch) {
      const empty = element('p', 'cl-empty', '검색 결과가 없어요.')
      empty.append(element('small', '', selected ? '전체 단원을 선택하거나 검색어를 바꿔 보세요.' : '다른 단원명이나 주제로 검색해 보세요.'))
      list.append(empty)
    }
    get('.cl-summary').textContent = (selected?.title || '전체 단원') + ', 주제 ' + count + '개'
    scroll.scrollTop = 0
  }
  input.oninput = render

  const route = /^#library(?:\/([^/]*))?$/
  function sync() {
    const match = location.hash.match(route)
    if (!match) {
      if (dialog.open) dialog.close()
      return
    }
    let id
    try { id = decodeURIComponent(match[1] || '') } catch {}
    selected = units.find(unit => unit.id === id) || null
    if (!dialog.open) input.value = ''
    for (const [unit, button] of choices) button.setAttribute('aria-pressed', String(unit === selected))
    render()
    if (!dialog.open) dialog.showModal()
  }
  // Only opening adds a history entry. Back always leaves the catalog in one step.
  function select(unit, focusSearch) {
    const hash = '#library' + (unit ? '/' + encodeURIComponent(unit.id) : '')
    if (!route.test(location.hash)) history.pushState({ coreLibrary: true }, '', hash)
    else history.replaceState(history.state, '', hash)
    sync()
    if (focusSearch) input.focus()
  }
  window.openLibrary = (unitId, focusSearch = false) =>
    select(units.find(unit => unit.id === unitId) || null, focusSearch)

  function close() {
    if (history.state?.coreLibrary) history.back()
    else {
      // A direct unit link has no base entry to go back to.
      history.replaceState(null, '', location.href.split('#')[0])
      sync()
    }
  }
  get('.cl-close').onclick = close
  dialog.oncancel = event => { event.preventDefault(); close() }
  dialog.onclick = event => {
    if (event.target !== dialog) return
    const bounds = dialog.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) close()
  }
  window.addEventListener('hashchange', sync)
  sync()
})()
