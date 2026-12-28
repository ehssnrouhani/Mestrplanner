/* notes.js — دفترچهٔ یادداشت خلاصه‌های درسی: هایلایت متن، ثبت اعداد و ثابت‌ها، ورودی تصویر، خروجی متنی و HTML */
(function () {
  const { esc, fa, load, save, uid } = EXT;
  let notes = null;
  const NS = () => notes || (notes = load('pq_notes', []));
  const SN = () => save('pq_notes', notes);
  const cur = () => NS().find(x => x.id === EXT.state.noteId);

  const MK = /\[\[([ygrb]):([\s\S]*?)\]\]/g;
  const hl = t => esc(t).replace(MK, (m, c, x) => `<mark class="h-${c}">${x}</mark>`).replace(/\n/g, '<br>');
  const plain = t => String(t || '').replace(MK, '$2');
  const txt = t => String(t || '').replace(MK, '【$2】');
  const isEmpty = n => !n.title && !n.body && !(n.nums || []).some(x => x.l || x.v) && !(n.imgs || []).length;

  function hydrate() {
    document.querySelectorAll('img[data-img]').forEach(async im => { const u = await EXT.getImg(im.dataset.img); if (u) im.src = u; });
  }
  EXT.after.push(t => { if (t === 'notes') hydrate(); });

  /* ---------- نماها ---------- */
  EXT.views.notes = () => EXT.state.noteId ? vEdit() : vList();

  function card(n) {
    const sn = plain(n.body).replace(/\s+/g, ' ').slice(0, 90);
    return `<section class="card tcard"><div class="top"><div><b>${esc(n.title || 'بدون عنوان')}</b><div>${n.subject ? `<span class="chip">${esc(n.subject)}</span>` : ''}${n.topic ? `<span class="chip n">${esc(n.topic)}</span>` : ''}</div></div></div>
    ${sn ? `<div style="font-size:13px;color:var(--mut)">${esc(sn)}${plain(n.body).length > 90 ? '…' : ''}</div>` : ''}
    <div style="font-size:12px;color:var(--mut)">${(n.imgs || []).length ? '📷 ' + fa(n.imgs.length) + ' · ' : ''}${(n.nums || []).filter(x => x.l || x.v).length ? '🔢 ' + fa(n.nums.filter(x => x.l || x.v).length) + ' · ' : ''}${new Date(n.up).toLocaleDateString('fa-IR')}</div>
    <div class="acts"><button class="btn sm" data-act="n_open" data-id="${esc(n.id)}">باز کردن</button><button class="btn sm dim" data-act="n_del" data-id="${esc(n.id)}">حذف</button></div></section>`;
  }
  function listHTML() {
    const q = EXT.state.nq.trim().toLowerCase(), s = EXT.state.ns;
    const L = NS().filter(n => (!s || n.subject === s) && (!q || [n.title, n.subject, n.topic, plain(n.body)].join(' ').toLowerCase().includes(q))).sort((a, b) => b.up - a.up);
    return L.length ? L.map(card).join('') : '<div class="empty">یادداشتی یافت نشد.<br>با «یادداشت جدید» خلاصهٔ نکات درسی را بنویسید.</div>';
  }
  function vList() {
    const subs = [...new Set(NS().map(n => n.subject).filter(Boolean))];
    return `<section class="card"><button class="btn" data-act="n_new">＋ یادداشت جدید</button>
    <div class="row" style="margin-top:10px"><label>جستجو<input id="n_q" value="${esc(EXT.state.nq)}" placeholder="عنوان یا متن…"></label><label>درس<select data-m="ns"><option value="">همه</option>${subs.map(s => `<option ${s === EXT.state.ns ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label></div></section>
    <div id="n_list">${listHTML()}</div>${NS().length ? EXT.bar('nall', EXT.state.ns) : ''}`;
  }

  function numsHTML(n) {
    return (n.nums || []).map((x, i) => `<div class="nrow"><input data-m="nn" data-f="nl" data-i="${i}" value="${esc(x.l)}" placeholder="نام (مثلاً g)"><input data-m="nn" data-f="nv" data-i="${i}" value="${esc(x.v)}" inputmode="decimal" placeholder="مقدار" style="direction:ltr;text-align:center"><input data-m="nn" data-f="nu" data-i="${i}" value="${esc(x.u)}" placeholder="واحد"><button class="btn sm dim x" data-act="n_delnum" data-i="${i}">✕</button></div>`).join('') || '<div class="tip" style="margin:0 0 6px">ثابت‌ها، تاریخ‌ها، فرمول‌های عددی و اعداد مهم را اینجا ثبت کنید.</div>';
  }
  function imgsHTML(n) {
    return (n.imgs || []).map((im, i) => `<div class="nimg"><img data-img="${esc(im.id)}" alt=""><input data-m="nn" data-f="ic" data-i="${i}" value="${esc(im.cap)}" placeholder="توضیح تصویر"><button class="btn sm dim" style="width:100%;margin-top:4px" data-act="n_delimg" data-i="${i}">حذف</button></div>`).join('') || '<div class="tip" style="margin:0 0 6px">عکس صفحهٔ کتاب، تخته یا حل مسئله را اضافه کنید.</div>';
  }

  function vEdit() {
    const n = cur(); if (!n) { EXT.state.noteId = null; return vList(); }
    const subs = [...new Set(topics.map(t => t.sub).filter(Boolean).concat(NS().map(x => x.subject).filter(Boolean)))];
    return `<section class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">یادداشت</h2><button class="btn sm dim" data-act="n_back">◀ فهرست</button></div>
    <label style="margin-top:8px">عنوان<input data-m="nn" data-f="title" value="${esc(n.title)}" placeholder="مثلاً: خلاصهٔ قانون دوم نیوتن"></label>
    <div class="row"><label>درس<input list="n_subs" data-m="nn" data-f="subject" value="${esc(n.subject)}"><datalist id="n_subs">${subs.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label><label>مبحث<input list="n_tops" data-m="nn" data-f="topic" value="${esc(n.topic)}"><datalist id="n_tops">${topics.map(t => `<option value="${esc(t.name)}">`).join('')}</datalist></label></div></section>
    <section class="card"><h2>متن و هایلایت</h2><div class="tip" style="margin:0">بخشی از متن را در کادر انتخاب کنید و رنگ را بزنید.</div>
    <div class="hl"><button class="hy" data-act="n_hl" data-c="y">زرد: مهم</button><button class="hg" data-act="n_hl" data-c="g">سبز: تعریف</button><button class="hr" data-act="n_hl" data-c="r">قرمز: دام و خطا</button><button class="hb" data-act="n_hl" data-c="b">آبی: فرمول و عدد</button><button class="hx" data-act="n_hl" data-c="x">حذف هایلایت</button></div>
    <textarea id="n_body" data-m="nn" data-f="body" style="min-height:190px" placeholder="خلاصهٔ نکات…">${esc(n.body)}</textarea>
    <div class="tip" style="margin-bottom:4px">پیش‌نمایش:</div><div class="nprev" id="n_prev">${hl(n.body)}</div></section>
    <section class="card"><h2>اعداد و ثابت‌ها</h2><div id="n_nums">${numsHTML(n)}</div><button class="btn sm dim" data-act="n_addnum">＋ ردیف جدید</button></section>
    <section class="card"><h2>تصاویر</h2><div id="n_imgs">${imgsHTML(n)}</div><div class="row" style="margin-top:8px"><button class="btn sm dim" data-act="n_pick" data-cam="0">🖼 از گالری</button><button class="btn sm dim" data-act="n_pick" data-cam="1">📷 دوربین</button></div>
    <input type="file" id="n_f0" accept="image/*" multiple hidden><input type="file" id="n_f1" accept="image/*" capture="environment" hidden></section>
    ${EXT.bar('nnote', n.id)}
    <div class="row"><button class="btn" data-act="n_back">✔ ذخیره و بازگشت</button><button class="btn ghost" data-act="n_del" data-id="${esc(n.id)}">حذف یادداشت</button></div>`;
  }

  /* ---------- اکشن‌ها ---------- */
  const mkNote = (o) => Object.assign({ id: uid(), title: '', subject: '', topic: '', body: '', nums: [], imgs: [], at: Date.now(), up: Date.now() }, o);
  const open = id => { EXT.state.noteId = id; render(); window.scrollTo(0, 0); };
  EXT.acts.n_new = () => { const n = mkNote({}); NS().unshift(n); SN(); open(n.id); };
  EXT.acts.n_open = b => open(b.dataset.id);
  EXT.acts.n_back = () => {
    const n = cur();
    if (n && isEmpty(n)) { notes = NS().filter(x => x.id !== n.id); SN(); }
    EXT.state.noteId = null; render(); window.scrollTo(0, 0);
  };
  EXT.acts.n_del = async b => {
    if (!confirm('این یادداشت حذف شود؟')) return;
    const n = NS().find(x => x.id === b.dataset.id);
    if (n) for (const im of n.imgs || []) { await EXT.idb.del(im.id); delete EXT.imgCache[im.id]; }
    notes = NS().filter(x => x.id !== b.dataset.id); SN();
    if (EXT.state.noteId === b.dataset.id) EXT.state.noteId = null;
    render();
  };
  EXT.acts.n_addnum = () => {
    const n = cur(); if (!n) return;
    n.nums.push({ l: '', v: '', u: '' }); n.up = Date.now(); SN();
    document.getElementById('n_nums').innerHTML = numsHTML(n);
    const ins = document.querySelectorAll('#n_nums .nrow'); const last = ins[ins.length - 1]; if (last) last.querySelector('input').focus();
  };
  EXT.acts.n_delnum = b => { const n = cur(); if (!n) return; n.nums.splice(+b.dataset.i, 1); SN(); document.getElementById('n_nums').innerHTML = numsHTML(n); };
  EXT.acts.n_pick = b => { const f = document.getElementById('n_f' + b.dataset.cam); f && f.click(); };
  EXT.acts.n_delimg = async b => {
    const n = cur(); if (!n) return;
    const im = n.imgs.splice(+b.dataset.i, 1)[0]; SN();
    if (im) { await EXT.idb.del(im.id); delete EXT.imgCache[im.id]; }
    document.getElementById('n_imgs').innerHTML = imgsHTML(n); hydrate();
  };
  EXT.acts.n_hl = b => {
    const n = cur(), ta = document.getElementById('n_body'); if (!n || !ta) return;
    let s = ta.selectionStart, e2 = ta.selectionEnd; const c = b.dataset.c;
    if (s === e2) { EXT.toast('ابتدا بخشی از متن را انتخاب کنید'); return; }
    const body = ta.value, re = /\[\[([ygrb]):([\s\S]*?)\]\]/g; let m;
    const spans = []; while ((m = re.exec(body))) spans.push({ s: m.index, e: m.index + m[0].length });
    spans.forEach(sp => { if (sp.e > s && sp.s < e2) { s = Math.min(s, sp.s); e2 = Math.max(e2, sp.e); } });
    const sel = body.slice(s, e2).replace(/\[\[[ygrb]:([\s\S]*?)\]\]/g, '$1');
    const rep = c === 'x' ? sel : `[[${c}:${sel}]]`;
    ta.value = body.slice(0, s) + rep + body.slice(e2);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.setSelectionRange(s, s + rep.length); } catch (err) {}
  };
  EXT.acts.note_from = () => {
    if (!sess) return;
    const t = topics.find(x => x.id === sess.tid);
    const body = [[1, 'پرسش‌ها (Q)'], [2, 'نکات مطالعه (R)'], [3, 'بازگویی (S)'], [4, 'نقاط ضعف (T)']].map(([k, l]) => sess.data[k] ? l + ':\n' + sess.data[k] : '').filter(Boolean).join('\n\n');
    const n = mkNote({ title: sess.name, subject: t ? (t.sub || '') : '', topic: sess.name, body });
    NS().unshift(n); SN(); tab = 'notes'; EXT.state.noteId = n.id; render(); window.scrollTo(0, 0);
  };

  /* ---------- رویدادها ---------- */
  EXT.inputs.push(async e => {
    const t = e.target, d = t.dataset || {};
    if (t.id === 'n_q' && e.type === 'input') { EXT.state.nq = t.value; const l = document.getElementById('n_list'); if (l) l.innerHTML = listHTML(); return; }
    if (d.m === 'ns' && e.type === 'change') { EXT.state.ns = t.value; render(); return; }
    if (d.m === 'nn' && (e.type === 'input' || e.type === 'change')) {
      const n = cur(); if (!n) return;
      const f = d.f, i = +d.i;
      if (f === 'title' || f === 'subject' || f === 'topic' || f === 'body') n[f] = t.value;
      else if (f === 'nl' || f === 'nv' || f === 'nu') { if (n.nums[i]) n.nums[i][{ nl: 'l', nv: 'v', nu: 'u' }[f]] = t.value; }
      else if (f === 'ic') { if (n.imgs[i]) n.imgs[i].cap = t.value; }
      n.up = Date.now(); SN();
      if (f === 'body') { const p = document.getElementById('n_prev'); if (p) p.innerHTML = hl(n.body); }
      return;
    }
    if ((t.id === 'n_f0' || t.id === 'n_f1') && e.type === 'change') {
      const n = cur(); if (!n) return;
      const files = [...t.files]; t.value = '';
      for (const f of files) {
        try { const url = await EXT.compress(f); const id = uid(); await EXT.idb.put(id, url); EXT.imgCache[id] = url; n.imgs.push({ id, cap: '' }); }
        catch (err) { EXT.toast('تصویر خوانده نشد'); }
      }
      n.up = Date.now(); SN();
      const box = document.getElementById('n_imgs'); if (box) { box.innerHTML = imgsHTML(n); hydrate(); }
    }
  });

  /* ---------- خروجی‌ها ---------- */
  async function noteBlocks(n) {
    const bl = [{ h2: n.title || 'بدون عنوان' }, { meta: [n.subject, n.topic, new Date(n.up).toLocaleDateString('fa-IR')].filter(Boolean).join(' · ') }];
    if (n.body) bl.push({ html: `<p>${hl(n.body)}</p>`, text: txt(n.body) });
    const nums = (n.nums || []).filter(x => x.l || x.v);
    if (nums.length) bl.push({ h3: 'اعداد و ثابت‌ها' }, { table: { head: ['نام', 'مقدار', 'واحد'], rows: nums.map(x => [x.l || '—', { html: `<span dir="ltr">${esc(x.v)}</span>`, text: x.v }, x.u || '—']) } });
    for (const im of n.imgs || []) {
      const u = await EXT.getImg(im.id);
      bl.push({ html: u ? `<div class="keep"><img src="${u}" alt=""><div class="meta">${esc(im.cap)}</div></div>` : '', text: `[تصویر${im.cap ? ': ' + im.cap : ''}]` });
    }
    return bl;
  }
  EXT.docs.nnote = async id => {
    const n = NS().find(x => x.id === id);
    if (!n) return EXT.mk([{ p: 'یادداشت یافت نشد.' }], 'یادداشت', 'note');
    const bl = await noteBlocks(n);
    return EXT.mk([{ h1: n.title || 'یادداشت' }, ...bl.slice(1)], n.title || 'یادداشت', 'note');
  };
  EXT.docs.nall = async s => {
    const L = NS().filter(n => !s || n.subject === s).sort((a, b) => b.up - a.up);
    const bl = [{ h1: 'دفترچهٔ خلاصه‌ها' + (s ? ' — ' + s : '') }, { meta: `تاریخ تهیه: ${EXT.today()} · ${fa(L.length)} یادداشت` }];
    for (const n of L) bl.push(...await noteBlocks(n));
    return EXT.mk(bl, 'دفترچهٔ خلاصه‌ها', 'notebook');
  };
})();
