/* shell.js — صفحهٔ خانه، پروفایل، پیشرفت (گزارش‌های توضیح‌پذیر)، رضایت‌نامه و دسترس‌پذیری */
(function () {
  const { esc, fa, load, save } = EXT;
  const fd = t => new Date(t).toLocaleDateString('fa-IR', { weekday: 'long', month: 'long', day: 'numeric' });

  /* ---------- پیشنهاد دستیار (قاعده‌محور، با دلیل؛ قابل رد) ---------- */
  function suggestion() {
    if (sess && !sess.done) return { k: 'resume', t: `ادامهٔ جلسهٔ «${sess.name}»`, why: 'جلسهٔ نیمه‌کاره دارید؛ ادامهٔ همان‌جا هزینهٔ تغییر تمرکز را کم می‌کند.', btn: `<button class="btn sm" data-sug="resume" data-tab="session">ادامه</button>` };
    const due = dueList();
    if (due.length) {
      const x = due[0], late = Math.round((Core.sod(Date.now()) - x.due) / 864e5), lq = x.hist && x.hist.length ? x.hist[x.hist.length - 1].q : null;
      return { k: 'review', t: `مرور «${x.name}»`, why: `${late > 0 ? fa(late) + ' روز از موعد مرور گذشته است' : 'امروز موعد مرور است'}؛ فاصلهٔ فعلی ${fa(x.interval)} روز${lq !== null ? ' و آخرین بازیابی ' + fa(lq) + ' از ۵' : ''}. مرور به‌موقع فراموشی را کم می‌کند.`, btn: `<button class="btn sm" data-sug="review" data-act="rstart" data-r="${esc(x.id)}">▶ شروع مرور</button>` };
    }
    const st = EXT.planStatus && EXT.planStatus();
    if (st && st.today) {
      const t = st.today.tasks.find(x => !x.done);
      if (t) return { k: 'task', t: `کار بعدی برنامهٔ امروز: ${t.name}${t.stage ? ' — ' + t.stage : ''}`, why: `این مورد (${fa(t.min)} دقیقه) در برنامه‌ای است که خودتان تأیید کرده‌اید.`, btn: t.tid ? `<button class="btn sm" data-sug="task" data-act="start" data-id="${esc(t.tid)}">▶ شروع جلسه</button>` : '' };
    }
    if (!topics.length) return { k: 'add', t: 'یک مبحث اضافه کنید', why: 'برای ساخت برنامه و جلسهٔ PQRST حداقل یک مبحث لازم است.', btn: `<button class="btn sm" data-sug="add" data-tab="topics">افزودن مبحث</button>` };
    if (!st) return { k: 'plan', t: 'برنامهٔ هفتگی بسازید و تأیید کنید', why: 'برنامه‌ای ذخیره نشده است؛ پس از تأیید، کارهای هر روز همین‌جا تیک می‌خورند.', btn: `<button class="btn sm" data-sug="plan" data-act="h_goplan">ساخت برنامه</button>` };
    return { k: 'micro', t: 'مأموریت ۵ دقیقه‌ای بازگویی', why: 'کار فوری ندارید؛ بازیابی کوتاه از حافظه بهترین استفاده از وقت کم است.', btn: `<button class="btn sm" data-sug="micro" data-act="h_micro">شروع</button>` };
  }

  EXT.views.home = () => {
    const p = Core.profile.get(), sg = suggestion(), hide = EXT.state.sugHide === sg.k;
    const sug = hide
      ? `<section class="card"><div class="tip" style="margin:0">پیشنهاد رد شد. هر زمان خواستید از تب «مطالعه» شروع کنید.</div></section>`
      : `<section class="card"><h2>🧭 پیشنهاد دستیار</h2><div class="sug"><b>${esc(sg.t)}</b><div class="why">چرا؟ ${esc(sg.why)}</div></div><div class="acts" style="margin-top:8px">${sg.btn}<button class="btn sm dim" data-act="h_rej" data-k="${sg.k}">رد کردن</button></div><div class="tip">این پیشنهاد با قواعد ساده و داده‌های همین دستگاه ساخته می‌شود، نه هوش مصنوعی؛ هر زمان بخواهید می‌توانید آن را رد کنید.</div></section>`;
    const st = EXT.planStatus && EXT.planStatus();
    let plan;
    if (!st) plan = `<section class="card"><h2>📅 برنامهٔ امروز</h2><div class="tip" style="margin:0">برنامه‌ای ذخیره نشده. از «مطالعه ← برنامه‌ریز» برنامه را بسازید و تأیید کنید.</div></section>`;
    else if (st.expired) plan = `<section class="card"><h2>📅 برنامهٔ امروز</h2><div class="tip" style="margin:0">برنامهٔ ذخیره‌شده به پایان رسید. برای دورهٔ بعد برنامهٔ تازه بسازید.</div><button class="btn sm ghost" data-act="h_goplan" style="margin-top:8px">ساخت برنامهٔ تازه</button></section>`;
    else if (st.idx < 0) plan = `<section class="card"><h2>📅 برنامهٔ امروز</h2><div class="tip" style="margin:0">برنامه از فردا یا بعد شروع می‌شود.</div></section>`;
    else {
      const T = st.today.tasks, done = T.filter(t => t.done).length;
      plan = `<section class="card"><h2>📅 برنامهٔ امروز <span class="chip n">${fa(done)} از ${fa(T.length)}</span></h2>${T.map(t => `<div class="ck" role="checkbox" aria-checked="${t.done}" tabindex="0" data-act="p_task" data-id="${esc(t.id)}"><span>${t.done ? '☑' : '☐'}</span><span style="${t.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(t.name)}${t.stage ? ' — ' + esc(t.stage) : ''} <small style="color:var(--mut)">(${esc(t.list)} · ${fa(t.min)} د)</small></span></div>`).join('') || '<div class="tip" style="margin:0">امروز کاری زمان‌بندی نشده.</div>'}
      ${st.overdue > 0 ? `<div class="sug" style="margin-top:8px"><b>${fa(st.overdue)} کار از روزهای قبل مانده است.</b><div class="why">اشکالی ندارد؛ برنامه را با ظرفیت فعلی از امروز دوباره می‌چینیم. تا وقتی خودتان تأیید نکنید چیزی تغییر نمی‌کند.</div><button class="btn sm" data-act="h_goplan" style="margin-top:6px">بازتنظیم از امروز…</button></div>` : ''}</section>`;
    }
    const mic = `<section class="card"><h2>⚡ مأموریت خرد</h2><div class="tip" style="margin:0 0 8px">حدود ۵ دقیقه: بازگویی از حافظه (S) و یک آزمون کوتاه (T) روی ${dueList().length ? 'مبحثِ سررسیده' : 'یکی از مباحث شما'}.</div><button class="btn sm" data-act="h_micro">شروع مأموریت</button></section>`;
    let cont = '';
    if (sess && !sess.done) cont = `<section class="card"><h2>↩ ادامهٔ آخرین فعالیت</h2><div>جلسهٔ «${esc(sess.name)}» — مرحلهٔ ${STG[sess.step].k}</div><button class="btn sm" data-tab="session" style="margin-top:8px">ادامه</button></section>`;
    else { const N = load('pq_notes', []).slice().sort((a, b) => b.up - a.up)[0]; if (N) cont = `<section class="card"><h2>↩ آخرین یادداشت</h2><div>${esc(N.title || 'بدون عنوان')}</div><button class="btn sm dim" data-act="n_open" data-id="${esc(N.id)}" data-tab="notes" style="margin-top:8px">باز کردن</button></section>`; }
    return `<h2 style="margin:4px 4px 10px;font-size:17px;color:var(--gold2)">سلام${p.name ? ' ' + esc(p.name) : ''} 👋</h2>${sug}${plan}${viewDue()}${mic}${cont}`;
  };

  document.addEventListener('click', e => { const b = e.target.closest('[data-sug]'); if (b) Core.events.emit('suggestion_accepted', { k: b.dataset.sug }); }, true);
  EXT.acts.h_rej = b => { EXT.state.sugHide = b.dataset.k; Core.events.emit('suggestion_rejected', { k: b.dataset.k }); render(); };
  EXT.acts.h_goplan = () => { EXT.state.plan = 'plan'; tab = 'plan'; render(); window.scrollTo(0, 0); };
  EXT.acts.h_micro = () => {
    const due = dueList(); let t = null;
    if (due.length) t = { id: due[0].tid, name: due[0].name, nat: due[0].nat }; else if (topics.length) t = topics[Math.floor(Math.random() * topics.length)];
    if (!t) { EXT.toast('ابتدا یک مبحث اضافه کنید'); return; }
    if (sess && !sess.done && !confirm('جلسهٔ فعلی جایگزین شود؟')) return;
    sess = { tid: t.id || null, name: t.name, nat: t.nat, nature: t.nat, total: 10, step: 3, left: null, endAt: null, run: false, checks: {}, data: {}, score: 70, startedAt: Date.now(), done: false, micro: true };
    S_(); Core.events.emit('micro_started', { name: t.name }); wake(); tab = 'session'; render(); window.scrollTo(0, 0);
  };
  /* برای دکمه‌هایی که هم data-act و هم data-tab دارند (باز کردن یادداشت) */
  document.addEventListener('click', e => { const b = e.target.closest('[data-act="n_open"][data-tab]'); if (b) { tab = 'notes'; } }, true);

  /* ---------- پیشرفت: زمان جدا از شواهد، با عدم‌قطعیت ---------- */
  function progressHTML() {
    const day = Core.DAY, today = Core.sod(Date.now());
    const byDay = {}; logs.forEach(l => { const k = Core.sod(l.at); (byDay[k] = byDay[k] || []).push(l); });
    let streak = 0, d = byDay[today] ? today : today - day; while (byDay[d]) { streak++; d -= day; }
    const wk = logs.filter(l => l.at >= today - 6 * day), wmin = wk.reduce((a, b) => a + b.min, 0), wavg = wk.length ? Math.round(wk.reduce((a, b) => a + b.score, 0) / wk.length) : null;
    const bars = Array.from({ length: 14 }, (_, i) => { const k = today - (13 - i) * day, m = (byDay[k] || []).reduce((a, b) => a + b.min, 0); return m; }), mx = Math.max(30, ...bars);
    const chart = `<div style="display:flex;align-items:flex-end;gap:3px;height:60px" role="img" aria-label="دقیقه‌های مطالعه در ۱۴ روز اخیر">${bars.map(m => `<i style="flex:1;background:${m ? 'var(--gold)' : 'var(--line)'};height:${Math.max(4, Math.round(m / mx * 100))}%;border-radius:3px"></i>`).join('')}</div>`;
    const rv = Core.review.items(), rq = []; rv.forEach(r => (r.hist || []).forEach(h => { if (h.at >= today - 6 * day) rq.push(h.q); }));
    const rAvg = rq.length ? (rq.reduce((a, b) => a + b, 0) / rq.length) : null, overdue = Core.review.due(today - 1).length;
    const trend = topics.map(t => { const L = logs.filter(l => l.name === t.name); if (L.length < 2) return null; const a = L[L.length - 1].score, b = L[L.length - 2].score, df = a - b; return `<div class="hrow"><span>${esc(t.name)}<br><small style="color:var(--mut)">${fa(L.length)} جلسه${L.length < 3 ? ' · داده کم' : ''}</small></span><b>${df > 8 ? '↗ رو به بهبود' : df < -8 ? '↘ افت' : '→ تقریباً پایدار'} <small style="color:var(--mut)">(${fa(b)}٪ ← ${fa(a)}٪)</small></b></div>`; }).filter(Boolean).join('');
    const cl = load('pq_coachlog', []), ec = {}; cl.forEach(s => Object.keys(s.causes || {}).forEach(k => { ec[k] = (ec[k] || 0) + s.causes[k]; }));
    const names = { forget: 'فراموشی', concept: 'اشتباه مفهومی', partial: 'برداشت ناقص', careless: 'بی‌دقتی' }, tot = Object.values(ec).reduce((a, b) => a + b, 0);
    const errs = tot ? Object.keys(ec).map(k => `<div class="nb"><span style="width:90px">${names[k]}</span><div class="bar"><i style="width:${Math.round(ec[k] / tot * 100)}%"></i></div><span>${fa(ec[k])}</span></div>`).join('') + '<div class="tip">برچسب‌ها را خودتان تأیید کرده‌اید؛ تشخیص قطعی نیستند.</div>' : '';
    return `<section class="card"><h2>🕒 زمان (حضور)</h2><div class="stat"><div><b>${fa(streak)}</b><small>روز پیاپی</small></div><div><b>${fa(wmin)}</b><small>دقیقه در ۷ روز</small></div><div><b>${fa(wk.length)}</b><small>جلسه در ۷ روز</small></div></div>${chart}<div class="tip" style="margin:6px 0 0">میله‌ها: دقیقه‌های ۱۴ روز اخیر.</div></section>
    <section class="card"><h2>🎯 شواهد یادگیری</h2><div class="stat"><div><b>${wavg === null ? '—' : fa(wavg) + '٪'}</b><small>میانگین آزمون (۷ روز)</small></div><div><b>${rAvg === null ? '—' : fa(rAvg.toFixed(1))}</b><small>کیفیت مرور از ۵</small></div><div><b>${fa(overdue)}</b><small>مرور عقب‌افتاده</small></div></div>${wk.length && wk.length < 3 ? '<div class="tip">دادهٔ این هفته کم است؛ این اعداد تقریبی‌اند.</div>' : ''}<div class="tip">زمان حضور به‌تنهایی نشانهٔ تسلط نیست؛ اینجا نتیجهٔ آزمون و مرور جدا نشان داده می‌شود.</div></section>
    ${trend ? `<section class="card"><h2>روند هر مبحث</h2>${trend}<div class="tip">روند بر پایهٔ دو جلسهٔ آخر است و می‌تواند تغییر کند؛ برچسب ثابت نیست.</div></section>` : ''}
    ${errs ? `<section class="card"><h2>نوع خطاها (از مربی PQRST)</h2>${errs}</section>` : ''}`;
  }
  EXT.after.push(t => { if (t !== 'log') return; const s = document.querySelector('#app .seg'), h = progressHTML(); if (s) s.insertAdjacentHTML('afterend', h); else { const a = document.getElementById('app'); a && a.insertAdjacentHTML('afterbegin', h); } });

  /* ---------- پروفایل و حریم خصوصی ---------- */
  const GRADES = [['', '— انتخاب کنید —'], ['7', 'هفتم'], ['8', 'هشتم'], ['9', 'نهم'], ['10', 'دهم'], ['11', 'یازدهم'], ['12', 'دوازدهم'], ['other', 'سایر']];
  EXT.views.profile = () => {
    const p = Core.profile.get(), ai = Core.ai.status();
    return `<section class="card"><h2>👤 پروفایل یادگیری</h2><div class="tip" style="margin:0 0 8px">همهٔ این اطلاعات اختیاری است و فقط روی همین دستگاه می‌ماند. هر ابزار از همین پروفایل استفاده می‌کند تا دوباره وارد نکنید.</div>
    <label>نام (اختیاری)<input data-m="pf" data-f="name" value="${esc(p.name)}" maxlength="40" autocomplete="off"></label>
    <div class="row"><label>پایه<select data-m="pf" data-f="grade">${EXT.opts(GRADES, p.grade)}</select></label><label>زمان مطالعهٔ روزانه (دقیقه)<input type="number" inputmode="numeric" min="30" max="720" step="15" data-m="pf" data-f="dailyMin" value="${p.prefs.dailyMin}"></label></div>
    <div class="row"><label>زمان ترجیحی<select data-m="pf" data-f="time">${EXT.opts([['', '—'], ['morning', 'صبح'], ['noon', 'ظهر'], ['evening', 'عصر'], ['night', 'شب'], ['var', 'متغیر']], p.prefs.time)}</select></label><label>ساعات پرانرژی<select data-m="pf" data-f="energy">${EXT.opts([['', '—'], ['morning', 'صبح'], ['noon', 'ظهر'], ['evening', 'عصر'], ['night', 'شب'], ['var', 'متغیر']], p.prefs.energy)}</select></label></div>
    <label>اهداف (هر خط یک هدف)<textarea data-m="pf" data-f="goals" style="min-height:80px" placeholder="مثلاً: قبولی در آزمون فیزیک">${esc(p.goals.join('\n'))}</textarea></label></section>
    <section class="card"><h2>♿ دسترس‌پذیری</h2><label>اندازهٔ محتوا: <b id="fzv">${fa(Math.round(p.a11y.font * 100))}٪</b><input type="range" min="0.85" max="1.5" step="0.05" value="${p.a11y.font}" data-m="pf" data-f="font"></label>
    <label class="ck" style="border:0"><input type="checkbox" data-m="pf" data-f="contrast" ${p.a11y.contrast ? 'checked' : ''}><span>کنتراست بالا</span></label></section>
    <section class="card"><h2>🔒 حریم خصوصی و داده‌ها</h2><div class="tip" style="margin:0 0 8px">رضایت‌نامه: ${p.consent.at ? 'پذیرفته‌شده در ' + new Date(p.consent.at).toLocaleDateString('fa-IR') : 'هنوز پذیرفته نشده'}. داده‌ها فقط روی این دستگاه ذخیره می‌شوند.</div>
    <div class="row"><button class="btn sm dim" data-act="export">⬇ خروجی همهٔ داده‌ها</button><button class="btn sm ghost" data-act="x_restore">بازیابی از فایل</button></div><input type="file" id="x_rf" accept="application/json,.json" hidden>
    <button class="btn sm dim" data-act="pf_delall" style="margin-top:8px;width:100%;border-color:var(--bad);color:var(--bad)">🗑 حذف همهٔ داده‌ها از این دستگاه</button>
    <details style="margin-top:8px"><summary>پیشرفته</summary><div class="tip">نسخهٔ ساختار داده: ${fa(Core.storage.get('pq_schema', 0))}. اگر بعد از به‌روزرسانی مشکلی دیدید، می‌توانید داده‌ها را به پیش از مهاجرت برگردانید.</div><div class="row">${load('pq_snap_prev', null) ? '<button class="btn sm dim" data-act="pf_rollback">بازگشت به نسخهٔ داده پیش از مهاجرت</button>' : ''}${load('pq_restore_undo', null) ? '<button class="btn sm dim" data-act="pf_undo">لغو آخرین بازیابی</button>' : ''}</div></details></section>
    <section class="card"><h2>🤖 هوش مصنوعی (اختیاری)</h2><div class="tip" style="margin:0 0 8px">بدون هوش مصنوعی هم همهٔ بخش‌ها کار می‌کنند. اگر مدیر برنامه یک واسط امن (HTTPS) راه‌اندازی کرده باشد و شما رضایت بدهید، فقط متنِ همان پرسش یا پاسخی که می‌فرستید ارسال می‌شود؛ نام، پایهٔ دقیق و پروفایل شما ارسال نمی‌شود. هیچ کلیدی در اپ نیست.</div>
    <label class="ck" style="border:0"><input type="checkbox" data-m="pf" data-f="ai" ${p.consent.ai ? 'checked' : ''}><span>اجازهٔ ارسال متن به واسط هوش مصنوعی را می‌دهم</span></label>
    <label>نشانی واسط (HTTPS)<input data-m="pf" data-f="endpoint" value="${esc(p.aiEndpoint)}" placeholder="https://…" style="direction:ltr" autocomplete="off"></label>
    <div class="tip" style="margin:0">وضعیت: ${ai.on ? '✅ فعال' : '⛔ غیرفعال — ' + esc(ai.why)}</div></section>
    <div class="tip" style="text-align:center">همراه هوشمند مطالعه PQRST — نسخهٔ ${fa(Core.SCHEMA)}</div>`;
  };
  EXT.inputs.push(e => {
    const d = e.target.dataset || {}; if (d.m !== 'pf') return;
    const f = d.f, v = e.target.value, ok = e.type === 'change' || (e.type === 'input' && (f === 'font' || f === 'name' || f === 'goals'));
    if (!ok) return;
    if (f === 'name') Core.profile.set({ name: v.slice(0, 40) });
    else if (f === 'grade') Core.profile.set({ grade: v });
    else if (f === 'goals') Core.profile.set({ goals: v.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 10) });
    else if (f === 'dailyMin') { const n = Math.max(30, Math.min(720, +v || 180)); Core.profile.set({ prefs: { dailyMin: n } }); const c = load('pq_plancfg', {}); c.dailyMin = n; save('pq_plancfg', c); }
    else if (f === 'time' || f === 'energy') Core.profile.set({ prefs: { [f]: v } });
    else if (f === 'font') { Core.profile.set({ a11y: { font: +v } }); Core.a11y.apply(); const b = document.getElementById('fzv'); if (b) b.textContent = fa(Math.round(v * 100)) + '٪'; }
    else if (f === 'contrast') { Core.profile.set({ a11y: { contrast: e.target.checked } }); Core.a11y.apply(); }
    else if (f === 'ai') { Core.profile.set({ consent: { ai: e.target.checked } }); Core.events.emit('ai_consent', { on: e.target.checked }); render(); }
    else if (f === 'endpoint') { if (v === '' || /^https:\/\/[^\s"'<>]{4,300}$/.test(v)) { Core.profile.set({ aiEndpoint: v }); render(); } else EXT.toast('نشانی باید با https:// شروع شود'); }
  });
  EXT.acts.pf_delall = async () => {
    if (!confirm('همهٔ مباحث، نتایج، برنامه، یادداشت‌ها، تصاویر و پروفایل از این دستگاه حذف می‌شود. ادامه می‌دهید؟')) return;
    if (!confirm('این کار برگشت‌پذیر نیست (مگر فایل پشتیبان داشته باشید). مطمئن هستید؟')) return;
    await Core.privacy.deleteAll(); EXT.toast('همهٔ داده‌ها حذف شد'); setTimeout(() => location.reload(), 700);
  };
  EXT.acts.pf_rollback = () => { if (confirm('داده‌ها به وضعیت پیش از مهاجرت برگردد؟')) { Core.rollback(); location.reload(); } };
  EXT.acts.pf_undo = () => { const u = load('pq_restore_undo', null); if (!u || !confirm('داده‌ها به پیش از آخرین بازیابی برگردد؟')) return; Object.keys(u.data).forEach(k => { if (u.data[k] !== null) save(k, u.data[k]); }); location.reload(); };

  /* ---------- رضایت‌نامهٔ اولیه و دسترس‌پذیری ---------- */
  EXT.boot = () => {
    if (Core.profile.get().consent.at || document.getElementById('cons')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="cons" id="cons"><div role="dialog" aria-modal="true" aria-labelledby="cons_t"><h2 id="cons_t" style="margin-top:0">پیش از شروع</h2>
      <p style="font-size:14px">همراه مطالعه PQRST همهٔ داده‌های شما (مباحث، نتیجه‌ها، یادداشت‌ها و تصاویر) را <b>فقط روی همین دستگاه</b> نگه می‌دارد و به هیچ سروری نمی‌فرستد. ورود و ثبت‌نام ندارد و نام اختیاری است.</p>
      <ul style="font-size:13.5px;padding-right:18px"><li>از «پروفایل» می‌توانید از همهٔ داده‌ها خروجی بگیرید یا همه را حذف کنید.</li><li>قابلیت‌های هوش مصنوعی، اگر فعال شوند، جدا و فقط با رضایت شما کار می‌کنند.</li><li>پیشنهادها و نتیجه‌ها تخمینی‌اند و قطعی نیستند؛ تصمیم نهایی با شما، خانواده و مشاور است.</li><li>اگر زیر ۱۸ سال دارید، بهتر است والد یا مشاور مدرسه در جریان باشد.</li></ul>
      <button class="btn" data-act="cons_ok">متوجه شدم و می‌پذیرم</button></div></div>`);
  };
  EXT.acts.cons_ok = () => { Core.profile.set({ consent: { at: Date.now() } }); Core.events.emit('consent_given', {}); const c = document.getElementById('cons'); if (c) c.remove(); render(); };
  EXT.after.push(() => {
    const nav = document.getElementById('nav'); if (!nav) return;
    nav.setAttribute('aria-label', 'ناوبری اصلی');
    nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.classList.contains('on') ? 'page' : 'false'));
    document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false'));
    document.querySelectorAll('button').forEach(b => { if (!b.textContent.trim() && !b.getAttribute('aria-label')) b.setAttribute('aria-label', 'دکمه'); });
    const a = document.getElementById('app'); if (a) a.setAttribute('role', 'main');
  });
  /* فعال‌سازی با کیبورد برای ردیف‌های تیک‌خورندهٔ خانه */
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.ck[data-act][tabindex]')) { e.preventDefault(); e.target.click(); } });
})();
