// Доска «Движение»: шкала длительностей, кривые и живые компоненты.
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  const S = { fx: q.get('fx') === 'reduced' ? 'reduced' : 'full', go: false, lv: 0, talk: false, tg: true, seg: false, menu: false, menuOut: false, toasts: [], dlg: false, dlgOut: false };

  function view() {
    const red = S.fx === 'reduced';
    const talking = S.lv > 0.2;
    const lane = 'lane' + (S.go ? ' go' : '');
    const h = [];
    h.push('<div class="app lab" data-v="A" data-fx="' + S.fx + '">');
    h.push('<div class="lab-head"><div class="lab-t"><h1>Движение</h1><p>Одна шкала для всех экранов. Нажмите «Запустить», чтобы сравнить.</p></div>');
    h.push('<div class="lab-ctl"><div class="seg mini" role="radiogroup" aria-label="Эффекты"><span class="seg-pill" style="transform:translateX(' + (red ? 100 : 0) + '%)"></span>');
    h.push('<button class="' + (red ? '' : 'on') + '" role="radio" aria-checked="' + !red + '" data-act="fx" data-arg="full">Полные</button><button class="' + (red ? 'on' : '') + '" role="radio" aria-checked="' + red + '" data-act="fx" data-arg="reduced">Сдержанные</button></div>');
    h.push('<button class="btn pri big" data-act="run">Запустить</button></div></div>');

    h.push('<div class="lab-grid"><div class="lab-col">');
    h.push('<section class="card"><h2>Длительности</h2>');
    [[0, 'Наведение курсора на текст'], [100, 'Нажатие кнопки'], [160, 'Цвет, вкладки, выход окна'], [220, 'Меню, уведомление, панель'], [320, 'Окно, переключатель, подложки'], [480, 'Появление экрана']].forEach((d) => {
      h.push('<div class="drow"><span class="k">' + d[0] + ' мс</span><span class="use">' + d[1] + '</span><div class="' + lane + '"><span class="fill" style="transition: width ' + (red ? Math.round(d[0] / 2) : d[0]) + 'ms var(--e-out)"></span></div></div>');
    });
    h.push('</section><section class="card"><h2>Кривые · 700 мс для сравнения</h2>');
    [['ease-out', 'Появление, ответ на действие', 'var(--e-out)'], ['ease-in-out', 'Перемещение по экрану', 'var(--e-io)'], ['Выход', 'Закрытие, исчезновение', 'var(--e-exit)'],
      ['Пружина плавная', 'Панели, подложки без перелёта', 'var(--sp-smooth)'], ['Пружина быстрая', 'Переключатели, меню, вкладки', 'var(--sp-snappy)'], ['Пружина мягкая', 'Значки, кнопка отправки', 'var(--sp-soft)']].forEach((c) => {
      h.push('<div class="crow"><span class="cn"><b>' + c[0] + '</b><span>' + c[1] + '</span></span><div class="' + lane + ' ball-lane"><span class="ball" style="transition: transform ' + (red ? 350 : 700) + 'ms ' + c[2] + '"></span></div></div>');
    });
    h.push('</section></div>');

    h.push('<div class="lab-col"><div class="cards">');
    h.push('<section class="card sm"><span class="cap">Переключатель · пружина 320 мс, ручка растягивается при нажатии</span><div class="line"><button class="tg' + (S.tg ? ' on' : '') + '" role="switch" aria-checked="' + S.tg + '" aria-label="Пример переключателя" data-act="tg"></button><span>Стекло над видео</span></div></section>');
    h.push('<section class="card sm"><span class="cap">Вкладки · подложка едет, текст меняет цвет за 160 мс</span><div class="seg" role="tablist" style="margin:0"><span class="seg-pill" style="transform:translateX(' + (S.seg ? 100 : 0) + '%)"></span>');
    h.push('<button class="' + (S.seg ? '' : 'on') + '" role="tab" aria-selected="' + !S.seg + '" data-act="seg" data-arg="0">Чат</button><button class="' + (S.seg ? 'on' : '') + '" role="tab" aria-selected="' + S.seg + '" data-act="seg" data-arg="1">Участники<span class="badge">4</span></button></div></section>');
    h.push('<section class="card md"><span class="cap">Меню растёт из угла своей кнопки, пункты с шагом 18 мс</span><div class="anchor" style="align-self:flex-start"><button class="btn sec" data-act="menu" aria-haspopup="menu" aria-expanded="' + S.menu + '">Качество · 1080p</button>');
    if (S.menu) {
      h.push('<div data-key="menu" class="menu glass' + (S.menuOut ? ' out' : '') + '" role="menu" style="top:calc(100% + 8px);bottom:auto;left:0;right:auto;width:220px;transform-origin:28px 0">');
      [['Авто', '1080p'], ['2160p', '4K'], ['1080p', ''], ['720p', '']].forEach((m, i) => h.push('<button class="mi" role="menuitem" style="--i:' + i + '" data-act="closeMenu">' + m[0] + '<span class="v">' + m[1] + '</span></button>'));
      h.push('</div>');
    }
    h.push('</div></section>');
    h.push('<section class="card md"><span class="cap">Кто говорит · уровень сглажен за 215 мс, порог 0,2</span><div class="line"><span class="pava big"><span class="ring" style="opacity:' + (talking ? 1 : 0) + ';transform:scale(' + (1 + S.lv * 0.16).toFixed(3) + ')"></span><span class="ava" style="background:#2F7A6B">Б</span></span>');
    h.push('<span class="who2"><b>Борис</b><span class="psub"' + (talking ? ' style="color:var(--voice)"' : '') + '>' + (talking ? 'говорит' : 'микрофон включён') + '</span></span><button class="btn sec" data-act="talk">' + (S.talk ? 'Замолчать' : 'Говорить') + '</button></div></section>');
    h.push('<section class="card md2"><span class="cap">Уведомление · пружина 320 мс, уходит за 220 мс</span><button class="btn sec" style="align-self:flex-start" data-act="toast">Показать</button><div class="tstack">');
    S.toasts.forEach((t) => h.push('<div data-key="t' + t.id + '" class="toast glass' + (t.out ? ' out' : '') + '" role="status"><span class="ava" style="background:#7466C9">Г</span><span>Глеб в комнате</span></div>'));
    h.push('</div></section>');
    h.push('<section class="card md2"><span class="cap">Окно · вход 320 мс с пружиной, выход 160 мс без неё</span><button class="btn sec" style="align-self:flex-start" data-act="dlg">' + (S.dlg ? 'Закрыть окно' : 'Открыть окно') + '</button>');
    if (S.dlg) h.push('<div data-key="dlg" class="dlg-wrap mini-dlg' + (S.dlgOut ? ' out' : '') + '"><div class="dlg glass thick"><b>Пригласить в комнату</b><span class="k code2">K7Q-2MX</span></div></div>');
    h.push('</section></div>');
    h.push('<section class="card rules"><h2>Правила</h2><ul>');
    ['Вход — ease-out или пружина. Выход быстрее входа, без перелёта.', 'Всё, что открылось из кнопки, растёт из её угла и сворачивается туда же.', 'Клик срабатывает сразу, анимация действие не задерживает.',
      'Двигаются только transform и opacity, размер и раскладка не прыгают.', 'Сдержанные эффекты: без размытия и пружин, длительности вдвое короче.'].forEach((r) => h.push('<li>' + r + '</li>'));
    h.push('</ul></section></div></div></div>');
    return h.join('');
  }

  const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-key') : null);
  function morph(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    for (let i = a.attributes.length - 1; i >= 0; i--) { const n = a.attributes[i].name; if (!b.hasAttribute(n)) a.removeAttribute(n); }
    for (let i = 0; i < b.attributes.length; i++) { const at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    const nk = Array.from(b.childNodes);
    const keys = new Set(nk.map(keyOf).filter(Boolean));
    Array.from(a.childNodes).forEach((n) => { const k = keyOf(n); if (k && !keys.has(k)) a.removeChild(n); });
    const byKey = new Map();
    Array.from(a.childNodes).forEach((n) => { const k = keyOf(n); if (k) byKey.set(k, n); });
    nk.forEach((n, i) => {
      const cur = a.childNodes[i] || null;
      const k = keyOf(n);
      let m = null;
      if (k) m = byKey.get(k) || null;
      else if (cur && !keyOf(cur) && cur.nodeType === n.nodeType && cur.nodeName === n.nodeName) m = cur;
      if (m) { if (m !== cur) a.insertBefore(m, cur); morph(m, n); } else a.insertBefore(n, cur);
    });
    while (a.childNodes.length > nk.length) a.removeChild(a.lastChild);
  }
  const mount = document.getElementById('app');
  const tpl = document.createElement('template');
  function render() {
    tpl.innerHTML = view();
    const next = tpl.content.firstElementChild;
    if (!mount.firstElementChild) mount.appendChild(next); else morph(mount.firstElementChild, next);
  }
  let raf = 0;
  function set(p) { Object.assign(S, p); if (!raf) { raf = 1; queueMicrotask(() => { raf = 0; render(); }); } }
  function closeMenu() { set({ menuOut: true }); setTimeout(() => set({ menu: false, menuOut: false }), 150); }

  const A = {
    fx: (v) => set({ fx: v }),
    run: () => set({ go: !S.go }),
    tg: () => set({ tg: !S.tg }),
    seg: (v) => set({ seg: v === '1' }),
    menu: () => (S.menu ? closeMenu() : set({ menu: true, menuOut: false })),
    closeMenu: closeMenu,
    talk: () => set({ talk: !S.talk }),
    toast: () => {
      const id = Math.floor(Math.random() * 1e9);
      set({ toasts: S.toasts.concat([{ id: id }]).slice(-2) });
      setTimeout(() => set({ toasts: S.toasts.map((t) => (t.id === id ? { id: id, out: true } : t)) }), 2400);
      setTimeout(() => set({ toasts: S.toasts.filter((t) => t.id !== id) }), 2650);
    },
    dlg: () => {
      if (!S.dlg) { set({ dlg: true, dlgOut: false }); return; }
      set({ dlgOut: true });
      setTimeout(() => set({ dlg: false, dlgOut: false }), 170);
    }
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && A[el.dataset.act]) A[el.dataset.act](el.dataset.arg, e, el);
  });
  setInterval(() => {
    const target = S.talk ? 0.3 + Math.random() * 0.65 : 0;
    set({ lv: S.lv + (target - S.lv) * (1 - Math.exp(-120 / 215)) });
  }, 120);
  render();
})();
