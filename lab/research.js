'use strict'
const phases = [
  ['Tạo dữ liệu', 1, 2, 'database'],
  ['Phân tích đặc trưng', 3, 7, 'chart'],
  ['Chuẩn bị dữ liệu', 8, 10, 'layers'],
  ['Mô hình và đánh giá', 11, 14, 'net'],
]
const steps = [
  null,
  [
    'Sinh mảng và gán nhãn',
    'Tạo các mảng có kích thước, thứ tự và mức độ lặp khác nhau. Đo thời gian chạy của ba thuật toán trên cùng dữ liệu để xác định nhãn cho mỗi mảng.',
  ],
  [
    'Trích xuất đặc trưng',
    'Mỗi mảng trở thành một hàng dữ liệu. Bộ A mô tả mảng bằng 20 giá trị số, kèm cột label ghi thuật toán được chọn khi đo thời gian.',
  ],
  [
    'Thống kê từng cột',
    'Khảo sát phân phối của từng đặc trưng trên 15.000 mẫu. Chọn một cột để xem các phân vị, độ phân tán, độ lệch và những giá trị bất thường.',
  ],
  [
    'Tương quan giữa các cột',
    'Pearson đo tương quan tuyến tính. Spearman đo quan hệ đơn điệu dựa trên thứ hạng. Độ chênh giữa hai hệ số giúp xác định các cặp cần xem kỹ hơn.',
  ],
  [
    'Đa cộng tuyến VIF',
    'Hồi quy thứ hạng của từng đặc trưng theo các cột còn lại. Ở mỗi vòng, loại cột có VIF lớn nhất nếu vượt ngưỡng rồi tính lại trên tập còn lại.',
  ],
  [
    'Liên hệ với nhãn',
    'Kiểm định Kruskal–Wallis so sánh phân phối thứ hạng của mỗi cột giữa ba nhóm thuật toán. Hiệu chỉnh FDR cho các kiểm định đồng thời và xem η² để đánh giá độ lớn khác biệt.',
  ],
  [
    'Tổng hợp và điều chỉnh',
    'Đối chiếu tương quan, VIF và mức liên hệ với nhãn. Từ đó hình thành các nhóm đặc trưng để kiểm chứng bằng kết quả mô hình trên cùng tập validation.',
  ],
  [
    'Bốn bộ đặc trưng',
    'A, B, C và D dùng cùng 15.000 mẫu và cùng nhãn theo từng hàng. Các bộ chỉ khác danh sách cột đầu vào.',
  ],
  [
    'Chuẩn hóa Z-score',
    'Với mỗi cột của bộ A, trừ trung bình rồi chia cho độ lệch chuẩn. Chỉ 10.500 hàng train tham gia tính hai tham số này. Validation, test và mảng nhập mới dùng lại cùng bộ tham số.',
  ],
  [
    'Chia train, valid, test',
    'Tách 70% mẫu để huấn luyện, 15% để chọn mô hình và 15% để kiểm thử. Tỷ lệ ba nhãn được duy trì gần như nhau trong từng tập.',
  ],
  [
    'Huấn luyện và xác thực',
    'Mô hình cập nhật trọng số trên tập train. Sau mỗi epoch, theo dõi cross-entropy và độ chính xác trên tập validation để chọn bộ trọng số.',
  ],
  [
    'Kiểm thử Model A',
    'Dùng trọng số đã chọn và scaler của tập train để dự đoán 2.250 mẫu test. Mỗi hàng trong ma trận là nhãn thực tế, mỗi cột là nhãn dự đoán.',
  ],
  [
    'Kiến trúc mạng MLP',
    'So sánh ba cấu hình có cùng hai tầng ẩn ReLU. Các cấu hình đều nhận 20 đầu vào của bộ A và cho ba điểm Softmax, tương ứng với ba thuật toán.',
  ],
  [
    'Đánh giá và lựa chọn',
    'Dùng validation để so sánh các ứng viên trên cùng cách chia dữ liệu. Sau khi chốt cấu hình, dùng test để báo cáo khả năng phân loại trên mẫu chưa dùng để cập nhật trọng số.',
  ],
]
const features = {
  n: ['Số phần tử của mảng', 'Độ dài mảng'],
  log_size: ['Logarit tự nhiên của kích thước', 'ln(n)'],
  max_inc: ['Đoạn tăng nghiêm ngặt dài nhất', 'Số phần tử liên tiếp thỏa aᵢ < aᵢ₊₁'],
  max_dec: ['Đoạn giảm nghiêm ngặt dài nhất', 'Số phần tử liên tiếp thỏa aᵢ > aᵢ₊₁'],
  max_non_inc: ['Đoạn không tăng dài nhất', 'Số phần tử liên tiếp thỏa aᵢ ≥ aᵢ₊₁'],
  max_non_dec: ['Đoạn không giảm dài nhất', 'Số phần tử liên tiếp thỏa aᵢ ≤ aᵢ₊₁'],
  inc_ratio: ['Tỷ lệ đoạn tăng dài nhất', 'max_inc / n'],
  dec_ratio: ['Tỷ lệ đoạn giảm dài nhất', 'max_dec / n'],
  non_inc_ratio: ['Tỷ lệ đoạn không tăng dài nhất', 'max_non_inc / n'],
  non_dec_ratio: ['Tỷ lệ đoạn không giảm dài nhất', 'max_non_dec / n'],
  adj_inc: ['Số cặp liền kề tăng', 'Đếm cặp aᵢ < aᵢ₊₁'],
  adj_dec: ['Số cặp liền kề giảm', 'Đếm cặp aᵢ > aᵢ₊₁'],
  adj_inc_ratio: ['Tỷ lệ cặp liền kề tăng', 'adj_inc / (n − 1)'],
  adj_dec_ratio: ['Tỷ lệ cặp liền kề giảm', 'adj_dec / (n − 1)'],
  unique_count: ['Số giá trị phân biệt', 'Đếm mỗi giá trị khác nhau một lần'],
  unique_ratio: ['Tỷ lệ giá trị phân biệt', 'unique_count / n'],
  singleton_count: ['Số giá trị chỉ xuất hiện một lần', 'Đếm giá trị có tần số bằng 1'],
  singleton_ratio: ['Tỷ lệ giá trị xuất hiện một lần', 'singleton_count / n'],
  entropy: ['Entropy Shannon (bit)', 'H = −Σ pᵢ log₂(pᵢ), với pᵢ là tần suất tương đối'],
  normalized_entropy: ['Entropy chuẩn hóa', 'H / log₂(unique_count), bằng 0 nếu chỉ có một giá trị'],
}
const feaName = (k) => `<a class="feature" href="#quy-trinh/3/${k}" title="${features[k][0]}">${k}</a>`
const fileGroup = (key) => {
  if (key.startsWith('correlation/')) return 4
  if (key.startsWith('VIF/')) return 5
  if (key.startsWith('feature_relevance/'))
    return key.includes('/01_') ? 1 : parseInt(key.split('/')[1]) >= 5 ? 7 : 6
  if (key.startsWith('standardization_A/')) return 9
  if (key.startsWith('training_A/test/')) return 12
  return 11
}
function sources(n) {
  const files = Object.keys(report.csv).filter((file) => fileGroup(file) === n)
  const binary = Object.keys(report.npy).filter((file) => fileGroup(file) === n)
  if (!files.length) return ''
  return `<details class="panel block sources"><summary>${icon('table')} Bảng số liệu gốc (${files.length})</summary>
  ${[...files, ...binary]
    .map(
      (file) => `<div class="fileitem"><code>${file.split('/').pop()}</code><div class="flex">
    ${file.endsWith('.csv') ? `<button data-csv="${file}" class="textbtn">Xem bảng</button>` : ''}
    ${ib('download', 'Tải ' + file.split('/').pop(), `data-savefile="${file}"`)}</div></div>`,
    )
    .join('')}</details>`
}
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-savefile],[data-csv]')
  if (!target) return
  const { savefile, csv } = target.dataset
  if (csv) {
    const [header, ...rows] = csvRows(csv)
    const val = (v) =>
      v === 'inf' ? '∞' : Number.isFinite(+v) && v !== '' && Math.abs(+v) >= 1e-5 ? num(+v, 6) : esc(v)
    modal(
      esc(csv.split('/').pop()),
      `<p class="meta">${rows.length} hàng · ${header.length} cột · Tệp tải về giữ nguyên độ chính xác.</p>` +
        (rows.length
          ? table(
              header.map((h) => esc(h || 'Nhãn')),
              rows.map((r) => r.map(val)),
              'srctable',
            )
          : '<p>Không có hàng nào thỏa điều kiện.</p>'),
      ib('download', 'Tải CSV', `data-savefile="${csv}"`),
    )
  } else if (savefile.endsWith('csv')) {
    saveFile(savefile.split('/').pop(), report.csv[savefile])
  } else {
    saveFile(
      savefile.split('/').pop(),
      Uint8Array.from(atob(report.npy[savefile]), (c) => c.charCodeAt(0)),
      'application/octet-stream',
    )
  }
})
function inlineChart(n, key) {
  const list = charts.filter((c) => c.step === n)
  const chosen = list.find((c) => c.id === key) || list[0]
  const i = list.indexOf(chosen)
  return `<section class="panel block stagegraph">
    <div class="sectionhead"><h2>${[3, 9].includes(n) ? 'Biểu đồ theo cột' : list.length === 1 ? chosen.title : 'Biểu đồ gốc'}</h2>
    <div class="flex">${
      list.length > 1
        ? `<select id="chartSelect" aria-label="Chọn biểu đồ của bước">${opt(
            list.map((c) => [c.id, c.feature || c.title]),
            chosen.id,
          )}</select>
    ${ib('prev', 'Biểu đồ trước', `data-pick="${list[(i + list.length - 1) % list.length].id}"`)}
    ${ib('next', 'Biểu đồ sau', `data-pick="${list[(i + 1) % list.length].id}"`)}`
        : ''
    }
    ${ib('expand', 'Phóng to biểu đồ', `data-chart="${chosen.id}" data-context="${n}"`)}</div></div>
    <button class="inlinegraph" aria-label="Mở toàn màn hình, ${chosen.title}" data-chart="${chosen.id}" data-context="${n}">
      <img src="/lab/${chosen.path}" loading="lazy" width="${chosen.w}" height="${chosen.h}" alt="${chosen.title}">
      <span>${icon('expand', 16)} Phóng to</span>
    </button>
    <div class="figdesc"><p>${chosen.note}</p><a class="link" href="/lab/${chosen.path}" download>${icon('download', 16)}PNG gốc</a></div></section>`
}
function compareSets() {
  return block(
    'Các cột được giữ lại',
    table(
      [
        'Đặc trưng',
        ...Object.entries(report.sets).map(
          ([k, v]) => `<a class="link" href="#du-lieu/${k}">Bộ ${k} (${v.length})</a>`,
        ),
      ],
      report.sets.A.map((key) => [
        feaName(key),
        ...Object.values(report.sets).map((list) =>
          list.includes(key)
            ? `<span class="tick" aria-label="Giữ">${icon('check', 16)}</span>`
            : '<span class="muted">—</span>',
        ),
      ]),
      'compare',
    ),
    link('#du-lieu', 'Mở bảng dữ liệu'),
  )
}
function featureTable(cols) {
  return table(
    ['Cột dữ liệu', 'Ý nghĩa', 'Cách tính', 'Biểu đồ'],
    cols.map((k) => [
      feaName(k),
      ...features[k],
      `<button class="textbtn" data-chart="dp_${k}">${icon('chart', 16)} Phân phối</button>`,
    ]),
    'dictionary',
  )
}
function relate() {
  const eta = records('feature_relevance/02_kruskal_wallis.csv')
  const med = records('feature_relevance/04_trung_vi_goc.csv')
  return (
    block(
      'Mức độ liên hệ theo η²',
      `<p>20 cột đều có p sau hiệu chỉnh FDR dưới 0,05. Trong đó 11 cột có mức ảnh hưởng lớn, 8 cột ở mức vừa và một cột có η² dưới 0,01.</p>` +
        table(
          ['Đặc trưng', 'η²', 'Mức độ', 'H', 'p sau FDR'],
          eta.map((row) => [
            feaName(row.dac_trung),
            `<span class="effect"><i style="width:${+row.eta_squared * 100}%"></i><b>${num(+row.eta_squared, 5)}</b></span>`,
            { Lon: 'Lớn', Vua: 'Vừa', Khong: 'Rất nhỏ' }[row.muc],
            num(+row.H, 2),
            +row.p_FDR === 0 ? '≈ 0' : Number(row.p_FDR).toExponential(2),
          ]),
          'tight',
        ) +
        `<p class="meta">Dấu ≈ 0 chỉ giá trị quá nhỏ được ghi thành 0 trong CSV. η² phản ánh khác biệt giữa nhóm. Không thể suy ra quan hệ nhân quả hoặc mức tăng accuracy từ chỉ số này.</p>`,
    ) +
    block(
      'Trung vị theo thuật toán',
      table(
        ['Đặc trưng', ...names],
        med.map((r) => [feaName(r.dac_trung), ...keys.map((k) => num(+r[k], 5))]),
        'tight',
      ),
    )
  )
}
function scoreTable() {
  const rows = records('training_A/test/classification_report.csv')
  const avg = records('training_A/test/classification_summary.csv')
  return table(
    ['Nhãn', 'Precision', 'Recall', 'F1-score', 'Số mẫu'],
    [...rows, ...avg].map((r) => [
      r.label || r.metric,
      pct(+r.precision),
      pct(+r.recall),
      pct(+r.f1_score),
      num(+r.support),
    ]),
  )
}
function matrix(percent = false) {
  return table(
    ['Thực tế ↓ / Dự đoán →', ...names],
    report.matrix.map((row, i) => [
      names[i],
      ...row.map(
        (v, j) =>
          `<a class="cmcell ${i === j ? 'diag' : ''}" href="#du-lieu/A/test/${keys[i]}/${keys[j]}" title="Xem ${v} mẫu">${percent ? pct(v / dotCount(row)) : num(v)}</a>`,
      ),
    ]),
    'matrix',
  )
}
function splitCard() {
  const rows = Object.entries(report.splits).map(([name, d]) => [name, d.counts])
  return block(
    'Phân tầng theo nhãn',
    `<div class="splitbar">${rows.map(([name, arr], j) => `<span style="width:${(dotCount(arr) / total) * 100}%;--clr:${colors[j]}">${pct(dotCount(arr) / total, 0)}</span>`).join('')}</div>` +
      table(
        ['Tập', ...names, 'Tổng số', 'Tỷ lệ'],
        [...rows, ['Tổng', allCounts]].map(([name, r], j) => [
          j === 3 ? '<b>Tổng</b>' : `<a href="#du-lieu/A/${name}" class="link">${dot(j)}${name}</a>`,
          ...r.map((v) => num(v)),
          `<b>${num(dotCount(r))}</b>`,
          pct(dotCount(r) / total, 0),
        ]),
      ) +
      `<p class="meta">Chọn tên tập để xem đúng các hàng trong CSV của bộ A. B, C và D có cùng số mẫu và thứ tự nhãn.</p>`,
    link('#du-lieu', 'Xem dữ liệu'),
  )
}
function archPanel(width = 64) {
  const layers = [20, width, width / 2, 3]
  const count = layers.slice(1).map((n, i) => (layers[i] + 1) * n)
  return (
    `<div class="modelvisual">${network(width)}</div><div class="sectionhead subhead"><h3>${layers.join(' → ')}</h3><span class="badge ${width === 64 ? '' : 'gray'}">${width === 64 ? 'Đang sử dụng' : 'Cấu hình đề xuất'}</span></div>` +
    table(
      ['Tầng', 'Trọng số', 'Bias', 'Kích hoạt', 'Tham số'],
      count.map((c, i) => [
        i === 2 ? 'Đầu ra' : 'Ẩn ' + (i + 1),
        layers[i] + ' × ' + layers[i + 1],
        layers[i + 1],
        i === 2 ? 'Softmax' : 'ReLU',
        num(c),
      ]),
    ) +
    `<p>Tổng cộng <b>${num(dotCount(count))} tham số</b>. Mỗi tầng học một ma trận trọng số và một vector bias. Số chấm trong sơ đồ được rút gọn để dễ đọc.</p>`
  )
}
function stepBody(n, g) {
  const k = g?.feature
  switch (n) {
    case 1:
      return (
        block(
          'Từ mảng ứng viên đến nhãn',
          `<div class="story">${[
            [
              'Sinh mảng',
              'Biến thiên kích thước và cấu trúc, từ tăng hoặc giảm dần đến xen kẽ, gần có thứ tự hay chứa nhiều phần tử trùng.',
            ],
            [
              'Đo thời gian',
              'Đo Quick Sort, Shell Sort và Tim Sort trên các bản sao của cùng một mảng. Kết quả đo xác định thuật toán nhanh nhất trong điều kiện thử nghiệm.',
            ],
            [
              'Chọn mẫu với MILP',
              'Dùng quy hoạch tuyến tính nguyên hỗn hợp (MILP) để chọn các mảng theo mục tiêu phân bố nhãn và độ phủ các trường hợp. Nhãn của mẫu được giữ theo kết quả đo.',
            ],
          ]
            .map(([title, desc], i) => `<div><b>0${i + 1}</b><div><h3>${title}</h3><p>${desc}</p></div></div>`)
            .join('')}</div>` +
            mini([
              ['Mẫu có nhãn', num(total)],
              ['Kích thước nhỏ nhất', num(report.stats.n.min)],
              ['Kích thước lớn nhất', num(report.stats.n.max)],
            ]),
        ) +
        inlineChart(n, g.id) +
        info(
          'Bảng đặc trưng lưu kết quả gán nhãn. Mảng thô, thời gian từng lần chạy và nhật ký bộ giải chưa có trong tài nguyên này.',
        )
      )
    case 2:
      return block(
        'Từ điển 20 đặc trưng',
        `<p>Ví dụ với mảng <code>[1, 2, 2, 5]</code>, đoạn tăng nghiêm ngặt dài nhất có 2 phần tử, còn đoạn không giảm dài nhất có 4 phần tử. Giá trị 2 lặp lại nên chỉ 1 và 5 là singleton.</p>` +
          featureTable(report.sets.A) +
          `<p class="meta"><b>label</b> là biến mục tiêu với ba giá trị quick_sort, shell_sort và tim_sort. Cột này được tách ra khi đưa 20 đặc trưng vào mạng.</p>`,
        link('#du-lieu', 'Xem các hàng'),
      )
    case 3: {
      const s = report.stats[k]
      return (
        inlineChart(n, g.id) +
        block(
          k,
          `<p>${features[k][0]} · ${features[k][1]}</p>` +
            mini([
              ['Trung bình', num(s.mean, 5)],
              ['Độ lệch chuẩn mẫu', num(s.std, 5)],
              ['Skewness', num(s.skew, 5)],
              ['Excess kurtosis', num(s.kurt, 5)],
            ]) +
            table(
              ['Nhỏ nhất', 'Q1 · 25%', 'Trung vị', 'Q3 · 75%', 'Lớn nhất'],
              [[s.min, s.q1, s.median, s.q3, s.max].map((x) => num(x, 6))],
            ) +
            `<p>Histogram và KDE cho biết giá trị tập trung ở đâu. Box plot và violin cho thấy khoảng phân vị cùng mật độ. Q–Q so sánh các phân vị với phân phối chuẩn. ECDF cho biết tỷ lệ mẫu nhỏ hơn hoặc bằng một ngưỡng.</p>`,
          link('#quy-trinh/9/' + k, 'Xem chuẩn hóa'),
        )
      )
    }
    case 4:
      return (
        block(
          'So sánh hai đặc trưng',
          `<div class="pair"><label>Cột X<select id="pairX">${options(report.sets.A, 'n')}</select></label><label>Cột Y<select id="pairY">${options(report.sets.A, 'log_size')}</select></label></div><div id="pairResult"></div>`,
        ) +
        inlineChart(n, g.id) +
        block(
          'Ba cặp có tương quan cao',
          table(
            ['Cột X', 'Cột Y', 'Pearson r', 'Spearman ρ', '|r − ρ|'],
            records('correlation/high_correlation.csv').map((r) => [
              feaName(r.feature_1),
              feaName(r.feature_2),
              num(+r.pearson),
              num(+r.spearman),
              num(+r.abs_gap),
            ]),
          ) +
            `<p>Có 61 cặp với |r − ρ| &gt; 0,1. Heatmap dùng hiệu có dấu r − ρ để phân biệt chiều chênh lệch. Với n và log_size, phép log giữ thứ tự nên ρ = 1 dù r &lt; 1.</p>`,
        )
      )
    case 5:
      return (
        block(
          'Hai ngưỡng loại cột',
          mini([
            ['Số cột ban đầu', 20],
            ['VIF ≤ 10', '11 cột'],
            ['VIF ≤ 5', '9 cột'],
          ]) +
            `<p>VIF = 1 / (1 − R²). Khi thứ hạng của một cột được giải thích hoàn toàn bằng các cột còn lại, VIF tiến tới vô cùng. Đây là trường hợp của n và log_size trước khi sàng lọc.</p>`,
          link('#quy-trinh/8', 'So sánh C và D'),
        ) +
        inlineChart(n, g.id) +
        block(
          'VIF trước và sau từng ngưỡng',
          table(
            ['Đặc trưng', 'Ban đầu', 'Ngưỡng 10', 'Ngưỡng 5'],
            records('VIF/tong_hop_dac_trung.csv')
              .filter((r) => r.feature !== 'label')
              .map((r) => [
                feaName(r.feature),
                ...[r.VIF_ban_dau, r.VIF_sau_10, r.VIF_sau_5].map((v) =>
                  !v ? 'Đã loại' : v === 'inf' ? '∞' : num(+v, 3),
                ),
              ]),
            'tight',
          ),
        )
      )
    case 6:
      return (
        inlineChart(n, g.id) +
        relate() +
        info(
          'Hai box plot “giữ” và “loại” phản ánh danh sách ở thời điểm phân tích liên hệ. Khi xem thành phần thực tế của C và D, hãy dùng tiêu đề CSV và bảng VIF tại B8.',
        )
      )
    case 7: {
      const rec = records('feature_relevance/08_de_xuat_doi_cho.csv')
      return (
        block(
          'Cách hình thành các bộ đặc trưng',
          `<div class="story">${[
            [
              'Giữ bộ A làm mốc',
              'Giữ đủ 20 cột làm đầu vào cho mô hình đang chạy. Đây là mốc so sánh khi kiểm tra tác động của việc giảm số đặc trưng.',
            ],
            [
              'Tạo biến thể B',
              'Loại log_size, singleton_count và singleton_ratio sau phân tích tương quan. Loại thêm adj_inc_ratio vì η² ≈ 0,0099 dù p sau FDR rất nhỏ.',
            ],
            [
              'Giảm đa cộng tuyến ở C và D',
              'Lọc độc lập từ 20 cột theo VIF. C giữ 11 cột, D giữ 9. Hai bộ này có thể giữ lại các cột đã loại ở B.',
            ],
          ]
            .map(
              ([title, s], i) =>
                `<div><b>${['A', 'B', 'C/D'][i]}</b><div><h3>${title}</h3><p>${s}</p></div></div>`,
            )
            .join('')}</div>`,
          link('#quy-trinh/8', 'Xem 4 bộ'),
        ) +
        block(
          'Đề xuất đổi cột cần kiểm chứng',
          table(
            ['Nguồn', 'Ứng viên thay vào', 'Cột tham chiếu', 'Spearman', 'Chênh η²'],
            rec.map((r) => [
              r.nguon,
              feaName(r.cot_ung_vien_bo),
              feaName(r.cot_tham_chieu),
              num(+r.spearman),
              num(+r.chenh_lech_eta),
            ]),
          ) +
            `<p>Bảng nêu các phương án thay thế theo báo cáo liên hệ nhãn. Mỗi phương án cần được tính lại VIF và kiểm tra trên validation trước khi áp dụng.</p>`,
        ) +
        info(
          'Bộ A có 121 hàng lặp vector 20 đặc trưng sau lần xuất hiện đầu tiên. Hai mảng khác nhau có thể cho cùng một vector. Muốn xác minh trùng mảng cần có dữ liệu gốc.',
        )
      )
    }
    case 8:
      return (
        `<div class="setgrid">${Object.entries(report.sets)
          .map(
            ([s, cols], i) =>
              `<a class="panel setcard" href="#du-lieu/${s}"><span>Bộ ${s} ${icon('outside', 16)}</span><b>${cols.length} cột</b><small>${['Đầy đủ', 'Sau phân tích', 'VIF ≤ 10', 'VIF ≤ 5'][i]}</small></a>`,
          )
          .join('')}</div>` +
        compareSets() +
        info('Mỗi bộ còn có cột label. Số cột trong bảng trên chỉ tính các đặc trưng đầu vào.')
      )
    case 9: {
      const i = report.sets.A.indexOf(k)
      return (
        inlineChart(n, g.id) +
        block(
          'Thử chuẩn hóa cột ' + k,
          mini([
            ['μ train', num(report.mean[i], 6)],
            ['σ train', num(report.std[i], 6)],
            ['Số mẫu train', '10.500'],
          ]) +
            `<div class="pair"><label>Giá trị x<input id="rawValue" type="number" step="any" value="${report.stats[k].median}"></label><label>Z-score = (x − μ) / σ<output id="zvalue"></output></label></div><p>Trên tập train, mỗi cột sau chuẩn hóa có trung bình xấp xỉ 0 và độ lệch chuẩn xấp xỉ 1. Hình dạng phân phối được giữ nguyên khi thay đổi thang đo.</p>`,
          link('#quy-trinh/3/' + k, 'Xem phân phối'),
        ) +
        info(
          'B9 trình bày phép biến đổi. Trong quá trình tính toán, cần tách train, valid và test trước khi ước lượng μ và σ. Các giá trị trên trùng khớp với scaler lưu cho Model A.',
        )
      )
    }
    case 10:
      return (
        splitCard() +
        block(
          'Vai trò của từng tập',
          `<p><b>Train</b> cung cấp dữ liệu để tính scaler và cập nhật trọng số. <b>Valid</b> giúp theo dõi lỗi, lựa chọn cấu hình và epoch. <b>Test</b> dành cho đánh giá sau khi chốt mô hình.</p>`,
        ) +
        info(
          'Các bảng EDA và Kruskal–Wallis được lập trên 15.000 hàng. Nếu dùng các phân tích này để chọn đặc trưng trong thí nghiệm mới, hãy tính lại trên train nhằm tránh để thông tin của test ảnh hưởng tới lựa chọn.',
        )
      )
    case 11:
      return (
        trainingCard() +
        block(
          'Chọn trọng số theo validation loss',
          mini([
            ['Epoch được chọn', best.epoch],
            ['Train accuracy', pct(+best.train_accuracy)],
            ['Valid accuracy', pct(+best.valid_accuracy)],
            ['Valid loss', num(+best.valid_loss, 6)],
          ]) +
            `<p>Validation loss thấp nhất ở epoch 96. Độ chính xác validation đạt đỉnh 99,24% ở epoch 56. Hai chỉ số có thể chọn những mốc khác nhau vì cross-entropy còn phản ánh mức tự tin của dự đoán.</p>`,
        ) +
        inlineChart(n, g.id)
      )
    case 12:
      return (
        block(
          'Ma trận nhầm lẫn',
          mini([
            ['Độ chính xác', pct(report.splits.test.accuracy)],
            ['Dự đoán đúng', '2.227'],
            ['Dự đoán sai', '23'],
          ]) +
            `<div id="matrixBox">${matrix()}</div><div class="figdesc"><p>Chọn một ô để xem các hàng test tương ứng.</p>${link('#du-lieu/A/test/all/miss', 'Xem 23 mẫu sai')}</div>`,
          `<div class="switch"><button data-unit="count" aria-pressed="true">Số mẫu</button><button data-unit="percent" aria-pressed="false">Tỷ lệ hàng</button></div>`,
        ) +
        block(
          'Chất lượng theo nhãn',
          scoreTable() +
            `<p>Quick Sort bị nhận nhầm thành Shell Sort 8 lần. Tim Sort có F1 cao nhất trong ba nhãn. F1 macro là trung bình F1 của ba lớp, mỗi lớp có trọng số bằng nhau.</p>`,
        ) +
        inlineChart(n, g.id)
      )
    case 13:
      return (
        block(
          'Hai tầng ẩn',
          `<div class="switch archswitch">${[64, 32, 16].map((w) => `<button data-width="${w}" aria-pressed="${w === 64}">20–${w}–${w / 2}–3</button>`).join('')}</div><div id="archBody">${archPanel()}</div>`,
        ) +
        info(
          'Chỉ cấu hình 20–64–32–3 có trọng số và lịch sử huấn luyện trong gói này. Hai cấu hình nhỏ hơn hiển thị sơ đồ và số tham số tính từ kích thước tầng.',
        )
      )
    case 14:
      return (
        block(
          'Mô hình đang sử dụng',
          `<p><strong>Model A · 20 → 64 → 32 → 3.</strong> Trọng số khớp với epoch 96 theo kết quả train và validation. Mô hình tái hiện đúng ma trận nhầm lẫn trên tập test.</p>` +
            mini([
              ['Accuracy test', pct(report.splits.test.accuracy)],
              ['F1 macro', pct(+records('training_A/test/classification_summary.csv')[0].f1_score)],
              ['Tham số', '3.523'],
            ]) +
            `<a class="btn primary" href="#du-doan">${icon('play', 16)}Thử dự đoán</a>`,
          link('#quy-trinh/12', 'Xem kiểm thử'),
        ) +
        block(
          'Kết quả thực nghiệm hiện có',
          table(
            ['Bộ', 'Kiến trúc', 'Valid loss', 'Valid accuracy', 'Test accuracy'],
            [
              [
                'A',
                '20–64–32–3',
                num(report.splits.valid.loss, 6),
                pct(report.splits.valid.accuracy),
                pct(report.splits.test.accuracy),
              ],
              ...['20–32–16–3', '20–16–8–3'].map((a) => ['A', a, 'Chưa có', '—', '—']),
              ...['B', 'C', 'D'].map((s) => [s, report.sets[s].length + ' đầu vào', 'Chưa có', '—', '—']),
            ],
          ) +
            `<p>Hiện chỉ bộ A với cấu hình lớn có đủ trọng số và báo cáo. Chưa có căn cứ để xếp hạng A so với các ứng viên còn lại. Khi bổ sung kết quả, nên so sánh validation loss, F1 macro và chi phí suy luận trên cùng điều kiện.</p>`,
        ) +
        info(
          'Accuracy đo tỷ lệ nhãn dự đoán trùng nhãn benchmark. Để đánh giá lợi ích về thời gian, cần tính cả chi phí trích xuất đặc trưng, suy luận và sắp xếp.',
        )
      )
  }
}

