// «Пульс · Вместе» — концепт оформления без сборки.
// Отрисовка строкой шаблона и маленьким патчем DOM: узлы, которые не изменились,
// остаются на месте, поэтому анимации не перезапускаются при перерисовке раз в 120 мс.
// Параметры адреса: ?v=A|B|C&s=room|people|waiting|home|pick|invite|settings&fx=full|reduced
(function () {
  'use strict';

  const q = new URLSearchParams(location.search);
  const V = ['A', 'B', 'C'].indexOf(q.get('v')) >= 0 ? q.get('v') : 'A';
  const SCR = ['room', 'people', 'waiting', 'home', 'pick', 'invite', 'settings'].indexOf(q.get('s')) >= 0 ? q.get('s') : 'room';
  const FX = q.get('fx') === 'reduced' ? 'reduced' : 'full';
  const DUR = 7084;

  const D = {
    people: [
      { name: 'Аня', ini: 'А', c: '#B04A6C', nc: '#F29BB9' },
      { name: 'Борис', ini: 'Б', c: '#2F7A6B', nc: '#74D3BC' },
      { name: 'Вера', ini: 'В', c: '#9A6229', nc: '#EAB47E' },
      { name: 'Глеб', ini: 'Г', c: '#7466C9', nc: '#B7ADF6' }
    ],
    rooms: [
      { name: 'Пятничное кино', sub: '4 участника · идёт фильм', letter: 'П', c: '#3B4A7A', ppl: [0, 1, 2, 3], live: '4 участника', screen: 'play', lead: 1 },
      { name: 'Новая комната', sub: '1 участник', letter: 'Н', c: '#3A5560', ppl: [0], live: '1 участник', screen: 'pick', lead: 0 },
      { name: 'Сериалы по средам', sub: 'Соединяемся…', letter: 'С', c: '#5B4A3A', ppl: [0], live: '1 участник', screen: 'waiting', lead: -1 }
    ],
    subs: { 0: ['Вы', 'напрямую · 38 мс', 'напрямую · 54 мс', 'через Аню · 112 мс'], 1: ['Вы'], 2: ['Вы'] },
    msgs: [
      { sys: true, text: 'Борис открыл «Берег»' },
      { who: 1, text: 'Начинаем через минуту', time: '21:02' },
      { who: 1, text: 'Все на месте?', time: '21:02' },
      { who: 2, text: 'Да, звук есть', time: '21:03' },
      { who: 0, text: 'Можно начинать', time: '21:03' },
      { sys: true, text: 'Борис запустил показ' },
      { who: 3, text: 'Я тут, картинка чёткая', time: '21:05' },
      { who: 3, text: 'Голос Бориса слышно', time: '21:05' }
    ]
  };

  const S = {
    screen: SCR === 'home' ? 'home' : SCR === 'pick' ? 'pick' : SCR === 'waiting' ? 'waiting' : 'play',
    room: SCR === 'home' ? -1 : SCR === 'pick' ? 1 : SCR === 'waiting' ? 2 : 0,
    tab: SCR === 'people' ? 'people' : 'chat',
    menu: SCR === 'people', menuOut: false,
    dialog: SCR === 'invite' ? 'invite' : SCR === 'settings' ? 'settings' : null, dlgOut: false,
    fx: FX, acc: q.get('acc') || (V === 'C' ? '#B4513C' : '#4B63E6'),
    playing: true, pos: 2538, lv: [0, 0, 0, 0], q: '1080p', sec: 4, text: '', code: '',
    idle: false, moved: 0, toasts: [], copied: false, auto: false, autoAt: 0, n: 0,
    msgs: { 0: D.msgs.map((m, i) => Object.assign({ id: 'm' + i }, m)), 1: [], 2: [] },
    t: { glass: true, hw: true, hdr: true, norm: false, nr: true, hop: true }
  };
  let msgSeq = 100;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (s) => {
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0');
  };

  // ---------- Значки ----------
  const ic = (body, cls) => '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
  const I = {
    mark: ic('<path d="M2 12h5l2.5-6 4 12 2.5-6H22"/>', 'mark'),
    plus: ic('<path d="M12 5v14M5 12h14"/>'),
    gear: ic('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
    link: ic('<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'),
    more: ic('<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>', 'f'),
    file: ic('<path d="M14 3.5H7.5A2.5 2.5 0 0 0 5 6v12a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V8.5z"/><path d="M14 3.5V8.5h5"/>'),
    down: ic('<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M5 19.5h14"/>'),
    play: ic('<path d="M7 4.5v15l12-7.5z"/>', 'f'),
    pause: ic('<rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/>', 'f'),
    vol: ic('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    subs: ic('<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M7 13h4M13 13h4M7 16h7"/>'),
    full: ic('<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>'),
    close: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
    send: ic('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    chev: ic('<path d="M9.5 6l6 6-6 6"/>', 's'),
    copyA: ic('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>', 'a'),
    copyB: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'b'),
    ck: (on) => ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 's ck' + (on ? '' : ' off'))
  };

  // Кадр фильма: закат над морем. Своя картинка из фигур, без чужих материалов.
  const scene = (id, full) =>
    '<defs><linearGradient id="sky' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B2236"/><stop offset=".55" stop-color="#5A4A63"/><stop offset=".8" stop-color="#C98466"/></linearGradient>' +
    '<linearGradient id="sea' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3446"/><stop offset="1" stop-color="#0E1119"/></linearGradient></defs>' +
    '<rect width="1600" height="900" fill="url(#sky' + id + ')"/>' +
    '<circle cx="1060" cy="560" r="' + (full ? 70 : 80) + '" fill="#F3C08E" opacity=".92"/>' +
    (full ? '<path d="M0 560C180 520 300 470 460 500S760 440 900 520S1200 470 1360 530S1520 500 1600 515V900H0Z" fill="#2A2A3B"/>' +
      '<path d="M0 610C220 580 380 600 560 590S900 560 1100 600S1400 585 1600 600V900H0Z" fill="#1A1C28"/>' : '') +
    '<rect y="640" width="1600" height="260" fill="url(#sea' + id + ')"/>' +
    (full ? '<g fill="#F3C08E" opacity=".5"><rect x="1005" y="662" width="110" height="3" rx="1.5"/><rect x="1022" y="684" width="76" height="3" rx="1.5"/><rect x="1038" y="706" width="44" height="3" rx="1.5"/></g>' +
      '<path d="M0 792C300 762 520 802 800 782S1300 762 1600 802V900H0Z" fill="#07080C"/>' : '');

  const closeBtn = '<button class="icon-btn" data-act="closeDlg" aria-label="Закрыть">' + I.close + '</button>';
  const tg = (key, label) => '<button class="tg' + (S.t[key] ? ' on' : '') + '" role="switch" aria-checked="' + S.t[key] + '" aria-label="' + label + '" data-act="tg" data-arg="' + key + '"></button>';

  // ---------- Разметка ----------
  function view() {
    const screen = S.screen, room = S.room, isPlay = screen === 'play';
    const rm = D.rooms[room] || D.rooms[0];
    const idle = S.idle && V !== 'B';
    const ids = screen === 'home' ? [] : screen === 'waiting' ? [0] : rm.ppl;
    const lead = screen === 'waiting' ? -1 : rm.lead;
    const bar = (l, f) => 'transform:scaleY(' + (0.22 + Math.min(1, l * f * 1.25) * 0.78).toFixed(2) + ')';
    const people = ids.map((i) => {
      const p = D.people[i];
      const l = room === 0 && isPlay ? S.lv[i] : 0;
      const talk = l > 0.2;
      return {
        i: i, p: p, talk: talk, l: l,
        sub: talk ? 'говорит' : (screen === 'waiting' ? 'Вы · ищем участников' : D.subs[room][i])
      };
    });
    const talkers = people.filter((x) => x.talk).map((x) => x.p.name);
    const inRoom = screen !== 'home';
    const h = [];

    h.push('<div class="app" data-v="' + V + '" data-fx="' + S.fx + '" data-glass="' + (S.t.glass ? 'on' : 'off') + '" data-side="' + (inRoom ? 'on' : 'off') + '" data-amb="' + (isPlay ? 'on' : 'off') + '" style="--acc:' + S.acc + '">');
    h.push('<div class="ambient" aria-hidden="true"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' + scene(2, false) + '</svg></div>');

    // Левая колонка
    h.push('<aside class="rail" aria-label="Комнаты">');
    h.push('<div class="brand">' + I.mark + '<span class="brand-t">Пульс · Вместе</span></div>');
    h.push('<button class="btn-new" data-act="create" aria-label="Новая комната">' + I.plus + '<span>Новая комната</span></button>');
    h.push('<div class="rail-h">Комнаты</div><nav class="rooms">');
    h.push('<span class="room-hl" style="transform:translateY(' + Math.max(0, room) * 58 + 'px);opacity:' + (room < 0 ? 0 : 1) + '"></span>');
    D.rooms.forEach((r, i) => {
      h.push('<button class="room' + (i === room ? ' on' : '') + '" data-act="room" data-arg="' + i + '" aria-label="' + esc(r.name) + '"><span class="ava sq" style="background:' + r.c + '">' + r.letter + '</span><span class="room-txt"><span class="room-name">' + esc(r.name) + '</span><span class="room-sub">' + esc(r.sub) + '</span></span></button>');
    });
    h.push('</nav><div class="me"><span class="ava" style="background:#B04A6C">А</span><span class="grow"><span class="nm">Аня</span><span class="st">@anya</span></span>');
    h.push('<button class="icon-btn" data-act="openSettings" aria-label="Настройки">' + I.gear + '</button></div></aside>');

    // Центр
    h.push('<main class="main">');
    if (screen === 'home') {
      h.push('<div class="home" data-key="home"><div class="home-in">');
      h.push('<h1 class="h1">Комната для совместного просмотра</h1><p class="lead">Создайте свою или войдите по коду из приглашения.</p>');
      h.push('<button class="btn pri big wide" data-act="create">Создать комнату</button><div class="or">или</div>');
      h.push('<div class="field"><label for="code-in">Код приглашения</label><div class="inrow"><input id="code-in" class="inp" type="text" autocomplete="off" placeholder="Например, K7Q-2MX" data-model="code" value="' + esc(S.code) + '"><button class="btn sec big" data-act="join">Войти</button></div></div>');
      h.push('<p class="hint">Ссылка из приглашения открывает комнату сразу.</p></div></div>');
    } else {
      h.push('<header class="top"><div class="top-t"><h1 class="room-title">' + esc(rm.name) + '</h1>');
      h.push('<span class="live"><span class="dot' + (screen === 'waiting' ? ' pend' : '') + '"></span>' + esc(screen === 'waiting' ? 'Соединяемся…' : rm.live + (talkers.length ? ' · говорит ' + talkers.join(', ') : '')) + '</span></div>');
      h.push('<div class="stack">');
      people.forEach((x) => h.push('<span data-key="s' + x.i + '" class="ava' + (x.talk ? ' talk' : '') + '" style="background:' + x.p.c + '" title="' + x.p.name + '">' + x.p.ini + '</span>'));
      h.push('</div><button class="btn sec" data-act="openInvite">' + I.link + 'Пригласить</button><button class="icon-btn" aria-label="Ещё">' + I.more + '</button></header>');

      if (screen === 'waiting') {
        h.push('<div class="wait" data-key="wait"><div class="wait-in">');
        h.push('<svg class="pulse" viewBox="0 0 280 56" aria-hidden="true"><path class="base" d="M0 28H100L110 28L118 8L130 48L140 18L146 28H280"/><path class="run" pathLength="100" d="M0 28H100L110 28L118 8L130 48L140 18L146 28H280"/></svg>');
        h.push('<h2 class="wh">Соединяемся…</h2><p class="wp">Ищем участников комнаты. Серверы связи: 4 из 6 отвечают.</p>');
        h.push('<div class="relays" aria-hidden="true"><i class="ok" style="--t:.3s"></i><i class="ok" style="--t:.55s"></i><i class="ok" style="--t:.9s"></i><i class="ok" style="--t:1.4s"></i><i class="pend"></i><i></i></div>');
        h.push('<div class="code-chip"><span class="code">K7Q-2MX</span><button class="btn pri" data-act="openInvite">Пригласить</button></div></div></div>');
      } else if (screen === 'pick') {
        h.push('<div class="pick" data-key="pick"><div class="pick-in"><h2 class="h1">Что смотрим?</h2><div class="tiles">');
        [[I.file, 'Файл с компьютера', 'MKV, MP4, AVI. У каждого участника своя копия.'],
          [I.link, 'Ссылка на видео', 'Страница сайта или плейлист m3u8.'],
          [I.down, 'Торрент', 'Магнет-ссылка. Смотреть можно во время загрузки.']].forEach((t, i) => {
          h.push('<button class="tile" style="--i:' + i + '" data-act="startPlay"><span class="ic">' + t[0] + '</span><span class="tile-t">' + t[1] + '</span><span class="tile-s">' + t[2] + '</span></button>');
        });
        h.push('</div></div></div>');
      } else {
        const pct = (S.pos / DUR) * 100;
        h.push('<div class="stage' + (idle ? ' idle' : '') + '" data-key="stage">');
        h.push('<div class="video' + (S.playing ? '' : ' dim') + '"><svg class="frame" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Кадр фильма: закат над морем">' + scene(1, true) + '</svg>');
        if (!S.playing) h.push('<button data-key="bigplay" class="bigplay glass" data-act="togglePlay" aria-label="Продолжить">' + I.play + '</button>');
        h.push('<div class="toasts">');
        S.toasts.forEach((t) => {
          const p = t.who !== undefined ? D.people[t.who] : null;
          h.push('<div data-key="t' + t.id + '" class="toast glass' + (p ? '' : ' plain') + (t.out ? ' out' : '') + '" role="status">' + (p ? '<span class="ava" style="background:' + p.c + '">' + p.ini + '</span>' : '') + '<span>' + esc(t.text) + '</span></div>');
        });
        h.push('</div></div>');
        if (S.menu) h.push('<button data-key="scrim" class="scrim" data-act="closeMenu" aria-label="Закрыть меню"></button>');
        h.push('<div class="ctrl glass' + (idle ? ' hide' : '') + '">');
        h.push('<button class="icon-btn" data-act="togglePlay" aria-label="' + (S.playing ? 'Пауза' : 'Продолжить') + '">' + (S.playing ? I.pause : I.play) + '</button>');
        h.push('<span class="time">' + fmt(S.pos) + '</span>');
        h.push('<div class="track" data-act="track" aria-label="Шкала времени"><span class="bar"></span><span class="buf"></span><span class="prog" style="width:' + pct.toFixed(2) + '%"></span><span class="knob" style="left:' + pct.toFixed(2) + '%"></span></div>');
        h.push('<span class="time dim">' + fmt(DUR) + '</span>');
        h.push('<button class="icon-btn" aria-label="Громкость">' + I.vol + '</button><button class="icon-btn" aria-label="Субтитры">' + I.subs + '</button>');
        h.push('<div class="anchor"><button class="qbtn' + (S.menu ? ' on' : '') + '" data-act="toggleMenu" aria-haspopup="menu" aria-expanded="' + !!S.menu + '">' + S.q + '</button>');
        if (S.menu) {
          h.push('<div data-key="menu" class="menu glass' + (S.menuOut ? ' out' : '') + '" role="menu" aria-label="Качество и дорожки"><div class="menu-h">Качество</div>');
          [['Авто', '1080p'], ['2160p', '4K'], ['1080p', ''], ['720p', '']].forEach((m, i) => {
            h.push('<button class="mi" role="menuitemradio" aria-checked="' + (m[0] === S.q) + '" style="--i:' + i + '" data-act="q" data-arg="' + m[0] + '">' + I.ck(m[0] === S.q) + m[0] + '<span class="v">' + m[1] + '</span></button>');
          });
          h.push('<div class="sep"></div>');
          h.push('<button class="mi" role="menuitem" style="--i:4" data-act="closeMenu">' + I.ck(false) + 'Звук<span class="v">Русский, 5.1</span></button>');
          h.push('<button class="mi" role="menuitem" style="--i:5" data-act="closeMenu">' + I.ck(false) + 'Субтитры<span class="v">Выключены</span></button></div>');
        }
        h.push('</div><button class="icon-btn" aria-label="Во весь экран">' + I.full + '</button></div></div>');
      }
    }
    h.push('</main>');

    // Правая колонка
    if (inRoom) {
      const chat = S.tab === 'chat';
      h.push('<aside class="side" aria-label="Чат и участники"><div class="seg" role="tablist"><span class="seg-pill" style="transform:translateX(' + (chat ? 0 : 100) + '%)"></span>');
      h.push('<button class="' + (chat ? 'on' : '') + '" role="tab" aria-selected="' + chat + '" data-act="tab" data-arg="chat">Чат</button>');
      h.push('<button class="' + (chat ? '' : 'on') + '" role="tab" aria-selected="' + !chat + '" data-act="tab" data-arg="people">Участники<span class="badge">' + people.length + '</span></button></div>');
      if (chat) {
        const list = S.msgs[room] || [];
        h.push('<div class="pane l" data-key="chat"><div class="msgs">');
        if (!list.length) h.push('<p class="empty" data-key="empty">Сообщений пока нет</p>');
        list.forEach((m, i) => {
          if (m.sys) { h.push('<div class="sys" data-key="' + m.id + '">' + esc(m.text) + '</div>'); return; }
          const prev = list[i - 1], nx = list[i + 1];
          const first = !(prev && !prev.sys && prev.who === m.who);
          const last = !(nx && !nx.sys && nx.who === m.who);
          const own = m.who === 0;
          const p = D.people[m.who];
          const cls = 'msg' + (own ? ' own' : '') + (first ? ' first top' : '') + (last ? ' last' : '') + (!first && !last ? ' mid' : '');
          h.push('<div class="' + cls + '" data-key="' + m.id + '">');
          if (!own && last) h.push('<span class="ava" style="background:' + p.c + '">' + p.ini + '</span>');
          if (!own && !last) h.push('<span class="ava-gap"></span>');
          h.push('<div class="bubble' + (own ? ' mine' : '') + '">' + (!own && first ? '<span class="who" style="color:' + p.nc + '">' + p.name + '</span>' : '') + '<span class="tm">' + m.time + '</span>' + esc(m.text) + '</div></div>');
        });
        h.push('</div><div class="composer"><label class="sr" for="msg-in">Сообщение</label><input id="msg-in" type="text" placeholder="Сообщение" autocomplete="off" data-model="text" value="' + esc(S.text) + '">');
        if (S.text.trim()) h.push('<button data-key="send" class="send" data-act="send" aria-label="Отправить">' + I.send + '</button>');
        h.push('</div></div>');
      } else {
        h.push('<div class="pane r" data-key="people"><div class="people"><div class="people-h">В комнате</div>');
        people.forEach((x) => {
          const b = (f) => x.talk ? bar(x.l, f) : bar(0, 0);
          h.push('<div class="person' + (x.talk ? ' talk' : '') + '" data-key="p' + x.i + '"><span class="pava"><span class="ring" style="opacity:' + (x.talk ? 1 : 0) + ';transform:scale(' + (1 + x.l * 0.16).toFixed(3) + ')"></span><span class="ava" style="background:' + x.p.c + '">' + x.p.ini + '</span></span>');
          h.push('<span class="ptxt"><span class="pname">' + x.p.name + (x.i === lead ? '<span class="tag">ведущий</span>' : '') + '</span><span class="psub">' + esc(x.sub) + '</span></span>');
          h.push('<span class="bars" aria-hidden="true"><i style="' + b(0.55) + '"></i><i style="' + b(1) + '"></i><i style="' + b(0.75) + '"></i></span></div>');
        });
        h.push('</div><div class="side-foot"><button class="btn sec wide" data-act="openInvite">Пригласить</button></div></div>');
      }
      h.push('</aside>');
    }

    // Окна
    if (S.dialog) {
      h.push('<div data-key="dlg-' + S.dialog + '" class="dlg-wrap' + (S.dlgOut ? ' out' : '') + '"><button class="dlg-scrim" data-act="closeDlg" aria-label="Закрыть окно"></button>');
      if (S.dialog === 'invite') {
        h.push('<section class="dlg invite glass thick" role="dialog" aria-label="Пригласить в комнату"><div class="dlg-head"><h2 class="dt">Пригласить в комнату</h2>' + closeBtn + '</div>');
        h.push('<p class="wp">Отправьте ссылку или продиктуйте код. Комната открыта, пока в ней кто-то есть.</p><div class="codebig">K7Q-2MX</div>');
        h.push('<button class="btn pri big wide" data-act="copy"><span class="swap' + (S.copied ? ' done' : '') + '">' + I.copyA + I.copyB + '</span>' + (S.copied ? 'Ссылка скопирована' : 'Скопировать ссылку') + '</button></section>');
      } else {
        h.push(settingsView());
      }
      h.push('</div>');
    }
    h.push('</div>');
    return h.join('');
  }

  function settingsView() {
    const names = ['Профиль', 'Видео', 'Звук', 'Соединение', 'Оформление'];
    const h = ['<section class="dlg settings glass thick" role="dialog" aria-label="Настройки"><nav class="snav"><div class="snav-h">Настройки</div><div class="sn-list"><span class="sn-hl" style="transform:translateY(' + S.sec * 38 + 'px)"></span>'];
    names.forEach((n, i) => h.push('<button class="sn' + (i === S.sec ? ' on' : '') + '" data-act="sec" data-arg="' + i + '">' + n + '</button>'));
    h.push('</div></nav><div class="sbody" data-key="sec' + S.sec + '"><div class="dlg-head"><h2 class="dt">' + names[S.sec] + '</h2>' + closeBtn + '</div>');
    const row = (title, sub, right) => '<div class="row"><span class="rl"><span class="rt">' + title + '</span>' + (sub ? '<span class="rs">' + sub + '</span>' : '') + '</span>' + right + '</div>';
    if (S.sec === 0) {
      h.push('<div class="group-h">Как вас видят в комнате</div><div class="group">');
      h.push('<div class="row"><label class="rl" for="name-in"><span class="rt">Имя</span></label><input id="name-in" class="rin" type="text" value="Аня"></div>');
      h.push(row('Telegram', '@anya', '<span class="rv">Вход выполнен</span>') + '</div>');
    } else if (S.sec === 1) {
      h.push('<div class="group-h">Воспроизведение</div><div class="group">');
      h.push(row('Качество по умолчанию', '', '<span class="rv">Авто' + I.chev + '</span>'));
      h.push(row('Аппаратное декодирование', 'Direct3D 11', tg('hw', 'Аппаратное декодирование')));
      h.push(row('HDR', 'Если экран его поддерживает', tg('hdr', 'HDR')) + '</div>');
    } else if (S.sec === 2) {
      h.push('<div class="group-h">Фильм</div><div class="group">');
      h.push(row('Громкость при входе в комнату', '', '<span class="rv">80&nbsp;%</span>'));
      h.push(row('Выравнивание громкости', 'Тихие сцены громче, взрывы тише', tg('norm', 'Выравнивание громкости')) + '</div>');
      h.push('<div class="group-h">Голос</div><div class="group">' + row('Шумоподавление микрофона', '', tg('nr', 'Шумоподавление микрофона')) + '</div>');
    } else if (S.sec === 3) {
      h.push('<div class="group-h">Резервные пути</div><div class="group">');
      h.push(row('Пересылка через участника', 'Если напрямую не соединиться, связь идёт через другого участника', tg('hop', 'Пересылка через участника')) + '</div>');
      h.push('<div class="group-h">Серверы связи · 4 из 6 отвечают</div><div class="group">');
      [['Сервер 1', '84 мс', 'sdot'], ['Сервер 2', '96 мс', 'sdot'], ['Сервер 3', '131 мс', 'sdot'], ['Сервер 4', '188 мс', 'sdot'],
        ['Сервер 5', 'не отвечает на проверку', 'sdot warn'], ['Сервер 6', 'проверяется…', 'sdot pend']].forEach((r) => {
        h.push('<div class="row"><span class="' + r[2] + '"></span><span class="rl"><span class="rt">' + r[0] + '</span></span><span class="rv">' + r[1] + '</span></div>');
      });
      h.push('</div>');
    } else {
      const red = S.fx === 'reduced';
      h.push('<div class="group-h">Эффекты</div><div class="group">');
      h.push('<div class="row"><span class="rl"><span class="rt">Эффекты интерфейса</span><span class="rs">Сдержанные: без размытия и пружин, анимации короче</span></span>');
      h.push('<div class="seg mini" role="radiogroup" aria-label="Эффекты интерфейса"><span class="seg-pill" style="transform:translateX(' + (red ? 100 : 0) + '%)"></span>');
      h.push('<button class="' + (red ? '' : 'on') + '" role="radio" aria-checked="' + !red + '" data-act="fx" data-arg="full">Полные</button><button class="' + (red ? 'on' : '') + '" role="radio" aria-checked="' + red + '" data-act="fx" data-arg="reduced">Сдержанные</button></div></div>');
      h.push(row('Стекло над видео', 'Панель плеера, меню и окна полупрозрачные', tg('glass', 'Стекло над видео')));
      h.push('<div class="row"><span class="rl"><span class="rt">Цвет акцента</span></span><div class="sws">');
      [['#4B63E6', 'Синий'], ['#2A8462', 'Зелёный'], ['#B4513C', 'Терракотовый']].forEach((w) => {
        h.push('<button class="sw' + (w[0] === S.acc ? ' on' : '') + '" style="color:' + w[0] + '" data-act="acc" data-arg="' + w[0] + '" aria-label="' + w[1] + '" aria-pressed="' + (w[0] === S.acc) + '"><span style="background:' + w[0] + '"></span></button>');
      });
      h.push('</div></div></div><p class="foot">Если в системе включено уменьшение движения или прозрачности, эффекты становятся сдержанными сами.</p>');
    }
    h.push('</div></section>');
    return h.join('');
  }

  // ---------- Патч DOM ----------
  const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-key') : null);
  function morph(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    for (let i = a.attributes.length - 1; i >= 0; i--) { const n = a.attributes[i].name; if (!b.hasAttribute(n)) a.removeAttribute(n); }
    for (let i = 0; i < b.attributes.length; i++) { const at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    if (a.tagName === 'INPUT' && a !== document.activeElement) { const v = b.getAttribute('value') || ''; if (a.value !== v) a.value = v; }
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
    const cur = mount.firstElementChild;
    if (!cur) mount.appendChild(next); else morph(cur, next);
  }
  let raf = 0;
  function set(p) { Object.assign(S, p); if (!raf) { raf = 1; queueMicrotask(() => { raf = 0; render(); }); } }

  // ---------- Поведение ----------
  function toast(text, who) {
    const id = Math.floor(Math.random() * 1e9);
    set({ toasts: S.toasts.concat([{ id: id, text: text, who: who }]).slice(-3) });
    setTimeout(() => set({ toasts: S.toasts.map((t) => (t.id === id ? Object.assign({}, t, { out: true }) : t)) }), 3600);
    setTimeout(() => set({ toasts: S.toasts.filter((t) => t.id !== id) }), 3850);
  }
  function closeMenu() {
    if (!S.menu) return;
    set({ menuOut: true });
    setTimeout(() => set({ menu: false, menuOut: false }), 150);
  }
  function closeDlg() {
    set({ dlgOut: true });
    setTimeout(() => set({ dialog: null, dlgOut: false }), 170);
  }
  function send() {
    const t = S.text.trim();
    if (!t) return;
    const d = new Date();
    const time = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    const list = (S.msgs[S.room] || []).concat([{ id: 'm' + msgSeq++, who: 0, text: t, time: time }]);
    const msgs = Object.assign({}, S.msgs);
    msgs[S.room] = list;
    const inp = document.getElementById('msg-in');
    if (inp) inp.value = '';
    set({ msgs: msgs, text: '' });
  }

  const A = {
    create: () => set({ room: 1, screen: 'pick', menu: false }),
    openSettings: () => set({ dialog: 'settings', dlgOut: false, menu: false }),
    room: (i) => { i = +i; set({ room: i, screen: D.rooms[i].screen, menu: false, auto: false }); },
    join: () => set({ room: 0, screen: 'waiting', auto: true, autoAt: Date.now() }),
    openInvite: () => set({ dialog: 'invite', dlgOut: false, menu: false, copied: false }),
    startPlay: () => set({ screen: 'play', playing: true }),
    togglePlay: () => set({ playing: !S.playing }),
    closeMenu: closeMenu,
    toggleMenu: () => (S.menu ? closeMenu() : set({ menu: true, menuOut: false })),
    q: (v) => { set({ q: v }); closeMenu(); },
    track: (a, e, el) => { const r = el.getBoundingClientRect(); set({ pos: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * DUR }); },
    tab: (v) => set({ tab: v }),
    send: send,
    closeDlg: closeDlg,
    copy: () => { set({ copied: true }); setTimeout(() => set({ copied: false }), 2200); },
    sec: (i) => set({ sec: +i }),
    tg: (k) => { const t = Object.assign({}, S.t); t[k] = !t[k]; set({ t: t }); },
    fx: (v) => set({ fx: v }),
    acc: (c) => set({ acc: c })
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && A[el.dataset.act]) A[el.dataset.act](el.dataset.arg, e, el);
  });
  document.addEventListener('input', (e) => {
    const m = e.target.dataset && e.target.dataset.model;
    if (m) set({ [m]: e.target.value });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'msg-in') send();
    if (e.key === 'Enter' && e.target.id === 'code-in') A.join();
    if (e.key === 'Escape') { if (S.menu) closeMenu(); else if (S.dialog) closeDlg(); }
  });
  let lastMv = 0;
  document.addEventListener('mousemove', (e) => {
    if (!e.target.closest || !e.target.closest('.stage')) return;
    const now = Date.now();
    if (now - lastMv > 250 || S.idle) { lastMv = now; set({ moved: now, idle: false }); }
  });

  let n = 0;
  setInterval(() => {
    n++;
    // Кто говорит: смена примерно раз в 4 с. Уровень сглаживается за 215 мс, порог «говорит» — 0,2.
    const slot = Math.floor(n / 34) % 5;
    const talk = [[1], [1], [2], [], [1, 3]][slot];
    const k = 1 - Math.exp(-120 / 215);
    const upd = { lv: S.lv.map((v, i) => v + ((talk.indexOf(i) >= 0 ? 0.3 + Math.random() * 0.65 : 0) - v) * k) };
    if (S.playing && S.screen === 'play') upd.pos = Math.min(DUR, S.pos + 0.12);
    upd.idle = S.playing && S.moved > 0 && Date.now() - S.moved > 2600 && !S.menu;
    if (S.auto && S.screen === 'waiting' && Date.now() - S.autoAt > 3800) {
      upd.screen = 'play'; upd.auto = false;
      setTimeout(() => toast('Вы в комнате «Пятничное кино»'), 400);
    }
    if (SCR === 'room' && n % 100 === 8) toast('Глеб в комнате', 3);
    set(upd);
  }, 120);

  render();
})();
