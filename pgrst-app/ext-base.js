/* ext-base.js — پایهٔ افزونه‌ها: ثبت نماها، خروجی‌گیر متن/HTML/چاپ، IndexedDB، پشتیبان و بازیابی */
(function () {
  const E = (window.EXT = {
    views: {}, acts: {}, inputs: [], after: [], docs: {}, imgCache: {},
    state: { plan: 'profile', guide: 'tests', notes: 'list', noteId: null, nq: '', ns: '' }
  });

  /* ---------- ابزارهای عمومی ---------- */
  E.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  E.fa = n => Number(n).toLocaleString('fa-IR');
  E.load = (k, d) => Core.storage.get(k, d);
  E.save = (k, v) => { if (!Core.storage.set(k, v)) E.toast('حافظه پر است؛ ذخیره نشد'); };
  E.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  E.onInput = e => E.inputs.forEach(f => { try { f(e); } catch (err) { console.error(err); } });
  E.opts = (list, cur) => list.map(([v, l]) => `<option value="${E.esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${E.esc(l)}</option>`).join('');
  E.seg = (m, list) => `<div class="seg">${list.map(([k, l]) => `<button class="${E.state[m] === k ? 'on' : ''}" data-act="x_sub" data-m="${m}" data-s="${k}">${l}</button>`).join('')}</div>`;
  E.today = () => new Date().toLocaleDateString('fa-IR');

  /* ناوبری پنج‌تایی؛ هر گروه چند صفحهٔ موجود را در بر می‌گیرد */
  E.groups = [['home', '🏠', 'خانه', ['home']], ['study', '📚', 'مطالعه', ['topics', 'session', 'plan', 'notes']], ['assist', '🧭', 'دستیار', ['coach', 'guide']], ['progress', '📈', 'پیشرفت', ['log']], ['profile', '👤', 'پروفایل', ['profile']]];
  E.subLabels = { home: 'خانه', topics: 'مباحث', session: 'جلسه', plan: 'برنامه‌ریز', notes: 'دفترچه', coach: 'مربی PQRST', guide: 'هدایت تحصیلی', log: 'گزارش', profile: 'پروفایل' };
  E.lastTab = {};
  E.groupOf = t => (E.groups.find(g => g[3].indexOf(t) >= 0) || E.groups[0])[0];

  E.toast = m => {
    let t = document.getElementById('xtoast');
    if (!t) { t = document.createElement('div'); t.id = 'xtoast'; t.className = 'xtoast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = m; t.classList.add('on');
    clearTimeout(E._tt); E._tt = setTimeout(() => t.classList.remove('on'), 2300);
  };

  E.acts.x_sub = b => { E.state[b.dataset.m] = b.dataset.s; render(); window.scrollTo(0, 0); };

  /* ---------- سازندهٔ سند (یک مدل → متن + HTML) ---------- */
  const cellH = c => (c && typeof c === 'object' && c.html !== undefined) ? c.html : E.esc(c);
  const cellT = c => (c && typeof c === 'object') ? (c.text !== undefined ? c.text : String(c.html).replace(/<[^>]+>/g, '')) : String(c ?? '');
  E.mk = (blocks, title, file) => {
    let h = '', t = '';
    blocks.forEach(b => {
      if (b.h1 !== undefined) { h += `<h1>${E.esc(b.h1)}</h1>`; t += b.h1 + '\n' + '═'.repeat(Math.min(36, b.h1.length + 4)) + '\n'; }
      else if (b.meta !== undefined) { h += `<div class="meta">${E.esc(b.meta)}</div>`; t += b.meta + '\n'; }
      else if (b.h2 !== undefined) { h += `<h2>${E.esc(b.h2)}</h2>`; t += '\n■ ' + b.h2 + '\n'; }
      else if (b.h3 !== undefined) { h += `<h3>${E.esc(b.h3)}</h3>`; t += '\n● ' + b.h3 + '\n'; }
      else if (b.p !== undefined) { h += `<p>${E.esc(b.p).replace(/\n/g, '<br>')}</p>`; t += b.p + '\n'; }
      else if (b.ul) { h += '<ul>' + b.ul.map(x => `<li>${E.esc(x)}</li>`).join('') + '</ul>'; t += b.ul.map(x => '  • ' + x).join('\n') + '\n'; }
      else if (b.table) {
        const { head, rows } = b.table;
        h += '<table><thead><tr>' + head.map(x => `<th>${E.esc(x)}</th>`).join('') + '</tr></thead><tbody>' +
          rows.map(r => '<tr>' + r.map(c => `<td>${cellH(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
        t += head.join(' | ') + '\n' + rows.map(r => r.map(cellT).join(' | ')).join('\n') + '\n';
      }
      else if (b.html !== undefined) { h += b.html; t += (b.text || '') + '\n'; }
    });
    const foot = 'تولیدشده با «همراه هوشمند مطالعه PQRST» — ' + E.today();
    h += `<div class="foot">${foot}</div>`; t += '\n— ' + foot + '\n';
    return { title, file: file || 'export', body: h, text: t };
  };

  E.docCSS = `.doc{font-family:Vazirmatn,Tahoma,sans-serif;color:#111;background:#fff;line-height:1.9;max-width:820px;margin:0 auto;padding:18px;font-size:14px;direction:rtl;text-align:right}
.doc h1{font-size:22px;border-bottom:3px solid #b8892a;padding-bottom:6px;margin:0 0 4px}
.doc h2{font-size:17px;color:#7a5a10;margin:20px 0 6px;border-right:4px solid #d4a537;padding-right:8px}
.doc h3{font-size:15px;margin:12px 0 4px}
.doc .meta{color:#666;font-size:12px;margin-bottom:10px}
.doc p{margin:4px 0}
.doc table{width:100%;border-collapse:collapse;margin:6px 0 12px;font-size:13px}
.doc th,.doc td{border:1px solid #bbb;padding:5px 7px;text-align:right;vertical-align:top}
.doc th{background:#f3ead0}
.doc ul{margin:4px 0;padding-right:20px}
.doc img{max-width:100%;max-height:380px;border:1px solid #ccc;border-radius:6px;margin:4px 0}
.doc mark{padding:0 2px;border-radius:3px;color:#111}
.doc mark.h-y{background:#fff176}.doc mark.h-g{background:#b9f6ca}.doc mark.h-r{background:#ff8a80}.doc mark.h-b{background:#a7d8ff}
.doc tr,.doc .keep{break-inside:avoid}
.doc h2,.doc h3{break-after:avoid}
.doc .foot{margin-top:20px;color:#888;font-size:11px;border-top:1px solid #ddd;padding-top:6px}
@page{size:A4;margin:14mm}`;

  E.docHTML = (title, body) => `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E.esc(title)}</title><style>body{margin:0;background:#fff}${E.docCSS}</style></head><body><div class="doc">${body}</div></body></html>`;

  /* ---------- خروجی‌ها ---------- */
  E.copy = async t => {
    try { await navigator.clipboard.writeText(t); E.toast('متن کپی شد ✔'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); E.toast('متن کپی شد ✔'); } catch (_) { E.toast('کپی ممکن نشد'); }
      ta.remove();
    }
  };
  E.download = (name, mime, content, bom) => {
    const blob = new Blob([(bom ? '\ufeff' : '') + content], { type: mime + ';charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    E.toast('فایل آماده شد: ' + name);
  };
  E.print = async body => {
    let r = document.getElementById('printRoot');
    if (!r) { r = document.createElement('div'); r.id = 'printRoot'; document.body.appendChild(r); }
    r.innerHTML = '<div class="doc">' + body + '</div>';
    await Promise.all([...r.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : 0));
    setTimeout(() => window.print(), 60);
  };
  E.bar = (doc, arg) => `<div class="xbar"><button class="btn sm dim" data-act="x_copy" data-doc="${doc}" data-arg="${E.esc(arg || '')}">📋 کپی متن</button><button class="btn sm dim" data-act="x_txt" data-doc="${doc}" data-arg="${E.esc(arg || '')}">⬇ فایل متنی</button><button class="btn sm dim" data-act="x_html" data-doc="${doc}" data-arg="${E.esc(arg || '')}">⬇ فایل HTML</button><button class="btn sm" data-act="x_print" data-doc="${doc}" data-arg="${E.esc(arg || '')}">🖨 چاپ / PDF</button>${navigator.share ? `<button class="btn sm dim" data-act="x_share" data-doc="${doc}" data-arg="${E.esc(arg || '')}">↗ اشتراک</button>` : ''}</div>`;
  const getDoc = async b => { const d = E.docs[b.dataset.doc]; if (!d) { E.toast('خروجی یافت نشد'); return null; } return await d(b.dataset.arg || ''); };
  E.acts.x_copy = async b => { const r = await getDoc(b); r && E.copy(r.text); };
  E.acts.x_txt = async b => { const r = await getDoc(b); r && E.download(r.file + '.txt', 'text/plain', r.text, true); };
  E.acts.x_html = async b => { const r = await getDoc(b); r && E.download(r.file + '.html', 'text/html', E.docHTML(r.title, r.body), true); };
  E.acts.x_print = async b => { const r = await getDoc(b); r && E.print(r.body); };
  E.acts.x_share = async b => { const r = await getDoc(b); if (r && navigator.share) { try { await navigator.share({ title: r.title, text: r.text }); } catch (e) {} } };

  /* ---------- تصاویر (IndexedDB در Core) ---------- */
  E.idb = { put: (k, v) => Core.idb.putImg(k, v), get: k => Core.idb.getImg(k), del: k => Core.idb.delImg(k), all: () => Core.idb.allImgs() };
  E.getImg = async id => { if (E.imgCache[id]) return E.imgCache[id]; const v = await E.idb.get(id); if (v) E.imgCache[id] = v; return v; };
  E.compress = (file, max = 1280, q = 0.72) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    im.src = url;
  });

  /* ---------- پشتیبان و بازیابی (با اعتبارسنجی Core) ---------- */
  E.KEYS = Core.KEYS;
  E.exportBackup = async () => { const o = await Core.privacy.exportAll(); E.download('pqrst-backup.json', 'application/json', JSON.stringify(o)); Core.events.emit('backup_exported', {}); };
  E.acts.x_restore = () => { const f = document.getElementById('x_rf'); f && f.click(); };
  E.inputs.push(async e => {
    if (e.target.id !== 'x_rf' || e.type !== 'change') return;
    const f = e.target.files[0]; if (!f) return;
    try {
      if (f.size > 40e6) throw new Error('big');
      const r = Core.validateBackup(JSON.parse(await f.text()));
      if (!r.ok) throw new Error('bad');
      const msg = 'داده‌های فعلی با محتوای این پشتیبان جایگزین شود؟' + (r.errors.length ? '\n\nهشدار: ' + r.errors.slice(0, 4).join('، ') : '');
      if (!confirm(msg)) return;
      Core.storage.set('pq_restore_undo', { at: Date.now(), data: Object.fromEntries(Core.KEYS.map(k => [k, Core.storage.get(k, null)])) });
      Core.KEYS.forEach(k => { if (r.clean[k] !== undefined) Core.storage.set(k, r.clean[k]); });
      for (const k of Object.keys(r.clean.imgs)) await Core.idb.putImg(k, r.clean.imgs[k]);
      for (const x of r.clean.events) { try { await Core.idb.tx('events', 'readwrite', s => s.put(x)); } catch (err) {} }
      Core.storage.set('pq_schema', Core.SCHEMA);
      E.toast('بازیابی شد'); setTimeout(() => location.reload(), 600);
    } catch (err) { E.toast('فایل پشتیبان معتبر نیست'); }
  });

  /* ---------- استایل افزونه‌ها ---------- */
  const css = `
.seg{display:flex;gap:6px;overflow-x:auto;margin-bottom:12px;padding-bottom:2px;scrollbar-width:none}
.seg button{flex:none;background:var(--card2);color:var(--mut);border:1px solid var(--line);border-radius:99px;padding:6px 13px;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}
.seg button.on{background:linear-gradient(135deg,var(--gold),#b8892a);color:#14110a;font-weight:700;border-color:transparent}
.xbar{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.xbar .btn{flex:1 1 auto;min-width:44%}
.xtoast{position:fixed;bottom:92px;left:0;right:0;margin:auto;width:max-content;max-width:86vw;background:#000d;border:1px solid var(--gold);color:var(--gold2);padding:8px 16px;border-radius:99px;font-size:13px;opacity:0;pointer-events:none;transition:opacity .25s;z-index:30}
.xtoast.on{opacity:1}
.tw{overflow-x:auto;margin:6px 0}
table.tb{border-collapse:collapse;width:100%;font-size:12.5px;min-width:520px}
table.tb th,table.tb td{border:1px solid var(--line);padding:5px 7px;text-align:right;vertical-align:top}
table.tb th{background:var(--card2);color:var(--gold2);font-weight:600}
table.tb input{margin:0;padding:4px 6px;width:56px;font-size:13px;text-align:center}
.meter{height:8px;background:var(--card2);border-radius:9px;overflow:hidden;min-width:56px}
.meter i{display:block;height:100%;background:var(--gold)}
.dayc{border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin:8px 0;background:var(--card2)}
.dayc h3{margin:0 0 4px;font-size:14px;color:var(--gold2);display:flex;justify-content:space-between;gap:6px}
.slot{font-size:13px;margin-top:6px}
.slot>b{color:var(--gold2);font-size:12.5px}
.slot div{padding:1px 0}
.slot span{color:var(--mut);font-size:12px}
.qi{padding:10px 0;border-bottom:1px dashed var(--line);font-size:14px}
.qi:last-child{border:0}
.qo{display:flex;gap:6px;margin-top:6px}
.qo button{flex:1;background:var(--card2);color:var(--mut);border:1px solid var(--line);border-radius:10px;padding:8px 2px;font:inherit;font-size:12px;cursor:pointer}
.qo button.on{background:var(--gold);color:#14110a;border-color:transparent;font-weight:700}
.rng{display:flex;align-items:center;gap:10px}
.rng input{flex:1;margin:0;accent-color:var(--gold);padding:0}
.rng b{min-width:22px;text-align:center;color:var(--gold2)}
.fcard{border-top:1px dashed var(--line);padding:10px 0;font-size:13.5px}
.fcard:first-of-type{border:0}
.hl{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.hl button{border:0;border-radius:99px;padding:6px 13px;font:inherit;font-size:12px;cursor:pointer;color:#111}
.hl .hy{background:#f5e27a}.hl .hg{background:#8fe3a8}.hl .hr{background:#ff9b8f}.hl .hb{background:#8ec9f5}.hl .hx{background:var(--card2);color:var(--txt);border:1px solid var(--line)}
mark.h-y,mark.h-g,mark.h-r,mark.h-b{color:#111;border-radius:3px;padding:0 2px}
mark.h-y{background:#f5e27a}mark.h-g{background:#8fe3a8}mark.h-r{background:#ff9b8f}mark.h-b{background:#8ec9f5}
.nprev{background:var(--card2);border-radius:10px;padding:10px;font-size:14px;min-height:42px;line-height:2}
.nimg{display:inline-block;width:46%;margin:4px 1%;vertical-align:top}
.nimg img{width:100%;height:110px;object-fit:cover;border-radius:10px;border:1px solid var(--line);background:var(--card2)}
.nimg input{font-size:12px;padding:6px 8px;margin-top:4px}
.nrow{display:flex;gap:6px;align-items:center;margin-bottom:6px}
.nrow input{margin:0;padding:8px}
.nrow .x{flex:none;width:34px;padding:6px 0}
.nrow input:nth-child(1){flex:2}.nrow input:nth-child(2){flex:2}.nrow input:nth-child(3){flex:1}
details>summary{cursor:pointer;color:var(--gold2);font-size:13px;padding:4px 0}
nav button{font-size:10.5px!important}nav button span{font-size:18px!important}
html{--fz:1}
#app{zoom:var(--fz)}
html.hc{--mut:#d6dae2;--line:#5b6270;--card2:#262b34}
html.hc .chip,html.hc .tip{color:#e6e8ee}
.hl2{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.cons{position:fixed;inset:0;background:#000d;z-index:50;display:flex;align-items:center;justify-content:center;padding:16px}
.cons>div{background:var(--card);border:1px solid var(--gold);border-radius:18px;padding:18px;max-width:440px;max-height:90vh;overflow:auto}
.sug{border-right:3px solid var(--gold);background:var(--card2);border-radius:10px;padding:10px 12px}
.why{font-size:12.5px;color:var(--mut);margin-top:4px}
.ai{border:1px dashed var(--gold);border-radius:10px;padding:8px 10px;margin:6px 0;font-size:13.5px;background:var(--card2)}
#printRoot{display:none}
@media print{body{background:#fff!important;padding:0!important}body>*:not(#printRoot){display:none!important}#printRoot{display:block!important}}
${E.docCSS}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
