// Trình duyệt giữ tệp cũ tới 10 phút, nên index.html gọi từng tệp kèm mã theo nội dung (?v=...).
// Test này đỏ thì chạy: npm run version
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stamp } = require('../version.js');

test('index.html gọi đúng phiên bản hiện tại của style.css, dates.js, app.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal((html.match(/\?v=[0-9a-f]{8}"/g) || []).length, 3);
  assert.equal(html, stamp(html));
});
