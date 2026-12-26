(() => {
  const KEY = 'lastly:v1';
  const D = Dates;
  const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(node => [node.id, node]));
  const IDEAS = [
    ['Thay nhớt xe', 2, 'month'], ['Vệ sinh máy lạnh', 4, 'month'], ['Cắt tóc', 1, 'month'], ['Khám răng', 6, 'month'],
    ['Thay bàn chải', 3, 'month'], ['Giặt chăn ga', 2, 'week'], ['Khám sức khỏe', 1, 'year'],
  ];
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

  function leftCell(s) {
    const cell = el('div', 'left');
    if (s.left === 0) cell.append(el('b', 'word', 'hôm nay'));
    else {
      const [n, unit] = D.spanOf(Math.abs(s.left ?? s.since));
      if (s.left === null && n === 0) cell.append(el('b', 'word', 'hôm nay'));
      else cell.append(el('b', '', n), el('span', '', s.left === null ? `${unit} trước` : s.left > 0 ? `${unit} nữa` : `${unit} quá hạn`));
    }
    return cell;
  }

  function row(item, now) {
    const s = D.statusOf(item, now);
    const li = el('li', `item${s.left !== null && s.left <= 0 ? ' is-due' : ''}`);
    li.dataset.id = item.id;
    li.style.setProperty('--ratio', s.ratio ?? 0);
    const edit = el('button', 'edit');
    edit.type = 'button';
    edit.append(el('b', '', item.name), el('span', 'soft', [`Lần cuối ${dayText(item.last)}`, D.periodText(item).replaceAll(' ', '\u00a0')].filter(Boolean).join(', ')));
    const done = el('button', 'done');
    done.type = 'button';
    done.title = 'Vừa làm xong';
    done.setAttribute('aria-label', `Vừa làm xong: ${item.name}`);
    done.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
    li.append(edit, leftCell(s), done);
    return li;
  }

  let shownDay = '';
  function render() {
    const now = shownDay = today();
    const [title, next] = D.headline(items, now);
    ui.headline.textContent = title;
    ui.headline.classList.toggle('is-due', /^\d/.test(title));
    ui.next.textContent = next;
    ui.items.replaceChildren(...D.sortItems(items, now).map(item => row(item, now)));
    const empty = !items.length;
    ui.starter.hidden = !empty;
    ui.summary.hidden = ui.hint.hidden = ui.export.hidden = empty;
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
    if (undoItems) { items = undoItems; save(); render(); }
    hideToast();
  });

  // Đổi danh sách bằng bản mới, giữ bản cũ để hoàn tác.
  function change(next, text) {
    const before = items;
    items = next;
    render();
    notify(text, before);
    save();
  }

  // ---- Bấm trong danh sách ----
  ui.items.addEventListener('click', e => {
    const id = Number(e.target.closest('.item')?.dataset.id);
    const item = items.find(x => x.id === id);
    if (!item) return;
    if (e.target.closest('.edit')) openDialog(item);
    else if (e.target.closest('.done')) {
      const now = today();
      if (item.last === now) { notify(`${item.name}: hôm nay đã ghi rồi.`); return; }
      change(items.map(x => (x.id === id ? { ...x, last: now } : x)), `${item.name}: đã ghi hôm nay.`);
      ui.items.querySelector(`[data-id="${id}"] .done`).focus({ preventScroll: true });
    }
  });

  // ---- Thêm và sửa ----
  let editing = null;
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
    ui.dialog.showModal();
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
  ui.form.addEventListener('submit', () => {
    const value = { name: ui.name.value.trim(), last: ui.last.value, every: Number(ui.every.value) || null, unit: ui.unit.value };
    if (editing) change(items.map(x => (x.id === editing ? { ...x, ...value } : x)), `Đã lưu ${value.name}.`);
    else change([...items, { id: Math.max(0, ...items.map(x => x.id)) + 1, ...value }], `Đã thêm ${value.name}.`);
  });
  ui.remove.addEventListener('click', () => {
    const { name } = items.find(x => x.id === editing);
    ui.dialog.close();
    change(items.filter(x => x.id !== editing), `Đã xóa ${name}.`);
  });
  ui.cancel.addEventListener('click', () => ui.dialog.close());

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

  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
    ui['home-hint'].hidden = true;
    navigator.storage?.persist?.();
  }
  render();
})();
