// 임시 단원 구성입니다. topics의 항목은 추가, 삭제, 순서 변경이 가능합니다.
// 예시  { title: '힘의 합성', pdf: '01_힘의 합성.pdf', html: '01_힘의 합성.html' }
// 경로를 직접 적으면 자동으로 찾은 파일보다 우선합니다.
window.UNITS = [
  {id:'mechanics', title:'역학과 에너지', color:'#ffbd57', topics:[
    {title:'힘의 합성', pdf:'', html:''},
    {title:'뉴턴 운동 법칙', pdf:'', html:''},
    {title:'운동량과 충격량', pdf:'', html:''},
    {title:'역학적 에너지 보존', pdf:'', html:''},
    {title:'열역학 제1법칙', pdf:'', html:''}
  ]},
  {id:'electromagnetism', title:'전기와 자기', color:'#58e6d5', topics:[
    {title:'전기장과 전위', pdf:'', html:''},
    {title:'전류와 저항', pdf:'', html:''},
    {title:'전류에 의한 자기장', pdf:'', html:''},
    {title:'전자기 유도', pdf:'', html:''}
  ]},
  {id:'waves', title:'파동과 빛', color:'#bc9aff', topics:[
    {title:'파동의 전파', pdf:'', html:''},
    {title:'파동의 간섭과 회절', pdf:'', html:''},
    {title:'빛의 굴절과 전반사', pdf:'', html:''},
    {title:'렌즈와 상', pdf:'', html:''}
  ]},
  {id:'modern', title:'현대 물리', color:'#83c4ff', topics:[
    {title:'특수 상대성 이론', pdf:'', html:''},
    {title:'광전 효과', pdf:'', html:''},
    {title:'물질파', pdf:'', html:''},
    {title:'원자의 에너지 준위', pdf:'', html:''}
  ]}
];

(() => {
  const units = window.UNITS, indexed = Array.isArray(window.CORE_FILES)
  const map = document.getElementById('map')
  if (map) map.dataset.coreIndex = String(indexed)
  if (!indexed) return
  const key = text => text.normalize('NFC').toLowerCase().replace(/[\s_]+/g,'')
  const manual = new Set()
  const topics = units.map(unit => {
    for (const t of unit.topics) {
      for (const path of [t.pdf, t.html]) {
        if (path) manual.add(path.replace(/^\.\//,''))
      }
    }
    return new Map(unit.topics.map(t => [key(t.title),t]))
  })

  // A root file wins over the same unit/topic/type in materials/.
  // Preserve raw paths for catalog.js to encode exactly once.
  const paths = window.CORE_FILES.filter(p => typeof p === 'string')
    .map(p => p.replace(/^\//,'')).sort()
  for (const path of paths) {
    if (manual.has(path) || /[\\:\x00-\x1f\x7f]|%[\da-f]{2}/i.test(path)) continue
    const match = /^(?:materials\/)?0([1-4])_([^/]+)\.(pdf|html?)$/i.exec(path)
    if (!match) continue
    const i = Number(match[1])-1
    const title = match[2].normalize('NFC').replace(/[_\s]+/g,' ').trim()
    if (!title || !units[i]) continue
    const kind = match[3].toLowerCase()==='pdf'?'pdf':'html'
    let topic = topics[i].get(key(title))
    if (!topic) {
      topic = {title, pdf:'', html:''}
      topics[i].set(key(title),topic)
      units[i].topics.push(topic)
    }
    if (!topic[kind]) topic[kind] = path
  }
})()
