'use strict'
;(() => {
  const MAX = 100000
  const descriptions = Object.fromEntries(Object.entries(features).map(([key, data]) => [key, data[0]]))
  let last = null,
    busy = false,
    revision = 0,
    previewTimer
  const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 })
  function parse(text) {
    let t = text.trim()
    if (!t) throw Error('Hãy nhập mảng số.')
    if (t.length > 5000000) throw Error('Nội dung mảng quá dài.')
    let a
    if (t[0] === '[') {
      try {
        a = JSON.parse(t)
      } catch {
        throw Error('Mảng JSON không đúng cú pháp.')
      }
    } else {
      let parts = t.split(/[\s,;]+/).filter(Boolean)
      const re = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
      if (!parts.every((x) => re.test(x)))
        throw Error('Chỉ nhập số thực, phân cách bằng dấu phẩy hoặc khoảng trắng.')
      a = parts.map(Number)
    }
    if (!Array.isArray(a) || !a.every((x) => typeof x === 'number' && Number.isFinite(x)))
      throw Error('Đầu vào phải là mảng số hữu hạn một chiều.')
    if (a.length < 2 || a.length > MAX) throw Error('Cần từ 2 đến 100.000 phần tử.')
    return a
  }
  function showError(s) {
    $('inputError').hidden = !s
    $('inputError').textContent = s || ''
  }
  function invalidate() {
    revision++
    last = null
    $('result').hidden = true
    $('empty').hidden = false
    $('featurePanel').hidden = true
    $('copyStatus').textContent = ''
    showError('')
  }
  function draw(a) {
    const svg = $('plot')
    svg.replaceChildren()
    if (!a.length) {
      $('plotLabel').textContent = 'Không có dữ liệu'
      return
    }
    let n = Math.min(125, a.length),
      sample = Array.from({ length: n }, (_, i) => a[Math.round((i * (a.length - 1)) / Math.max(1, n - 1))])
    let scale = 0
    for (const v of sample) scale = Math.max(scale, Math.abs(v))
    scale = scale || 1
    let vals = sample.map((x) => x / scale)
    let min = Math.min(0, ...vals),
      max = Math.max(0, ...vals)
    if (max === min) {
      max = 1
      min = -1
    }
    const y = (x) => 6 + (80 * (max - x)) / (max - min),
      zero = y(0)
    const ns = 'http://www.w3.org/2000/svg'
    function el(name, attrs) {
      let e = document.createElementNS(ns, name)
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
      svg.append(e)
    }
    el('line', { x1: 0, x2: 500, y1: zero, y2: zero, stroke: '#b6c6d5', 'stroke-width': 1 })
    let w = 500 / n
    vals.forEach((v, i) =>
      el('rect', {
        x: i * w + w * 0.09,
        y: Math.min(y(v), zero),
        width: Math.max(0.7, w * 0.82),
        height: Math.max(1, Math.abs(y(v) - zero)),
        rx: Math.min(2, w * 0.15),
        fill: v < 0 ? '#8f86de' : '#0ba999',
      }),
    )
    $('plotLabel').textContent = n < a.length ? `Lấy mẫu ${n}/${a.length} điểm` : `${n} phần tử`
  }
  function preview() {
    try {
      let a = parse($('array').value)
      $('count').textContent = numberFormat.format(a.length) + ' phần tử hợp lệ'
      draw(a)
    } catch {
      $('count').textContent = $('array').value.trim() ? 'Chưa hợp lệ' : '0 phần tử'
      draw([])
    }
  }
  function setArray(a) {
    $('array').value = Array.isArray(a) ? JSON.stringify(a) : a
    invalidate()
    preview()
  }
  $('array').addEventListener('input', () => {
    invalidate()
    clearTimeout(previewTimer)
    previewTimer = setTimeout(preview, 120)
  })
  $('generate').onclick = () => {
    let n = Number($('size').value)
    if (!Number.isInteger(n) || n < 2 || n > MAX) {
      showError('Kích thước mẫu phải là số nguyên từ 2 đến 100.000.')
      return
    }
    let rand = () => Math.floor(Math.random() * 2001) - 1000,
      a = Array.from({ length: n }, rand)
    switch ($('pattern').value) {
      case 'asc':
        a.sort((x, y) => x - y)
        break
      case 'desc':
        a.sort((x, y) => y - x)
        break
      case 'near':
        a.sort((x, y) => x - y)
        for (let k = 0; k < Math.ceil(n * 0.03); k++) {
          let i = Math.floor(Math.random() * n),
            j = Math.floor(Math.random() * n)
          ;[a[i], a[j]] = [a[j], a[i]]
        }
        break
      case 'dup': {
        let pool = Array.from({ length: 5 }, rand)
        a = a.map(() => pool[Math.floor(Math.random() * 5)])
        break
      }
      case 'equal':
        a.fill(7)
        break
      case 'zigzag':
        a.sort((x, y) => x - y)
        {
          let b = [],
            l = 0,
            r = n - 1
          while (l <= r) {
            b.push(a[l++])
            if (l <= r) b.push(a[r--])
          }
          a = b
        }
        break
    }
    setArray(a)
  }
  $('clear').onclick = () => {
    setArray('')
    $('array').focus()
  }
  $('upload').onclick = () => $('file').click()
  $('file').onchange = async () => {
    const f = $('file').files[0]
    if (!f) return
    const fileRevision = revision
    try {
      if (f.size > 3000000) throw Error('File vượt quá 3 MB.')
      const text = (await f.text()).replace(/^\uFEFF/, '')
      let a
      try {
        a = parse(text)
      } catch (e) {
        if (text.trim().startsWith('{')) {
          const obj = JSON.parse(text)
          if (!Array.isArray(obj.array)) throw Error('Trường array trong JSON phải là một mảng.')
          a = parse(JSON.stringify(obj.array))
        } else throw e
      }
      if (revision === fileRevision) setArray(a)
    } catch (e) {
      showError(e.message)
    } finally {
      $('file').value = ''
    }
  }
  function render(d) {
    last = d
    $('winnerName').textContent = labels[d.algorithm]
    $('winnerScore').textContent = `${pct(d.confidence)} · Điểm Softmax cao nhất`
    $('bars').replaceChildren()
    for (const [key, name] of Object.entries(labels)) {
      const v = d.probabilities[key] * 100
      const box = document.createElement('div')
      box.className = 'prob'
      const title = document.createElement('div')
      title.className = 'row spaced'
      const a = document.createElement('span'),
        b = document.createElement('span')
      a.textContent = name
      b.textContent = pct(v / 100)
      title.append(a, b)
      const track = document.createElement('div')
      track.className = 'track'
      track.setAttribute('role', 'progressbar')
      track.setAttribute('aria-label', name)
      track.setAttribute('aria-valuenow', v.toFixed(2))
      track.setAttribute('aria-valuemin', '0')
      track.setAttribute('aria-valuemax', '100')
      const fill = document.createElement('div')
      fill.className = 'fill' + (key === d.algorithm ? ' best' : '')
      fill.style.width = v + '%'
      fill.style.background = colors[keys.indexOf(key)]
      track.append(fill)
      box.append(title, track)
      $('bars').append(box)
    }
    $('resultSize').textContent = numberFormat.format(d.array_size)
    $('resultTime').textContent = num(d.inference_ms, 3) + ' ms'
    $('warnings').hidden = !d.warnings.length
    $('warnings').textContent = d.warnings.join(' ')
    $('featureRows').replaceChildren()
    for (const [k, v] of Object.entries(d.features)) {
      let tr = document.createElement('tr')
      for (const txt of [k, descriptions[k] || k, numberFormat.format(v)]) {
        let td = document.createElement('td')
        td.textContent = txt
        tr.append(td)
      }
      $('featureRows').append(tr)
    }
    $('empty').hidden = true
    $('result').hidden = false
    $('featurePanel').hidden = false
  }
  async function predict() {
    if (busy) return
    showError('')
    let a
    try {
      a = parse($('array').value)
    } catch (e) {
      showError(e.message)
      return
    }
    let body = JSON.stringify({ array: a })
    if (new TextEncoder().encode(body).length > 3000000) {
      showError('Dữ liệu vượt giới hạn 3 MB.')
      return
    }
    const myRevision = revision
    const control = new AbortController()
    const timeout = setTimeout(() => control.abort(), 35000)
    busy = true
    last = null
    $('result').hidden = true
    $('empty').hidden = false
    $('featurePanel').hidden = true
    $('predict').disabled = true
    $('predict').textContent = 'Đang phân tích…'
    try {
      const r = await fetch('/api/predict', {
        method: 'POST',
        signal: control.signal,
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      let d
      try {
        d = await r.json()
      } catch {
        throw Error('Máy chủ trả về phản hồi không hợp lệ (HTTP ' + r.status + ').')
      }
      if (!r.ok) throw Error(d.error || 'Không thể dự đoán.')
      if (myRevision === revision) {
        render(d)
        if (window.innerWidth < 880 && !$('predictPage').hidden) $('results').scrollIntoView({ block: 'start' })
      }
    } catch (e) {
      if (myRevision === revision)
        showError(
          e.name === 'AbortError'
            ? 'API phản hồi quá lâu. Hãy thử lại.'
            : e instanceof TypeError
              ? 'Không kết nối được API. Kiểm tra mạng và thử lại.'
              : e.message,
        )
    } finally {
      clearTimeout(timeout)
      busy = false
      $('predict').disabled = false
      $('predict').textContent = 'Dự đoán thuật toán →'
    }
  }
  $('predict').onclick = predict
  document.addEventListener('keydown', (e) => {
    if (!$('predictPage').hidden && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      predict()
    }
  })
  $('copy').onclick = async () => {
    if (!last) return
    let text = `Smart Sort — ${labels[last.algorithm]}\n${Object.entries(last.probabilities)
      .map(([k, v]) => `${labels[k]}: ${(v * 100).toFixed(2)}%`)
      .join('\n')}`
    try {
      await navigator.clipboard.writeText(text)
      $('copyStatus').textContent = 'Đã sao chép'
    } catch {
      $('copyStatus').textContent = 'Hãy dùng nút tải JSON để lưu kết quả.'
    }
  }
  $('download').onclick = () => {
    if (!last) return
    let u = URL.createObjectURL(new Blob([JSON.stringify(last, null, 2)], { type: 'application/json' })),
      a = document.createElement('a')
    a.href = u
    a.download = 'smart-sort-result.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  preview()
  fetch('/api/health')
    .then((r) => {
      if (!r.ok) throw Error()
      return r.json()
    })
    .then((d) => {
      if (d.status !== 'ok') throw Error()
      $('statusDot').classList.add('ok')
      $('statusText').textContent = 'Model A sẵn sàng'
    })
    .catch(() => ($('statusText').textContent = 'Chưa kết nối API'))
})()
