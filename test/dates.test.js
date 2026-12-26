const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../dates.js');

const item = (last, every, unit, name = 'Việc') => ({ id: name, name, last, every, unit });

test('addPeriod: cộng ngày, tuần, tháng, năm', () => {
  assert.equal(D.addPeriod('2026-12-26', 10, 'day'), '2027-01-05');
  assert.equal(D.addPeriod('2026-12-26', 2, 'week'), '2027-01-09');
  assert.equal(D.addPeriod('2026-12-26', 3, 'month'), '2027-03-26');
  assert.equal(D.addPeriod('2026-12-26', 1, 'year'), '2027-12-26');
});

test('addPeriod: ngày cuối tháng không tràn sang tháng sau', () => {
  assert.equal(D.addPeriod('2027-01-31', 1, 'month'), '2027-02-28');
  assert.equal(D.addPeriod('2028-01-31', 1, 'month'), '2028-02-29');
  assert.equal(D.addPeriod('2028-02-29', 1, 'year'), '2029-02-28');
  assert.equal(D.addPeriod('2026-10-31', 13, 'month'), '2027-11-30');
});

test('addPeriod: lùi ngày cho các nút chọn nhanh', () => {
  assert.equal(D.addPeriod('2026-12-26', -1, 'day'), '2026-12-25');
  assert.equal(D.addPeriod('2027-01-03', -1, 'week'), '2026-12-27');
  assert.equal(D.addPeriod('2027-01-15', -1, 'month'), '2026-12-15');
  assert.equal(D.addPeriod('2027-03-31', -1, 'month'), '2027-02-28');
});

test('daysBetween: đếm ngày qua năm mới và năm nhuận', () => {
  assert.equal(D.daysBetween('2026-12-26', '2027-01-01'), 6);
  assert.equal(D.daysBetween('2028-02-28', '2028-03-01'), 2);
  assert.equal(D.daysBetween('2026-12-26', '2026-12-20'), -6);
});

