(() => {
  const KEY = 'lastly:v1';
  const D = Dates;
  const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(node => [node.id, node]));
  const IDEAS = [
    ['Thay nhớt xe', 2, 'month'], ['Vệ sinh máy lạnh', 4, 'month'], ['Cắt tóc', 1, 'month'], ['Khám răng', 6, 'month'],
    ['Thay bàn chải', 3, 'month'], ['Giặt chăn ga', 2, 'week'], ['Khám sức khỏe', 1, 'year'],
  ];
  const AGO = [['Hôm nay', 0, 'day'], ['Hôm qua', -1, 'day'], ['Tuần trước', -1, 'week'], ['Tháng trước', -1, 'month']];
  const GROUPS = [['due', 'Tới hạn'], ['soon', 'Sắp tới'], ['later', 'Còn lâu'], ['none', 'Chỉ nhớ ngày']];
  const today = () => D.keyOf(new Date());
  const dayText = key => key.split('-').map(Number).reverse().join('/');

  let items = [];
  try { items = D.clean(JSON.parse(localStorage.getItem(KEY))) || []; } catch { /* dữ liệu hỏng hoặc bị chặn: bắt đầu trống */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ version: 1, items })); }
    catch { notify('Trình duyệt không cho lưu, đóng trang là mất dữ liệu vừa nhập.'); }
  }

  // ---- Vẽ ----
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const ICONS = {
    done: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    edit: '<path d="M4 20l1-4.2L15.8 5a1.8 1.8 0 0 1 2.6 0l.6.6a1.8 1.8 0 0 1 0 2.6L8.2 19 4 20zM14 6.8 17.2 10"/>',
  };
  function iconButton(kind, label, name) {
    const btn = el('button', `icon ${kind}`);
    btn.type = 'button';
    btn.title = label;
    btn.setAttribute('aria-label', `${label}: ${name}`);
    btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[kind]}</svg>`;
    return btn;
  }

  // Nhãn nhỏ và phần chính, ví dụ "Hạn 12/12/2026" và "Quá 14 ngày".
  function cell(className, label, value) {
    const node = el('span', `soft ${className}`);
    node.append(el('i', '', label), ' ', el('b', '', value));
    return node;
  }

  function row(item, now) {
    const s = D.statusOf(item, now);
    const li = el('li', `item is-${D.levelOf(item, now)}`);
    li.dataset.id = item.id;
    li.style.setProperty('--ratio', s.ratio ?? 0);
    const name = el('div', 'name');
    name.append(el('b', '', item.name), el('span', 'soft', D.periodText(item) || 'không hẹn kỳ'));
    li.append(name, cell('next', s.due ? `Hạn ${dayText(s.due)}` : 'Đã qua', D.gapText(item, now)));
    li.append(cell('last', 'Lần cuối', dayText(item.last)), iconButton('edit', 'Sửa', item.name), iconButton('done', 'Vừa làm xong', item.name));
    return li;
  }

  let shownDay = '';
  function render() {
    const now = shownDay = today();
    const [title, next] = D.headline(items, now);
    ui.headline.textContent = title;
    ui.headline.classList.toggle('is-due', /^\d/.test(title));
    ui.next.textContent = next;
    const sorted = D.sortItems(items, now);
    ui.items.replaceChildren(...GROUPS.flatMap(([level, label]) => {
      const list = sorted.filter(item => D.levelOf(item, now) === level);
      if (!list.length) return [];
      const ul = el('ul');
      ul.append(...list.map(item => row(item, now)));
      return [el('h3', '', label), ul];
    }));
    const empty = !items.length;
    ui.starter.hidden = !empty;
    ui.summary.hidden = ui.hint.hidden = ui.export.hidden = empty;
  }

  // Thay danh sách rồi vẽ lại. Các dòng trượt từ chỗ cũ sang chỗ mới, để việc vừa đổi nhóm không bị mất dấu.
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = () => [...ui.items.querySelectorAll('.item')];
  function show(next) {
    const old = new Map(rows().map(li => [li.dataset.id, { top: li.getBoundingClientRect().top, ratio: li.style.getPropertyValue('--ratio') }]));
    const fresh = next.filter(x => !items.includes(x));
    items = next;
    render();
    // Khôi phục cả tệp thì mọi dòng đều mới, không cần làm nổi dòng nào.
    if (fresh.length === 1) ui.items.querySelector(`[data-id="${fresh[0].id}"]`).classList.add('is-fresh');
    if (lessMotion.matches) return;
    const timing = { duration: 450, easing: 'cubic-bezier(.2, .8, .2, 1)' };
    for (const li of rows()) {
      const from = old.get(li.dataset.id);
      if (!from) continue;
      const shift = from.top - li.getBoundingClientRect().top;
      if (shift) li.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], timing);
      const ratio = li.style.getPropertyValue('--ratio');
      if (ratio !== from.ratio) li.animate([{ width: `${from.ratio * 100}%` }, { width: `${ratio * 100}%` }], { ...timing, pseudoElement: '::after' });
    }
  }

  // ---- Thông báo, kèm Hoàn tác ----
  let toastTimer, undoItems = null;
  function notify(text, before = null) {
    undoItems = before;
    ui['toast-text'].textContent = text;
    ui.undo.hidden = !before;
    ui.toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, before ? 8000 : 5000);
  }
  function hideToast() { ui.toast.classList.remove('is-shown'); ui.undo.hidden = true; undoItems = null; }
  ui.undo.addEventListener('click', () => {
    if (!undoItems) return;
    show(undoItems);
    notify('Đã hoàn tác.'); // thông báo ở lại, nên bấm đúp không rơi xuống dòng phía dưới
    save();
  });

  // Đổi danh sách bằng bản mới, giữ bản cũ để hoàn tác.
  function change(next, text) {
    const before = items;
    show(next);
    notify(text, before);
    save();
  }

  // ---- Bấm trong danh sách ----
  ui.items.addEventListener('click', e => {
    const id = Number(e.target.closest('.item')?.dataset.id);
    const item = items.find(x => x.id === id);
    if (!item) return;
    if (e.target.closest('.done')) {
      const now = today();
      if (item.last === now) { notify(`${item.name}: hôm nay đã ghi rồi.`); return; }
      const redone = { ...item, last: now };
      const { due } = D.statusOf(redone, now);
      change(items.map(x => (x === item ? redone : x)), `${item.name}: đã ghi hôm nay${due ? `, hạn mới ${dayText(due)}` : ''}.`);
      ui.items.querySelector(`[data-id="${id}"] .done`).focus({ preventScroll: true });
    } else openDialog(item); // chạm chỗ nào khác trên dòng cũng mở bảng sửa
  });

  // ---- Thêm và sửa ----
  let editing = null, opened = '';
  const draft = () => ({ name: ui.name.value.trim(), last: ui.last.value, every: Number(ui.every.value) || null, unit: ui.unit.value });

  // Cập nhật nút đang chọn và câu báo hạn theo những gì đang nhập.
  function sync() {
    const value = draft();
    for (const btn of ui.ago.children) btn.setAttribute('aria-pressed', btn.dataset.date === value.last);
    for (const btn of ui.suggest.children) btn.setAttribute('aria-pressed', btn.textContent === value.name);
    const ready = value.every && value.last && ui.every.validity.valid;
    const text = ready ? `Hạn ${dayText(D.statusOf(value, today()).due)}: ${D.gapText(value, today()).toLowerCase()}.` : 'Để trống số nếu chỉ cần nhớ ngày.';
    if (ui.preview.textContent !== text) ui.preview.textContent = text;
    ui.preview.classList.toggle('is-set', Boolean(ready));
  }
  function chip(text, onPick) {
    const btn = el('button', '', text);
    btn.type = 'button';
    btn.addEventListener('click', () => { onPick(); sync(); });
    return btn;
  }

  function openDialog(item) {
    editing = item.id ?? null;
    ui['dialog-title'].textContent = editing ? 'Sửa việc' : 'Thêm việc';
    ui.name.value = item.name;
    ui.name.setCustomValidity(''); // bỏ lỗi còn lại từ lần mở trước
    ui.last.max = today();
    ui.last.value = item.last;
    ui.every.value = item.every ?? '';
    ui.unit.value = item.unit;
    ui.remove.hidden = !editing;
    ui.ago.replaceChildren(...AGO.map(([text, n, unit]) => {
      const date = D.addPeriod(today(), n, unit);
      const btn = chip(text, () => { ui.last.value = date; });
      btn.dataset.date = date;
      return btn;
    }));
    // Gợi ý chỉ hiện khi tự ghi việc mới, bỏ những việc đã có.
    const ideas = item.name ? [] : IDEAS.filter(([name]) => !items.some(x => x.name === name));
    ui.suggest.hidden = !ideas.length;
    ui.suggest.replaceChildren(...ideas.map(([name, every, unit]) => chip(name, () => {
      ui.name.value = name;
      ui.name.setCustomValidity('');
      ui.every.value = every;
      ui.unit.value = unit;
    })));
    sync();
    opened = JSON.stringify(draft());
    ui.dialog.showModal();
    ui.suggest.scrollLeft = ui.ago.scrollLeft = 0;
    if (!item.name) ui.name.focus();
    else ui.last.focus();
  }
  const blank = (name = '', every = null, unit = 'month') => ({ name, last: today(), every, unit });

  ui.add.addEventListener('click', () => openDialog(blank()));
  ui.ideas.append(...IDEAS.map(([name, every, unit]) => {
    const btn = el('button', '', name);
    btn.type = 'button';
    btn.append(el('span', '', D.periodText({ every, unit })));
    btn.addEventListener('click', () => openDialog(blank(name, every, unit)));
    return btn;
  }));
  ui.name.addEventListener('input', () => ui.name.setCustomValidity(ui.name.value.trim() ? '' : 'Hãy ghi tên việc.'));
  ui.form.addEventListener('input', sync);
  ui.form.addEventListener('submit', () => {
    const value = draft();
    if (editing) change(items.map(x => (x.id === editing ? { ...x, ...value } : x)), `Đã lưu ${value.name}.`);
    else change([...items, { id: Math.max(0, ...items.map(x => x.id)) + 1, ...value }], `Đã thêm ${value.name}.`);
  });
  ui.remove.addEventListener('click', () => {
    ui.dialog.close();
    const { name } = items.find(x => x.id === editing);
    change(items.filter(x => x.id !== editing), `Đã xóa ${name}.`);
  });
  ui.cancel.addEventListener('click', () => ui.dialog.close());
  // Bấm ra ngoài thì đóng, trừ khi đang nhập dở.
  ui.dialog.addEventListener('click', e => { if (e.target === ui.dialog && JSON.stringify(draft()) === opened) ui.dialog.close(); });

  // ---- Sao lưu ----
  // App ở màn hình chính iPhone không tải tệp xuống được, nên trên điện thoại dùng bảng Chia sẻ.
  ui.export.addEventListener('click', async () => {
    const file = new File([JSON.stringify({ version: 1, items }, null, 1)], `lastly-${today()}.json`, { type: 'application/json' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); notify('Đã xuất bản sao lưu.'); return; }
      catch (err) { if (err.name === 'AbortError') { notify('Đã hủy, chưa sao lưu.'); return; } }
    }
    const a = el('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    notify('Đã tạo bản sao lưu, xem trong mục Tải về.');
  });
  ui.import.addEventListener('click', () => ui.file.click());
  ui.file.addEventListener('change', async () => {
    const [file] = ui.file.files;
    ui.file.value = '';
    if (!file) return;
    let next = null;
    try { next = D.clean(JSON.parse(await file.text())); } catch { /* không phải JSON */ }
    if (!next?.length) notify('Tệp này không phải bản sao lưu của Lastly, dữ liệu hiện tại giữ nguyên.');
    else change(next, `Đã khôi phục ${next.length} việc.`);
  });

  // Mở lại sau nửa đêm thì tính lại số ngày.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shownDay !== today()) render(); });

  // iPad tự nhận là máy Mac, chỉ khác ở màn hình cảm ứng.
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isInstalled = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  ui['home-hint'].hidden = !isIos || isInstalled;
  if (isInstalled) navigator.storage?.persist?.();
  render();
})();
