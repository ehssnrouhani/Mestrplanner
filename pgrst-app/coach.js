/* coach.js — مربی سقراطی PQRST: حالت آفلاین قاعده‌محور + کمک اختیاری هوش مصنوعی (با رضایت و واسط امن) */
(function () {
  const { esc, fa, load, save } = EXT;
  const K = 'pq_coach', KL = 'pq_coachlog';
  const ST = [['P', 'پیش‌مطالعه'], ['Q', 'پرسش'], ['R', 'مطالعه'], ['S', 'بازگویی'], ['T', 'آزمون']];
  const CAUSES = [['forget', 'فراموشی'], ['concept', 'اشتباه مفهومی'], ['partial', 'برداشت ناقص'], ['careless', 'بی‌دقتی']];
  const NATS = { read: 'خواندنی', analytic: 'تحلیلی', calc: 'محاسباتی' };
  const get = () => load(K, null), put = c => save(K, c);
  const clip = (s, n) => String(s || '').slice(0, n);

  /* قالب پرسش‌ها بر اساس ماهیت مبحث (قابل ویرایش توسط کاربر) */
  const QT = {
    read: [['«%» در یک جمله یعنی چه؟', 'تعریف با زبان خود، پایهٔ یادگیری عمیق است.'], ['مهم‌ترین نکته‌های «%» کدام‌اند و چرا مهم‌اند؟', 'گزینش نکته‌ها تمرکز را از خواندن منفعل به فعال می‌برد.'], ['«%» با چه مبحث دیگری ارتباط دارد؟', 'پیوند با دانستهٔ قبلی ماندگاری را بیشتر می‌کند.']],
    analytic: [['ایدهٔ اصلی «%» چیست و در کجا به کار می‌رود؟', 'تحلیل با فهم هدف و کاربرد شروع می‌شود.'], ['اگر شرط یا داده‌ای عوض شود، در «%» چه تغییر می‌کند؟', 'سنجش اثر تغییر، فهم را از حفظ جدا می‌کند.'], ['یک نمونه از «%» را گام‌به‌گام تحلیل کنید.', 'پیاده‌سازی نکته‌ها در متن یا مسئله، مهارت تحلیل را می‌سازد.']],
    calc: [['فرمول‌ها یا روش‌های اصلی «%» چیست و هر کدام کجا به کار می‌رود؟', 'دانستن شرط استفاده از روش، از اشتباه‌های رایج جلوگیری می‌کند.'], ['در «%» رایج‌ترین خطای محاسبه چیست؟', 'پیش‌بینی خطا قبل از تمرین، دقت را بالا می‌برد.'], ['یک مسئلهٔ نمونه را بدون نگاه به حل بنویسید و حل کنید.', 'حل مستقل بهترین سنجش آمادگی است.']]
  };
  const HINTS = {
    P: ['عنوان‌ها، تصاویر و خلاصهٔ پایان فصل را مرور کنید.', 'سه کلیدواژهٔ اصلی را بنویسید و حدس بزنید فصل دربارهٔ چیست.', 'ساختار کلی را در ۲ جمله بنویسید؛ دقیق بودن لازم نیست.'],
    Q: ['از عنوان‌ها به‌صورت «چرا؟» و «چگونه؟» پرسش بسازید.', 'پرسشی بسازید که پاسخش یک جمله نباشد.', 'پرسش را طوری بنویسید که پاسخش به یک مثال نیاز داشته باشد.'],
    R: ['فقط به‌دنبال پاسخ پرسش‌هایتان بخوانید.', 'پس از هر بخش، کتاب را ببندید و یک جمله بنویسید.', 'اگر پاسخ پیدا نشد، پرسش را دقیق‌تر کنید یا بخش قبل را دوباره بخوانید.'],
    S: ['کتاب را ببندید و بلند یا روی کاغذ بازگو کنید.', 'اول عنوان‌ها، بعد جزئیات را به یاد بیاورید.', 'هر جا گیر کردید، همان‌جا را علامت بزنید و فقط همان را بخوانید.'],
    T: ['بدون کمک پاسخ دهید، بعد خودتان را درست‌کنید.', 'پاسخ را با یادداشت‌هایتان مقایسه کنید و اختلاف را بنویسید.', 'علت اختلاف را مشخص کنید: فراموشی، مفهوم، برداشت ناقص یا بی‌دقتی.']
  };

  function fresh(t) {
    const nat = t.nat || 'read', qs = (QT[nat] || QT.read).map(x => ({ q: x[0].replace('%', t.name), why: x[1], mine: false }));
    return { tid: t.id || null, name: t.name, nat, step: 0, notes: '', qs, ans: [], recall: '', cov: null, grade: [], cause: '', hint: {}, ai: {}, at: Date.now() };
  }
  const pickable = () => (typeof topics !== 'undefined' ? topics : []);

  function aiBox(c, stg) {
    const st = Core.ai.status(), res = c.ai[stg];
    let h = `<div class="tip" style="margin-top:8px">`;
    h += st.on ? `<button class="btn sm dim" data-act="co_ai">✨ پیشنهاد هوش مصنوعی برای این مرحله</button>` : `<button class="btn sm dim" disabled aria-disabled="true">✨ هوش مصنوعی غیرفعال</button> <small>${esc(st.why)} — بدون آن هم همهٔ مراحل کار می‌کند.</small>`;
    if (res) h += `<div class="sug" style="margin-top:6px"><b>پیشنهاد (فقط راهنما، قطعی نیست):</b><div>${esc(res)}</div><button class="btn sm ghost" data-act="co_aiclr" style="margin-top:6px">رد کردن</button></div>`;
    return h + '</div>';
  }

  function stageBody(c) {
    const s = ST[c.step][0], hl = c.hint[s] || 0;
    let b = '';
    if (s === 'P') b = `<p>پیش از خواندن، ساختار را مرور کنید و بنویسید فکر می‌کنید مبحث دربارهٔ چیست.</p><textarea data-m="co" data-f="notes" placeholder="کلیدواژه‌ها و حدس شما…">${esc(c.notes)}</textarea>`;
    else if (s === 'Q') b = `<p>این پرسش‌ها را بر اساس ماهیت «${NATS[c.nat] || ''}» پیشنهاد می‌دهیم؛ هر کدام را می‌توانید ویرایش یا حذف کنید.</p>${c.qs.map((x, i) => `<div class="sug"><textarea data-m="co" data-f="q" data-i="${i}" style="min-height:60px">${esc(x.q)}</textarea><div class="why">چرا این پرسش؟ ${esc(x.why || 'پرسش خودتان')}</div><button class="btn sm ghost" data-act="co_delq" data-i="${i}">حذف</button></div>`).join('')}<button class="btn sm dim" data-act="co_addq">+ پرسش خودم</button>`;
    else if (s === 'R') b = `<p>اکنون بخوانید و برای هر پرسش پاسخ و <b>شاهد</b> (جمله یا صفحه) بنویسید.</p>${c.qs.map((x, i) => `<label>${esc(x.q)}<textarea data-m="co" data-f="a" data-i="${i}" style="min-height:70px" placeholder="پاسخ + شاهد از متن">${esc(c.ans[i] || '')}</textarea></label>`).join('')}`;
    else if (s === 'S') {
      const cv = c.cov;
      b = `<p>کتاب را ببندید و آنچه یاد گرفتید را از حافظه بنویسید.</p><textarea data-m="co" data-f="recall" style="min-height:140px" placeholder="بازگویی از حافظه…">${esc(c.recall)}</textarea><button class="btn sm" data-act="co_cov" style="margin-top:8px">سنجش پوشش نکته‌ها</button>`;
      if (cv) b += `<div class="sug" style="margin-top:8px"><b>پوشش تقریبی: ${fa(cv.pct)}٪</b><div class="why">این سنجش فقط شمارش کلمه‌های کلیدیِ نوشته‌های شماست و معنی را نمی‌فهمد؛ ممکن است یک مفهوم را درست با واژه‌های دیگر نوشته باشید.</div>${cv.missed.length ? `<div>کلیدواژه‌های ننوشته: ${cv.missed.slice(0, 8).map(esc).join('، ')}</div>` : ''}</div>`;
    } else {
      b = `<p>به هر پرسش بدون کمک پاسخ دهید، سپس با پاسخ‌های مرحلهٔ R مقایسه و خودتان نمره بدهید.</p>${c.qs.map((x, i) => `<div class="sug"><b>${esc(x.q)}</b><div class="why">پاسخ مرحلهٔ R: ${esc(c.ans[i] || '—')}</div><div class="seg">${[['ok', 'درست'], ['part', 'ناقص'], ['bad', 'نادرست']].map(([k, l]) => `<button class="${c.grade[i] === k ? 'on' : ''}" data-act="co_grade" data-i="${i}" data-g="${k}" aria-pressed="${c.grade[i] === k}">${l}</button>`).join('')}</div></div>`).join('')}
      ${c.grade.some(g => g === 'part' || g === 'bad') ? `<label>علت اصلی خطا (خودتان انتخاب کنید)<select data-m="co" data-f="cause">${EXT.opts([['', '— انتخاب —'], ...CAUSES], c.cause)}</select></label>${c.cause ? '' : `<div class="tip">حدس اولیه: ${esc(guessCause(c))} (تقریبی؛ شما بهتر می‌دانید)</div>`}` : ''}`;
    }
    const hint = hl ? `<div class="tip">${HINTS[s].slice(0, hl).map(esc).join('<br>')}</div>` : '';
    return `<section class="card"><h2>${ST[c.step][0]} — ${ST[c.step][1]}</h2>${b}<div class="acts" style="margin-top:8px"><button class="btn sm dim" data-act="co_hint">💡 راهنمایی (${fa(hl)}/۳)</button></div>${hint}${aiBox(c, s)}</section>`;
  }
  function guessCause(c) {
    const bad = c.grade.filter(g => g === 'bad').length, part = c.grade.filter(g => g === 'part').length;
    if (c.cov && c.cov.pct < 40) return 'فراموشی (پوشش بازگویی کم بود)';
    if (bad > part) return 'اشتباه مفهومی';
    return 'برداشت ناقص';
  }

  EXT.views.coach = () => {
    const c = get(), hist = load(KL, []);
    if (!c) {
      const T = pickable();
      return `<section class="card"><h2>🎓 مربی PQRST</h2><div class="tip" style="margin:0 0 8px">مربی با پرسش شما را قدم‌به‌قدم هدایت می‌کند و جواب آماده نمی‌دهد. بدون اینترنت و بدون هوش مصنوعی کار می‌کند.</div>${T.length ? `<label>مبحث<select id="co_t">${T.map(t => `<option value="${esc(t.id)}">${esc(t.name)} (${NATS[t.nat] || ''})</option>`).join('')}</select></label><button class="btn" data-act="co_start" style="margin-top:8px">شروع</button>` : '<div class="tip">ابتدا در «مطالعه ← مباحث» یک مبحث اضافه کنید.</div>'}</section>${hist.length ? `<section class="card"><h2>جلسه‌های گذشته</h2>${hist.slice(-5).reverse().map(h => `<div class="hrow"><span>${esc(h.name)}</span><b>${fa(h.score)}٪</b></div>`).join('')}${EXT.bar('coach', '')}</section>` : ''}`;
    }
    return `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${c.step + 1}"><i style="width:${(c.step + 1) * 20}%"></i></div><h2 style="margin:4px 4px 8px;font-size:15px">${esc(c.name)}</h2>${stageBody(c)}<div class="acts"><button class="btn sm dim" data-act="co_prev" ${c.step ? '' : 'disabled'}>قبلی</button>${c.step < 4 ? '<button class="btn sm" data-act="co_next">بعدی</button>' : '<button class="btn sm" data-act="co_finish">پایان و ثبت</button>'}<button class="btn sm ghost" data-act="co_reset">لغو</button></div>`;
  };

  const mut = fn => { const c = get(); if (!c) return; fn(c); put(c); render(); };
  EXT.acts.co_start = () => {
    const sel = document.getElementById('co_t'), t = pickable().find(x => String(x.id) === (sel && sel.value)); if (!t) return;
    put(fresh(t)); Core.events.emit('coach_started', { nat: t.nat }); render();
  };
  EXT.acts.co_next = () => mut(c => { if (c.step < 4) c.step++; });
  EXT.acts.co_prev = () => mut(c => { if (c.step > 0) c.step--; });
  EXT.acts.co_hint = () => mut(c => { const s = ST[c.step][0]; c.hint[s] = Math.min(3, (c.hint[s] || 0) + 1); });
  EXT.acts.co_addq = () => mut(c => { if (c.qs.length < 8) c.qs.push({ q: '', why: '', mine: true }); });
  EXT.acts.co_delq = b => mut(c => { const i = +b.dataset.i; c.qs.splice(i, 1); c.ans.splice(i, 1); c.grade.splice(i, 1); });
  EXT.acts.co_grade = b => mut(c => { c.grade[+b.dataset.i] = b.dataset.g; });
  EXT.acts.co_reset = () => { if (confirm('این جلسهٔ مربی لغو شود؟')) { save(K, null); render(); } };
  EXT.acts.co_cov = () => mut(c => {
    const kws = Core.text.keywords([c.notes, c.ans.join(' ')].join(' '), 20);
    c.cov = Core.text.coverage(c.recall, kws) || { pct: 0, missed: [] };
  });
  EXT.acts.co_aiclr = () => mut(c => { delete c.ai[ST[c.step][0]]; });
  EXT.acts.co_ai = async () => {
    const c = get(); if (!c) return; const s = ST[c.step][0];
    const txt = s === 'S' ? c.recall : s === 'R' ? c.ans.join('\n') : s === 'Q' ? c.qs.map(x => x.q).join('\n') : c.notes;
    EXT.toast('در حال دریافت پیشنهاد…');
    const r = await Core.ai.ask({ stage: s, nature: c.nat, topic: c.name, userText: clip(txt, 1500), hintLevel: c.hint[s] || 0 });
    const c2 = get(); if (!c2) return;
    if (r.ok) c2.ai[s] = r.text; else EXT.toast('پیشنهاد دریافت نشد: ' + r.error);
    put(c2); render();
  };
  EXT.acts.co_finish = () => {
    const c = get(); if (!c) return;
    const g = c.grade.filter(Boolean), val = { ok: 100, part: 50, bad: 0 };
    let score = g.length ? Math.round(g.reduce((a, x) => a + val[x], 0) / g.length) : (c.cov ? c.cov.pct : null);
    if (score === null) { EXT.toast('برای ثبت، حداقل یک پرسش را نمره بدهید یا بازگویی را بسنجید'); return; }
    const causes = {}; if (c.cause && g.some(x => x !== 'ok')) causes[c.cause] = g.filter(x => x !== 'ok').length;
    const min = Math.max(5, Math.round((Date.now() - c.at) / 60000));
    logs.push({ id: Date.now(), name: c.name, nat: c.nat, score, min: Math.min(min, 120), at: Date.now(), weak: '', review: false, src: 'coach' }); save('pq_logs', logs);
    Core.review.record(c.name, c.nat, score, c.tid);
    const h = load(KL, []); h.push({ at: Date.now(), name: c.name, nat: c.nat, score, causes, qs: c.qs.map(x => x.q), grade: c.grade, hints: c.hint }); save(KL, h.slice(-50));
    Core.events.emit('pqrst_completed', { src: 'coach', nat: c.nat }); Core.events.emit('quiz_submitted', { score });
    save(K, null); EXT.toast('ثبت شد ✔'); render();
  };

  EXT.inputs.push(e => {
    const d = e.target.dataset || {}; if (d.m !== 'co' || (e.type !== 'input' && e.type !== 'change')) return;
    const c = get(); if (!c) return; const v = e.target.value, i = +d.i;
    if (d.f === 'notes') c.notes = clip(v, 2000);
    else if (d.f === 'q') c.qs[i] && (c.qs[i].q = clip(v, 300));
    else if (d.f === 'a') c.ans[i] = clip(v, 2000);
    else if (d.f === 'recall') c.recall = clip(v, 4000);
    else if (d.f === 'cause') c.cause = v;
    put(c);
  });

  EXT.docs.coach = () => {
    const h = load(KL, []);
    return EXT.mk([{ h1: 'گزارش مربی PQRST' }, { meta: new Date().toLocaleDateString('fa-IR') }, ...h.slice().reverse().flatMap(x => [{ h2: x.name + ' — ' + x.score + '٪' }, { ul: x.qs.map((q, i) => q + ' ← ' + ({ ok: 'درست', part: 'ناقص', bad: 'نادرست' }[x.grade[i]] || '—')) }]), { p: 'نمره‌ها خودارزیابی‌اند و تقریبی.' }], 'گزارش مربی PQRST', 'coach-report');
  };
})();
