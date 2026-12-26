// Ghi mã phiên bản (theo nội dung tệp) vào index.html. Chạy: npm run version
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const hash = file => createHash('sha256').update(read(file)).digest('hex').slice(0, 8);
const stamp = html => html.replace(/"(style\.css|dates\.js|app\.js)(\?v=\w*)?"/g, (_, file) => `"${file}?v=${hash(file)}"`);

if (require.main === module) fs.writeFileSync(path.join(__dirname, 'index.html'), stamp(read('index.html')));
module.exports = { stamp };
