// Phần tính ngày, không đụng tới giao diện. Ngày luôn là chuỗi "YYYY-MM-DD" theo giờ máy.
const Dates = (() => {
  const UNITS = { day: 'ngày', week: 'tuần', month: 'tháng', year: 'năm' };
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const keyOf = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  // Tính bằng UTC để đổi giờ mùa hè không làm lệch ngày.
  const parts = key => key.split('-').map(Number);
  const utc = key => { const [y, m, d] = parts(key); return Date.UTC(y, m - 1, d); };
  const fromUtc = ms => new Date(ms).toISOString().slice(0, 10);
  const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / DAY);
  const isDate = key => typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(utc(key)) && fromUtc(utc(key)) === key;

  function addPeriod(key, n, unit) {
    if (unit === 'day' || unit === 'week') return fromUtc(utc(key) + n * (unit === 'week' ? 7 : 1) * DAY);
    const [y, m, d] = parts(key);
    const month = m - 1 + n * (unit === 'year' ? 12 : 1);
    const lastDay = new Date(Date.UTC(y, month + 1, 0)).getUTCDate(); // 31/1 + 1 tháng = 28/2
    return fromUtc(Date.UTC(y, month, Math.min(d, lastDay)));
  }

  // `left` âm là quá hạn. Việc không hẹn kỳ (every = null) chỉ có `since`.
  function statusOf(item, today) {
    const since = daysBetween(item.last, today);
    if (!item.every) return { since, due: null, left: null, ratio: null };
    const due = addPeriod(item.last, item.every, item.unit);
    const ratio = Math.min(1, Math.max(0, since / daysBetween(item.last, due)));
    return { since, due, left: daysBetween(today, due), ratio };
  }

  // Mức gấp. "Sắp tới" là khi còn 1/4 chu kỳ, nhiều nhất 14 ngày: đủ để đặt lịch mà việc hằng tuần không báo quá sớm.
  function levelOf(item, today) {
    const { left, due } = statusOf(item, today);
    if (left === null) return 'none';
    if (left <= 0) return 'due';
    return left <= Math.min(14, daysBetween(item.last, due) / 4) ? 'soon' : 'later';
  }

  function sortItems(items, today) {
    const rank = item => {
      const s = statusOf(item, today);
      return s.left === null ? [1, -s.since] : [0, s.left];
    };
    return [...items].sort((a, b) => {
      const [x, y] = [rank(a), rank(b)];
      return x[0] - y[0] || x[1] - y[1];
    });
  }

  // Số ngày viết gọn để đọc nhanh: [59, 'ngày'], [2, 'tháng'], [2, 'năm'].
  function spanOf(days) {
    if (days < 60) return [days, 'ngày'];
    const months = Math.round(days / 30.44);
    return months < 24 ? [months, 'tháng'] : [Math.round(days / 365.25), 'năm'];
  }

  // Khoảng cách tới hạn, đọc là hiểu ngay. Việc không hẹn kỳ thì là thời gian đã qua.
  function gapText(item, today) {
    const { since, left } = statusOf(item, today);
    const span = days => spanOf(days).join(' ');
    if (left === null) return since > 0 ? span(since) : 'dưới 1 ngày';
    if (left === 0) return 'Hôm nay';
    return left < 0 ? `Quá ${span(-left)}` : `Còn ${span(left)}`;
  }

  function periodText({ every, unit }) {
    if (!every) return '';
    return `mỗi ${every === 1 ? '' : `${every} `}${UNITS[unit]}`;
  }

  function headline(items, today) {
    const list = sortItems(items, today).map(item => ({ item, left: statusOf(item, today).left }));
    const due = list.filter(x => x.left !== null && x.left <= 0).length;
    const next = list.find(x => x.left > 0);
    return [
      due ? `${due} việc tới hạn` : 'Chưa có gì tới hạn',
      next ? `Tiếp theo: ${next.item.name}, còn ${spanOf(next.left).join(' ')}.` : '',
    ];
  }

  // Cửa kiểm tra chung cho dữ liệu đã lưu và tệp sao lưu. Không phải dữ liệu của tool thì trả null.
  function clean(raw) {
    if (!Array.isArray(raw?.items)) return null;
    return raw.items
      .filter(x => x && typeof x.name === 'string' && x.name.trim() && isDate(x.last))
      .map((x, i) => ({
        id: i + 1,
        name: x.name.trim(),
        last: x.last,
        every: Number.isInteger(x.every) && x.every > 0 && x.every < 1000 ? x.every : null,
        unit: Object.hasOwn(UNITS, x.unit) ? x.unit : 'month',
      }));
  }

  return { keyOf, addPeriod, daysBetween, statusOf, levelOf, sortItems, spanOf, gapText, periodText, headline, clean };
})();

if (typeof module !== 'undefined') module.exports = Dates;