test('keyOf: lấy ngày theo giờ máy', () => {
  assert.equal(D.keyOf(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('statusOf: còn bao nhiêu ngày và đã qua bao nhiêu phần của kỳ', () => {
  const s = D.statusOf(item('2026-12-16', 20, 'day'), '2026-12-26');
  assert.deepEqual(s, { since: 10, due: '2027-01-05', left: 10, ratio: 0.5 });
});

test('statusOf: quá hạn thì số ngày còn lại âm, thanh đầy', () => {
  const s = D.statusOf(item('2026-12-01', 1, 'week'), '2026-12-26');
  assert.equal(s.left, -18);
  assert.equal(s.ratio, 1);
});

test('statusOf: việc không hẹn kỳ chỉ có số ngày đã qua', () => {
  assert.deepEqual(D.statusOf(item('2026-12-16', null, 'month'), '2026-12-26'), { since: 10, due: null, left: null, ratio: null });
});

test('sortItems: gấp nhất lên đầu, việc không hẹn kỳ xuống cuối và lâu nhất trước', () => {
  const list = [
    item('2026-12-20', null, 'day', 'mới nhớ'),
    item('2026-12-20', 1, 'month', 'còn lâu'),
    item('2026-01-01', null, 'day', 'nhớ lâu'),
    item('2026-12-01', 1, 'week', 'quá hạn'),
    item('2026-12-20', 1, 'week', 'sắp tới'),
  ];
  assert.deepEqual(D.sortItems(list, '2026-12-26').map(x => x.name), ['quá hạn', 'sắp tới', 'còn lâu', 'nhớ lâu', 'mới nhớ']);
  assert.equal(list[0].name, 'mới nhớ'); // không đổi danh sách gốc
});

test('spanOf: ngày, rồi tháng, rồi năm', () => {
  assert.deepEqual(D.spanOf(1), [1, 'ngày']);
  assert.deepEqual(D.spanOf(59), [59, 'ngày']);
  assert.deepEqual(D.spanOf(60), [2, 'tháng']);
  assert.deepEqual(D.spanOf(180), [6, 'tháng']);
  assert.deepEqual(D.spanOf(365), [12, 'tháng']);
  assert.deepEqual(D.spanOf(730), [2, 'năm']);
});

test('gapText: quá, đúng ngày, còn, và đã qua bao lâu', () => {
  const today = '2026-12-26';
  assert.equal(D.gapText(item('2026-12-01', 1, 'week'), today), 'Quá 18 ngày');
  assert.equal(D.gapText(item('2026-12-19', 1, 'week'), today), 'Hôm nay');
  assert.equal(D.gapText(item('2026-12-20', 1, 'week'), today), 'Còn 1 ngày');
  assert.equal(D.gapText(item('2026-12-26', 6, 'month'), today), 'Còn 6 tháng');
  // Không hẹn kỳ thì chỉ có thời gian đã qua.
  assert.equal(D.gapText(item('2026-06-09', null, 'month'), today), '7 tháng');
  assert.equal(D.gapText(item('2026-12-26', null, 'month'), today), 'dưới 1 ngày');
});

test('headline: đếm việc tới hạn và nêu việc kế tiếp', () => {
  const today = '2026-12-26';
  const over = item('2026-12-01', 1, 'week', 'Thay nhớt');
  const exact = item('2026-12-19', 1, 'week', 'Cắt tóc');
  const next = item('2026-12-20', 1, 'week', 'Tưới cây');
  const tomorrow = item('2026-12-20', 7, 'day', 'Tưới cây');
  assert.deepEqual(D.headline([over, exact, next], today), ['2 việc tới hạn', 'Tiếp theo: Tưới cây, còn 1 ngày.']);
  assert.deepEqual(D.headline([tomorrow], today), ['Chưa có gì tới hạn', 'Tiếp theo: Tưới cây, còn 1 ngày.']);
  assert.deepEqual(D.headline([over], today), ['1 việc tới hạn', '']);
  assert.deepEqual(D.headline([item('2026-12-20', null, 'day')], today), ['Chưa có gì tới hạn', '']);
});

test('periodText: lời cho kỳ lặp', () => {
  assert.equal(D.periodText(item('2026-12-20', 3, 'month')), 'mỗi 3 tháng');
  assert.equal(D.periodText(item('2026-12-20', 1, 'year')), 'mỗi năm');
  assert.equal(D.periodText(item('2026-12-20', null, 'year')), '');
});

test('clean: giữ việc hợp lệ, bỏ việc hỏng, đánh số lại', () => {
  const raw = { version: 1, items: [
    { id: 9, name: '  Thay nhớt ', last: '2026-12-01', every: 2, unit: 'month' },
    { name: '', last: '2026-12-01', every: 2, unit: 'month' },
    { name: 'Ngày sai', last: '2026-02-30', every: 2, unit: 'month' },
    { name: 'Kỳ sai', last: '2026-12-01', every: -5, unit: 'thế kỷ' },
    null,
  ] };
  assert.deepEqual(D.clean(raw), [
    { id: 1, name: 'Thay nhớt', last: '2026-12-01', every: 2, unit: 'month' },
    { id: 2, name: 'Kỳ sai', last: '2026-12-01', every: null, unit: 'month' },
  ]);
});

test('clean: không phải dữ liệu của tool thì trả null', () => {
  for (const bad of [null, 5, 'x', [], {}, { items: 'x' }]) assert.equal(D.clean(bad), null);
});

test('levelOf: tới hạn, sắp tới, còn lâu, chỉ nhớ ngày', () => {
  const today = '2026-12-26';
  assert.equal(D.levelOf(item('2026-12-19', 1, 'week'), today), 'due');
  assert.equal(D.levelOf(item('2026-12-01', 1, 'week'), today), 'due');
  assert.equal(D.levelOf(item('2026-12-20', null, 'week'), today), 'none');
  // Sắp tới = còn 1/4 chu kỳ, nhiều nhất 14 ngày.
  assert.equal(D.levelOf(item('2026-12-15', 2, 'week'), today), 'soon'); // còn 3 ngày
  assert.equal(D.levelOf(item('2026-12-16', 2, 'week'), today), 'later'); // còn 4 ngày
  assert.equal(D.levelOf(item('2026-01-09', 1, 'year'), today), 'soon'); // còn 14 ngày
  assert.equal(D.levelOf(item('2026-01-10', 1, 'year'), today), 'later'); // còn 15 ngày
});