function showStep(raw, requested) {
  const n = Number.isInteger(+raw) && +raw >= 1 && +raw <= 14 ? +raw : 1
  const graphs = charts.filter((c) => c.step === n)
  const graph = graphs.find((c) => c.feature === requested || c.id === requested) || graphs[0]
  const arrows = `<div class="steparrows">${n > 1 ? `<a href="#quy-trinh/${n - 1}" class="iconbtn" aria-label="Bước trước">${icon('prev')}</a>` : ''}${n < 14 ? `<a href="#quy-trinh/${n + 1}" class="iconbtn" aria-label="Bước tiếp">${icon('next')}</a>` : ''}</div>`
  const menu = phases
    .map(
      ([title, a, b]) =>
        `<div class="stepgroup"><h3>${title}</h3>${Array.from({ length: b - a + 1 }, (_, j) => `<a href="#quy-trinh/${a + j}" aria-current="${n === a + j ? 'step' : 'false'}"><span>${String(a + j).padStart(2, '0')}</span>${steps[a + j][0]}</a>`).join('')}</div>`,
    )
    .join('')
  $('view').innerHTML = `<div class="research">
    <aside class="panel"><div class="sectionhead"><h2>Quy trình nghiên cứu</h2></div>${menu}</aside>
    <div class="stepcontent">
      <select id="stepPicker" aria-label="Chọn bước nghiên cứu">${opt(
        steps.slice(1).map(([t], j) => [j + 1, `B${j + 1} · ${t}`]),
        n,
      )}</select>
      <div class="stepintro"><div class="flex between"><span class="eyebrow">Bước ${String(n).padStart(2, '0')} / 14</span>${arrows}</div>
      <h1>${steps[n][0]}</h1><p>${steps[n][1]}</p></div>
      <div id="stage">${stepBody(n, graph)}</div>
      ${sources(n)}
      <div class="stepfoot">${n > 1 ? `<a href="#quy-trinh/${n - 1}" class="btn">${icon('left', 16)} Bước trước</a>` : '<span></span>'}
      <a class="btn primary" href="${n < 14 ? '#quy-trinh/' + (n + 1) : '#du-doan'}">${n < 14 ? 'B' + (n + 1) + ' · ' + steps[n + 1][0] : 'Dự đoán thuật toán'}${icon('right', 16)}</a></div>
    </div></div>`
  const active = document.querySelector('[aria-current=step]'),
    aside = active.closest('aside')
  aside.scrollTop = Math.max(0, active.offsetTop - aside.clientHeight / 2)
  $('stepPicker').onchange = (e) => (location.hash = '#quy-trinh/' + e.target.value)
  bindStep(n, graph)
}
function bindStep(n, g) {
  function pick(id) {
    const chosen = charts.find((c) => c.id === id)
    history.replaceState(null, '', '#quy-trinh/' + n + '/' + (chosen.feature || id))
    $('stage').innerHTML = stepBody(n, chosen)
    plotObserver?.disconnect()
    bindStep(n, chosen)
  }
  if ($('chartSelect')) $('chartSelect').onchange = (e) => pick(e.target.value)
  document.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => pick(b.dataset.pick)))
  if (n === 4) {
    const update = () => {
      const i = report.sets.A.indexOf($('pairX').value),
        j = report.sets.A.indexOf($('pairY').value)
      const r = report.pearson[i][j],
        rho = report.spearman[i][j]
      $('pairResult').innerHTML = mini([
        ['Pearson r', num(r, 6)],
        ['Spearman ρ', num(rho, 6)],
        ['Gap |r − ρ|', num(Math.abs(r - rho), 6)],
      ])
    }
    $('pairX').onchange = $('pairY').onchange = update
    update()
  }
  if (n === 9) {
    const i = report.sets.A.indexOf(g.feature)
    const calc = () => {
      const z = ($('rawValue').valueAsNumber - report.mean[i]) / report.std[i]
      $('zvalue').value = Number.isFinite(z) ? num(z, 7) : 'Nhập một số hữu hạn'
    }
    $('rawValue').oninput = calc
    calc()
  }
  if (n === 11) bindTraining()
  for (const [prop, id, make] of [
    ['width', 'archBody', (v) => archPanel(+v)],
    ['unit', 'matrixBox', (v) => matrix(v === 'percent')],
  ]) {
    const btns = document.querySelectorAll('[data-' + prop + ']')
    btns.forEach(
      (b) =>
        (b.onclick = () => {
          btns.forEach((a) => a.setAttribute('aria-pressed', String(a === b)))
          $(id).innerHTML = make(b.dataset[prop])
        }),
    )
  }
}
