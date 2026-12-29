/* planner.js — برنامه‌ریز مطالعه: تسلط × آمادگی آزمون × پایهٔ ادراکی × سرعت–پاسخ × ماهیت مبحث + زمان تنظیم + دو لیست روزانه */
(function () {
  const { esc, fa, load, save, uid } = EXT;

  const OPT = {
    mastery: [['no', 'نامسلط'], ['yes', 'مسلط']],
    ready: [['none', 'بدون آمادگی'], ['temp', 'آمادگی موقت'], ['perm', 'آمادگی دائمی']],
    base: [['weak', 'ضعیف — نیازمند جمع‌بندی'], ['mid', 'متوسط — نیازمند تمرین'], ['strong', 'قوی — نیازمند مرور']],
    speed: [['fastbad', 'پاسخ سریع بدون دقت'], ['opt', 'پاسخ بهینه'], ['slowok', 'پاسخ کند با دقت'], ['slowbad', 'پاسخ کند بدون نتیجه']]
  };
  const LAB = { mastery: 'تسلط', ready: 'آمادگی آزمون', base: 'پایهٔ ادراکی', speed: 'مؤلفهٔ سرعت–پاسخ' };
  const PT = { mastery: { no: 3, yes: 0 }, ready: { none: 3, temp: 2, perm: 0 }, base: { weak: 3, mid: 2, strong: 1 }, speed: { slowbad: 3, fastbad: 2, slowok: 1, opt: 0 } };
  const DEF = { mastery: 'no', ready: 'none', base: 'weak', speed: 'opt' };
  const lab = (k, v) => (OPT[k].find(x => x[0] === v) || [])[1] || v;

  /* مراحل هر ماهیت: [نام، نوع، وزن پایه] */
  const PSTG = {
    read: [['مطالعهٔ عمیق با جمع‌آوری نکات', 'learn', 45], ['تمرین آموزشی', 'train', 30], ['تمرین مروری', 'rprac', 25]],
    analytic: [['گردآوری نکات', 'learn', 25], ['پیاده‌سازی نکات در متون و محاسبات', 'learn', 30], ['تمرین آموزشی', 'train', 25], ['تمرین مروری', 'rprac', 20]],
    calc: [['گردآوری نکات', 'learn', 20], ['تمرین آموزشی', 'train', 45], ['تمرین مروری', 'rprac', 35]]
  };
  const TYPEB = [['exam', 'آزمون مدرسه'], ['hw', 'تکالیف'], ['routine', 'برنامهٔ روتین']];
  const TUNE = [['تحلیل کارنامه و آزمون', 10], ['تحلیل وضعیت عاطفی و مدیریت', 10], ['راهبردگزینی', 10]];
  const SLOT = [['a1', '📘', 'مطالعهٔ دروس جدید'], ['a2', '🔁', 'مرور دروس قبلی'], ['a3', '🎯', 'تمرین مروری'], ['a4', '🌙', 'مرور شبانگاهی']];
  const MOODM = ['استراحت فعال', 'ورزش سبک', 'تنفس و آرام‌سازی', 'گفت‌وگو با دوست یا خانواده', 'مشورت با مشاور یا معلم', 'کاهش بار برنامه', 'خواب منظم‌تر'];
  const STRAT = ['بازگشت به پایه و جمع‌بندی', 'افزایش تمرین آموزشی', 'افزایش تمرین مروری زمان‌دار', 'کاهش حجم و تمرکز بر مباحث کلیدی', 'تقویت دقت (بازبینی و دفتر خطا)', 'تقویت سرعت (تمرین زمان‌دار)', 'حفظ روال فعلی'];

  const PCFG = () => Object.assign({ days: 7, dailyMin: 180 }, load('pq_plancfg', {}));
  const prof = t => Object.assign({}, DEF, t.prof || {});
  const dayLabel = i => new Date(Date.now() + i * 864e5).toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' });

  /* ---------- هستهٔ تصمیم‌گیری برای یک مبحث ---------- */
  function planFor(t) {
    const p = prof(t);
    const pts = PT.mastery[p.mastery] + PT.ready[p.ready] + PT.base[p.base] + PT.speed[p.speed];
    const level = pts >= 9 ? ['high', 'اولویت بالا'] : pts >= 5 ? ['mid', 'اولویت متوسط'] : ['low', 'نگهداری'];
    const st = PSTG[t.nat].map(s => ({ name: s[0], kind: s[1], w: s[2] }));
    const add = (k, d) => { const L = st.filter(s => s.kind === k); L.forEach(s => { s.w += d / L.length; }); };
    const notes = [];
    if (p.mastery === 'yes') { add('learn', -12); add('rprac', 8); add('train', 4); notes.push('مسلط: مرحلهٔ آموختن فشرده شد؛ تمرکز روی تمرین مروری و بازیابی از حافظه است.'); }
    else { add('learn', 6); notes.push('نامسلط: آموختن کامل با جمع‌آوری نکات؛ تا تسلط نیامده سراغ تمرین مروریِ سنگین نروید.'); }
    if (p.base === 'weak') { add('learn', 8); notes.push('پایهٔ ادراکی ضعیف ← جمع‌بندی: مفاهیم را در «دفترچه» خلاصه کنید و نقشهٔ ذهنی بکشید، سپس تمرین.'); }
    else if (p.base === 'mid') { add('train', 10); notes.push('پایهٔ ادراکی متوسط ← تمرین: حجم تمرین آموزشی را بالا ببرید (از ساده به دشوار).'); }
    else { add('rprac', 8); notes.push('پایهٔ ادراکی قوی ← مرور: مرور فاصله‌دار و تمرین‌های ترکیبی و دشوار.'); }
    if (p.ready === 'none') notes.push('بدون آمادگی: اولویت بالا؛ مرورها روزهای ۱، ۲، ۴ و ۷ بعد از یادگیری.');
    else if (p.ready === 'temp') notes.push('آمادگی موقت (در معرض فراموشی): مرورهای روزهای ۱، ۳ و ۷ را حذف نکنید.');
    else notes.push('آمادگی دائمی: فقط نگهداری؛ مرور روزهای ۳ و ۷ کافی است.');
    if (p.speed === 'fastbad') { add('train', 5); notes.push('سریع بدون دقت: عمداً آهسته‌تر حل کنید؛ بعد از هر پاسخ ۲ دقیقه بازبینی و ثبت در دفتر خطا.'); }
    else if (p.speed === 'opt') notes.push('پاسخ بهینه: ادامه با آزمون‌های زمان‌دار ترکیبی برای حفظ سطح.');
    else if (p.speed === 'slowok') { add('rprac', 5); notes.push('کند با دقت: تمرین زمان‌دار؛ هر هفته حدود ۱۰٪ از زمان هر سؤال کم کنید.'); }
    else { add('learn', 6); notes.push('کند بدون نتیجه: به پایه برگردید؛ نمونهٔ حل‌شده ببینید، سطح سؤال را پایین بیاورید و بعد تدریجی زمان‌دار شوید.'); }
    st.forEach(s => { s.w = Math.max(5, s.w); });
    const sum = st.reduce((a, s) => a + s.w, 0);
    const total0 = Math.max(15, t.min * (0.5 + pts / 12));
    st.forEach(s => { s.min = Math.max(5, Math.round(total0 * s.w / sum / 5) * 5); });
    const total = st.reduce((a, s) => a + s.min, 0);
    const gaps = Core.review.GAPS[p.ready];
    return { p, pts, level, stages: st, total, notes, gaps };
  }

  /* ---------- موتور زمان‌بندی روزانه ---------- */
  function buildPlan() {
    const cfg = PCFG(), listB = load('pq_listB', []);
    if (cfg.exam) { cfg.examLeft = Math.round((new Date(cfg.exam + 'T00:00:00').getTime() - Core.sod(Date.now())) / 864e5); if (cfg.examLeft >= 1) cfg.days = Math.min(cfg.days, cfg.examLeft); }
    const items = topics.map(t => ({ t, p: planFor(t) })).sort((a, b) => b.p.pts - a.p.pts);
    if (!items.length) return null;
    const days = Array.from({ length: cfg.days }, (_, i) => ({ i, a1: [], a2: [], a3: [], a4: [], B: [], tune: [], R: 0, total: 0 }));
    const newQ = [], rpQ = [], evs = [], left = {}, done = {};
    const addEv = (due, it, min, label) => { if (due < cfg.days) evs.push({ due: Math.max(0, due), it, min, rem: min, stage: label }); };
    items.forEach(it => {
      const m = it.p.p.mastery === 'yes';
      it.rev = Math.min(25, Math.max(10, Math.round(it.p.total * 0.15 * (it.p.p.base === 'strong' ? 1.2 : 1) / 5) * 5));
      let n = 0;
      it.p.stages.forEach(s => {
        if (m && s.kind === 'learn') addEv(0, it, s.min, 'مرور سریع نکات: ' + s.name);
        else if (m || s.kind === 'rprac') rpQ.push({ it, stage: s.name, rem: s.min, free: m });
        else { newQ.push({ it, stage: s.name, rem: s.min }); n++; }
      });
      left[it.t.id] = n; if (!n) done[it.t.id] = -1;
      if (m) it.p.gaps.forEach(g => addEv(g - 1, it, it.rev, 'مرور فاصله‌دار'));
    });
    days.forEach(day => {
      day.B = listB.filter(x => x.day === 'all' || String(x.day) === String(day.i));
      const bMin = day.B.reduce((a, x) => a + (+x.min || 0), 0);
      const isTune = cfg.days >= 3 && ((day.i + 1) % 7 === 0 || day.i === cfg.days - 1);
      if (isTune) day.tune = TUNE.map(x => ({ name: x[0], min: x[1] }));
      const R = Math.max(30, Math.round((cfg.dailyMin - 15 - bMin - (isTune ? 30 : 0)) / 5) * 5);
      day.R = R;
      const b1 = Math.round(R * 0.45 / 5) * 5, b2 = Math.round(R * 0.2 / 5) * 5, b3 = R - b1 - b2;
      const fill = (Q, budget, out, ok, cb) => {
        let l = budget;
        for (let k = 0; k < Q.length && l >= 5;) {
          const q = Q[k];
          if (ok && !ok(q)) { k++; continue; }
          const take = Math.min(q.rem, l);
          out.push({ it: q.it, name: q.stage, min: take });
          q.rem -= take; l -= take;
          if (q.rem <= 0) { Q.splice(k, 1); if (cb) cb(q); } else k++;
        }
        return l;
      };
      const newDone = q => {
        const id = q.it.t.id; left[id]--;
        if (left[id] === 0) { done[id] = day.i; q.it.p.gaps.forEach(g => addEv(day.i + g, q.it, q.it.rev, 'مرور فاصله‌دار')); }
      };
      const strict = q => q.free || (done[q.it.t.id] !== undefined && done[q.it.t.id] < day.i);
      const lenient = q => q.free || (done[q.it.t.id] !== undefined && done[q.it.t.id] <= day.i);
      const dueEv = evs.filter(e => e.due <= day.i && e.rem > 0).sort((x, y) => x.due - y.due);
      const l1 = fill(newQ, b1, day.a1, null, newDone);
      const l2 = fill(dueEv, b2, day.a2, null, null);
      const l3 = fill(rpQ, b3, day.a3, strict, null);
      let rest = l1 + l2 + l3;
      rest = fill(newQ, rest, day.a1, null, newDone);
      fill(rpQ, rest, day.a3, lenient, null);
      const nt = [], seen = {};
      (day.a1.length ? day.a1 : day.a3).forEach(x => { if (!seen[x.it.t.id] && nt.length < 3) { seen[x.it.t.id] = 1; nt.push(x.it); } });
      if (nt.length) { const m = Math.max(5, Math.floor(15 / nt.length / 5) * 5); day.a4 = nt.map(it => ({ it, name: 'بازگویی سریع از حافظه (S) و مرور نکات دفترچه', min: m })); }
      day.total = ['a1', 'a2', 'a3', 'a4'].reduce((a, k) => a + day[k].reduce((s, x) => s + x.min, 0), 0) + bMin + day.tune.reduce((s, x) => s + x.min, 0);
    });
    const over = newQ.concat(rpQ).reduce((a, q) => a + q.rem, 0);
    return { cfg, days, items, over };
  }

  /* ---------- نماها ---------- */
  EXT.views.plan = () => {
    const sg = EXT.seg('plan', [['profile', 'پروفایل مباحث'], ['plan', 'برنامه'], ['listb', 'لیست دوم'], ['tune', 'زمان تنظیم']]);
    const s = EXT.state.plan;
    if ((s === 'profile' || s === 'plan') && !topics.length)
      return sg + '<div class="empty">ابتدا از تب «مباحث» حداقل یک مبحث (با ماهیت خواندنی، تحلیلی یا محاسباتی) اضافه کنید.</div>';
    return sg + ({ profile: vProfile, plan: vPlan, listb: vListB, tune: vTune }[s] || vProfile)();
  };

  function vProfile() {
    const cards = topics.map(t => {
      const P = planFor(t), p = P.p;
      const sel = f => `<label>${LAB[f]}<select data-m="pl" data-t="${esc(t.id)}" data-f="${f}">${EXT.opts(OPT[f], p[f])}</select></label>`;
      return `<section class="card"><div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><b>${esc(t.name)}</b><span class="chip n">${NAT[t.nat].icon} ${NAT[t.nat].fa}</span></div>
      <div class="row" style="margin-top:8px">${sel('mastery')}${sel('ready')}</div><div class="row">${sel('base')}${sel('speed')}</div>
      <div><span class="chip n">امتیاز اولویت ${fa(P.pts)} از ${fa(12)} — ${P.level[1]}</span><span class="chip">زمان پیشنهادی ${fa(P.total)} دقیقه</span></div>
      <div style="font-size:12px;color:var(--mut);margin-top:4px">${P.stages.map(s => esc(s.name) + ' ' + fa(s.min) + 'د').join(' ◂ ')}</div>
      <details style="margin-top:6px"><summary>توصیه‌های این مبحث</summary><ul style="font-size:13px;padding-right:18px">${P.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details></section>`;
    }).join('');
    return `<div class="tip" style="margin:0 0 10px">برای هر مبحث چهار ورودی را مشخص کنید؛ ماهیت مبحث از جدول «مباحث» می‌آید و برنامه بر اساس همین پنج عامل ساخته می‌شود.</div>${cards}<button class="btn ghost" data-act="p_auto">پر کردن خودکار از نتایج جلسه‌ها</button>`;
  }

  function planOut() {
    const P = buildPlan(); if (!P) return '';
    const dayHTML = P.days.map(d => {
      const slots = SLOT.map(([k, ic, nm]) => d[k].length ? `<div class="slot"><b>${ic} ${nm}</b>${d[k].map(x => `<div>• ${esc(x.it.t.name)} — ${esc(x.name)} <span>(${fa(x.min)} د)</span></div>`).join('')}</div>` : '').join('');
      const bl = d.B.length ? `<div class="slot"><b>📋 لیست دوم: الزامات و روتین</b>${d.B.map(x => `<div>• ${esc(TYPEB.find(t => t[0] === x.type)[1])}: ${esc(x.title)} <span>(${fa(x.min)} د)</span></div>`).join('')}</div>` : '';
      const tn = d.tune.length ? `<div class="slot"><b>⚙️ زمان تنظیم</b>${d.tune.map(x => `<div>• ${esc(x.name)} <span>(${fa(x.min)} د)</span></div>`).join('')}</div>` : '';
      return `<div class="dayc"><h3><span>روز ${fa(d.i + 1)} — ${dayLabel(d.i)}</span><span class="chip n">${fa(d.total)} د</span></h3>${slots || '<div class="slot"><span>مطالعه‌ای زمان‌بندی نشد.</span></div>'}${bl}${tn}</div>`;
    }).join('');
    const warn = P.over >= 10 ? `<div class="tip" style="color:var(--gold2)">⚠ حدود ${fa(P.over)} دقیقه از حجم کار در این بازه جا نشد؛ طول برنامه یا زمان روزانه را بیشتر کنید.</div>` : '';
    const ex = P.cfg.exam ? `<div class="tip" style="color:var(--gold2)">${P.cfg.examLeft >= 1 ? fa(P.cfg.examLeft) + ' روز تا آزمون؛ برنامه به همین بازه محدود شد.' : 'موعد آزمون گذشته یا امروز است؛ تاریخ را به‌روز کنید.'}</div>` : '';
    const sv = load('pq_plan', null);
    const ap = `<section class="card"><h2>تأیید برنامه</h2><div class="tip" style="margin:0 0 8px">برنامهٔ بالا فقط پیشنهاد است و تا تأیید شما ثبت نمی‌شود. پس از تأیید، کارهای هر روز در «خانه» تیک می‌خورند.${sv ? ' برنامهٔ ذخیره‌شدهٔ فعلی با تأیید جدید جایگزین می‌شود.' : ''}</div><button class="btn" data-act="p_approve">✔ تأیید و ذخیرهٔ این برنامه</button>${sv ? `<div class="tip" style="margin-top:8px">برنامهٔ ذخیره‌شده: ${new Date(sv.at).toLocaleDateString('fa-IR')} · ${fa(sv.days.length)} روز</div>` : ''}</section>`;
    return ex + warn + dayHTML + ap + EXT.bar('plan') +
      `<details><summary>قواعد برنامه‌ریز</summary><div class="tip">امتیاز اولویت = تسلط (۰ یا ۳) + آمادگی (۰ تا ۳) + پایه (۱ تا ۳) + سرعت (۰ تا ۳). حجم کار مبحث ۰٫۵ تا ۱٫۵ برابر زمان ثبت‌شده است. مرور شبانگاهی ۱۵ دقیقه، زمان تنظیم ۳۰ دقیقه در آخر هر هفته و روز پایانی. مرورهای فاصله‌دار طبق آمادگی: دائمی ۳ و ۷؛ موقت ۱، ۳ و ۷؛ بدون آمادگی ۱، ۲، ۴ و ۷ روز بعد.</div></details>`;
  }

  function vPlan() {
    const c = PCFG();
    return `<section class="card"><h2>تنظیمات برنامه</h2><div class="row"><label>طول برنامه<select data-m="pcfg" data-f="days">${[1, 2, 3, 5, 7, 10, 14].map(n => `<option value="${n}" ${n === c.days ? 'selected' : ''}>${fa(n)} روز</option>`).join('')}</select></label><label>مطالعهٔ روزانه (دقیقه)<input type="number" inputmode="numeric" min="30" max="720" step="15" value="${c.dailyMin}" data-m="pcfg" data-f="dailyMin"></label></div>
    <label>موعد آزمون (اختیاری)<input type="date" data-m="pcfg" data-f="exam" value="${esc(c.exam || '')}"></label><div class="tip" style="margin:0">مرور شبانگاهی (۱۵ د)، لیست دوم و زمان تنظیم از ظرفیت روزانه کم می‌شود.</div></section><div id="p_out">${planOut()}</div>`;
  }

  function vListB() {
    const c = PCFG(), L = load('pq_listB', []);
    const rows = L.map(x => `<div class="hrow"><span>${esc(TYPEB.find(t => t[0] === x.type)[1])}: <b>${esc(x.title)}</b><br><small style="color:var(--mut)">${x.day === 'all' ? 'هر روز' : 'روز ' + fa(+x.day + 1)} · ${fa(x.min)} دقیقه</small></span><button class="btn sm dim" data-act="p_delb" data-id="${esc(x.id)}">حذف</button></div>`).join('');
    return `<section class="card"><h2>لیست دوم: الزامات و روتین</h2><div class="tip" style="margin:0 0 8px">لیست اول (مطالعهٔ دروس جدید، مرور دروس قبلی، تمرین مروری، مرور شبانگاهی) را برنامه‌ریز خودکار می‌سازد. در لیست دوم آزمون مدرسه، تکالیف و برنامهٔ روتین را خودتان وارد کنید تا زمانشان از ظرفیت هر روز کم شود.</div>
    <div class="row"><label>نوع<select id="b_type">${EXT.opts(TYPEB, 'hw')}</select></label><label>روز<select id="b_day"><option value="all">هر روز</option>${Array.from({ length: c.days }, (_, i) => `<option value="${i}">روز ${fa(i + 1)}</option>`).join('')}</select></label></div>
    <div class="row"><label>عنوان<input id="b_title" placeholder="مثلاً: تکلیف ریاضی فصل ۳"></label><label>مدت (دقیقه)<input id="b_min" type="number" inputmode="numeric" value="30" min="5" max="300"></label></div>
    <button class="btn" data-act="p_addb">افزودن</button></section>
    <section class="card"><h2>فهرست من</h2>${rows || '<div class="empty">هنوز موردی ثبت نشده.</div>'}</section>${L.length ? EXT.bar('listb') : ''}`;
  }

  function tuneAdvice(e) {
    const out = [];
    if (e.score !== '' && e.score != null) {
      const s = +e.score;
      out.push(s < 50 ? 'درصد آزمون پایین است: ۲ تا ۳ روز به پایه برگردید (جمع‌بندی در دفترچه) و حجم تمرین مروری را موقتاً کم کنید.'
        : s < 75 ? 'عملکرد متوسط است: سهم «تمرین آموزشی» را بیشتر کنید و خطاها را دسته‌بندی کنید.'
          : 'عملکرد خوب است: تمرین مروریِ زمان‌دار و مرور فاصله‌دار را افزایش دهید.');
    }
    if (+e.mood <= 2) out.push('وضعیت عاطفی پایین است: بار روزانه را حدود ۲۰٪ کم کنید، خواب و استراحت را حفظ کنید و اگر ادامه داشت با مشاور یا معلم مدرسه صحبت کنید.');
    else if (+e.mood === 3) out.push('وضعیت عاطفی متوسط است: بین بلوک‌ها وقفهٔ کوتاه بگذارید و یک فعالیت شادی‌بخش را در برنامه نگه دارید.');
    else out.push('وضعیت عاطفی مناسب است: روال فعلی را حفظ کنید.');
    return out;
  }

  function vTune() {
    const L = load('pq_tune', []).slice().reverse();
    const list = L.map(e => `<section class="card"><div style="display:flex;justify-content:space-between"><b>${new Date(e.at).toLocaleDateString('fa-IR')}</b><button class="btn sm dim" data-act="p_deltune" data-id="${esc(e.id)}">حذف</button></div>
      <div class="chip">درصد آزمون: ${e.score === '' ? '—' : fa(e.score) + '٪'}</div><div class="chip">وضعیت عاطفی: ${fa(e.mood)} از ${fa(5)}</div>
      <div style="font-size:13px;margin-top:4px">مدیریت عاطفی: ${esc(e.mm)}<br>راهبرد: <b>${esc(e.str)}</b>${e.err ? '<br>خطاها و ضعف‌ها: ' + esc(e.err) : ''}${e.note ? '<br>یادداشت: ' + esc(e.note) : ''}</div>
      <ul style="font-size:12.5px;color:var(--mut);padding-right:18px">${tuneAdvice(e).map(a => `<li>${esc(a)}</li>`).join('')}</ul></section>`).join('');
    return `<section class="card"><h2>زمان تنظیم (جلسهٔ هفتگی)</h2><div class="tip" style="margin:0 0 8px">${TUNE.map(x => esc(x[0])).join(' ← ')}. این سه کار در آخر هر هفته و روز پایانی برنامه جا داده می‌شود.</div>
    <div class="row"><label>۱) درصد آخرین آزمون<input id="t_score" type="number" inputmode="numeric" min="0" max="100" placeholder="مثلاً ۶۵"></label><label>۲) وضعیت عاطفی<select id="t_mood"><option value="1">۱ — خیلی پایین</option><option value="2">۲ — پایین</option><option value="3" selected>۳ — متوسط</option><option value="4">۴ — خوب</option><option value="5">۵ — عالی</option></select></label></div>
    <label>تحلیل کارنامه و آزمون: بزرگ‌ترین خطاها و ضعف‌ها<textarea id="t_err" style="min-height:70px" placeholder="مثلاً: اشتباه در واحدها، کمبود وقت در سؤال‌های آخر…"></textarea></label>
    <label>مدیریت وضعیت عاطفی<select id="t_mm">${MOODM.map(x => `<option>${x}</option>`).join('')}</select></label>
    <label>راهبردگزینی برای هفتهٔ بعد<select id="t_str">${STRAT.map(x => `<option>${x}</option>`).join('')}</select></label>
    <label>یادداشت<input id="t_note" placeholder="اختیاری"></label>
    <button class="btn" data-act="p_tunesave">ثبت جلسهٔ تنظیم</button></section>${list}${L.length ? EXT.bar('tune') : ''}`;
  }

  /* ---------- رویدادها ---------- */
  EXT.inputs.push(e => {
    const d = e.target.dataset || {};
    if (e.type !== 'change') return;
    if (d.m === 'pl') {
      const t = topics.find(x => x.id === d.t); if (!t) return;
      t.prof = Object.assign({}, DEF, t.prof || {}); t.prof[d.f] = e.target.value;
      save('pq_topics', topics); render();
    } else if (d.m === 'pcfg') {
      const c = PCFG();
      if (d.f === 'exam') { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) c.exam = e.target.value; else delete c.exam; }
      else c[d.f] = Math.max(d.f === 'days' ? 1 : 30, Math.min(d.f === 'days' ? 14 : 720, +e.target.value || 0));
      save('pq_plancfg', c); const o = document.getElementById('p_out'); if (o) o.innerHTML = planOut();
    }
  });

  EXT.acts.p_auto = () => {
    let n = 0;
    topics.forEach(t => {
      const L = logs.filter(l => l.name === t.name); if (!L.length) return;
      const s = L[L.length - 1].score;
      t.prof = Object.assign({}, DEF, t.prof || {}, { mastery: s >= 75 ? 'yes' : 'no', ready: s >= 80 ? 'perm' : s >= 50 ? 'temp' : 'none', base: s < 50 ? 'weak' : s < 75 ? 'mid' : 'strong' });
      n++;
    });
    save('pq_topics', topics);
    EXT.toast(n ? `برای ${fa(n)} مبحث به‌روز شد؛ سرعت–پاسخ را خودتان تعیین کنید` : 'هنوز جلسه‌ای ثبت نشده');
    render();
  };
  EXT.acts.p_addb = () => {
    const title = document.getElementById('b_title').value.trim();
    if (!title) { document.getElementById('b_title').focus(); return; }
    const L = load('pq_listB', []);
    L.push({ id: uid(), type: document.getElementById('b_type').value, title, min: Math.max(5, +document.getElementById('b_min').value || 30), day: document.getElementById('b_day').value });
    save('pq_listB', L); render();
  };
  EXT.acts.p_delb = b => { save('pq_listB', load('pq_listB', []).filter(x => x.id !== b.dataset.id)); render(); };
  EXT.acts.p_tunesave = () => {
    const v = id => document.getElementById(id).value;
    const L = load('pq_tune', []);
    L.push({ id: uid(), at: Date.now(), score: v('t_score'), mood: +v('t_mood'), err: v('t_err').trim(), mm: v('t_mm'), str: v('t_str'), note: v('t_note').trim() });
    save('pq_tune', L); EXT.toast('جلسهٔ تنظیم ثبت شد'); render();
  };
  EXT.acts.p_deltune = b => { save('pq_tune', load('pq_tune', []).filter(x => x.id !== b.dataset.id)); render(); };

  /* ---------- برنامهٔ ذخیره‌شده (StudyPlan / StudyTask) ---------- */
  function taskList(d) {
    const out = [];
    SLOT.forEach(([k, ic, nm]) => d[k].forEach(x => out.push({ id: uid(), tid: x.it.t.id, name: x.it.t.name, stage: x.name, min: x.min, list: nm, done: false })));
    d.B.forEach(x => out.push({ id: uid(), tid: '', name: x.title, stage: '', min: +x.min, list: 'لیست دوم', done: false }));
    d.tune.forEach(x => out.push({ id: uid(), tid: '', name: x.name, stage: '', min: x.min, list: 'زمان تنظیم', done: false }));
    return out;
  }
  EXT.acts.p_approve = () => {
    const P = buildPlan(); if (!P) return;
    save('pq_plan', { at: Date.now(), start: Core.sod(Date.now()), cfg: { days: P.cfg.days, dailyMin: P.cfg.dailyMin }, days: P.days.map(d => ({ i: d.i, tasks: taskList(d) })) });
    Core.events.emit('plan_saved', { days: P.cfg.days });
    EXT.toast('برنامه تأیید و ذخیره شد'); render();
  };
  EXT.planStatus = () => {
    const pl = load('pq_plan', null); if (!pl || !Array.isArray(pl.days)) return null;
    const idx = Math.floor((Core.sod(Date.now()) - pl.start) / 864e5);
    const today = pl.days[idx] || null;
    const overdue = pl.days.slice(0, Math.max(0, Math.min(idx, pl.days.length))).reduce((a, d) => a + d.tasks.filter(t => !t.done).length, 0);
    return { pl, idx, today, overdue, expired: idx >= pl.days.length };
  };
  EXT.acts.p_task = b => {
    const pl = load('pq_plan', null); if (!pl) return;
    let hit = null; pl.days.forEach(d => d.tasks.forEach(t => { if (t.id === b.dataset.id) hit = t; }));
    if (!hit) return; hit.done = !hit.done; save('pq_plan', pl);
    if (hit.done) Core.events.emit('task_done', { name: hit.name, min: hit.min, list: hit.list });
    render();
  };

  /* ---------- خروجی‌ها ---------- */
  function stageRows(P) { return P.stages.map(s => [s.name, { text: fa(s.min), html: fa(s.min) }]); }

  EXT.docs.plan = () => {
    const c = PCFG(), P = buildPlan();
    const bl = [{ h1: 'برنامهٔ مطالعهٔ شخصی‌سازی‌شده' }, { meta: `تاریخ تهیه: ${EXT.today()} · طول برنامه: ${fa(c.days)} روز · مطالعهٔ روزانه: ${fa(c.dailyMin)} دقیقه` }];
    if (!P) { bl.push({ p: 'هنوز مبحثی ثبت نشده است.' }); return EXT.mk(bl, 'برنامهٔ مطالعه', 'study-plan'); }
    bl.push({ h2: '۱) وضعیت مباحث' }, {
      table: {
        head: ['مبحث', 'ماهیت', 'تسلط', 'آمادگی آزمون', 'پایهٔ ادراکی', 'سرعت–پاسخ', 'اولویت', 'زمان (د)'],
        rows: P.items.map(it => { const p = it.p.p; return [it.t.name, NAT[it.t.nat].fa, lab('mastery', p.mastery), lab('ready', p.ready), lab('base', p.base), lab('speed', p.speed), `${fa(it.p.pts)}/${fa(12)} ${it.p.level[1]}`, fa(it.p.total)]; })
      }
    });
    bl.push({ h2: '۲) مراحل و توصیه‌ها' });
    P.items.forEach(it => { bl.push({ h3: `${it.t.name} (${NAT[it.t.nat].fa})` }, { table: { head: ['مرحله', 'دقیقه'], rows: stageRows(it.p) } }, { ul: it.p.notes }); });
    bl.push({ h2: '۳) برنامهٔ روزانه' });
    P.days.forEach(d => {
      bl.push({ h3: `روز ${fa(d.i + 1)} — ${dayLabel(d.i)} (جمع ${fa(d.total)} دقیقه)` });
      const rows = [];
      SLOT.forEach(([k, ic, nm]) => d[k].forEach(x => rows.push([nm, x.it.t.name, x.name, fa(x.min)])));
      d.B.forEach(x => rows.push(['لیست دوم: ' + TYPEB.find(t => t[0] === x.type)[1], x.title, '', fa(x.min)]));
      d.tune.forEach(x => rows.push(['زمان تنظیم', x.name, '', fa(x.min)]));
      bl.push(rows.length ? { table: { head: ['فهرست', 'مبحث / فعالیت', 'مرحله / توضیح', 'دقیقه'], rows } } : { p: 'مطالعه‌ای زمان‌بندی نشد.' });
    });
    if (P.over >= 10) bl.push({ p: `توجه: حدود ${fa(P.over)} دقیقه از حجم کار در این بازه جا نشد؛ طول برنامه یا زمان روزانه را بیشتر کنید.` });
    bl.push({ h2: '۴) زمان تنظیم' }, { ul: TUNE.map(x => `${x[0]} (${fa(x[1])} دقیقه)`) });
    const T = load('pq_tune', []);
    if (T.length) { const e = T[T.length - 1]; bl.push({ p: `آخرین جلسهٔ تنظیم (${new Date(e.at).toLocaleDateString('fa-IR')}): راهبرد «${e.str}»، مدیریت عاطفی «${e.mm}».` }); }
    bl.push({ h2: '۵) قواعد محاسبه' }, { ul: ['امتیاز اولویت = تسلط + آمادگی + پایهٔ ادراکی + سرعت–پاسخ (حداکثر ۱۲).', 'مرورهای فاصله‌دار بر اساس آمادگی: دائمی ۳ و ۷؛ موقت ۱، ۳ و ۷؛ بدون آمادگی ۱، ۲، ۴ و ۷ روز بعد.', 'هر روز ۱۵ دقیقه مرور شبانگاهی دارد.'] });
    return EXT.mk(bl, 'برنامهٔ مطالعه', 'study-plan');
  };

  EXT.docs.listb = () => {
    const L = load('pq_listB', []);
    return EXT.mk([{ h1: 'لیست دوم: آزمون مدرسه، تکالیف و برنامهٔ روتین' }, { meta: 'تاریخ تهیه: ' + EXT.today() },
      L.length ? { table: { head: ['نوع', 'عنوان', 'روز', 'دقیقه'], rows: L.map(x => [TYPEB.find(t => t[0] === x.type)[1], x.title, x.day === 'all' ? 'هر روز' : 'روز ' + fa(+x.day + 1), fa(x.min)]) } } : { p: 'موردی ثبت نشده است.' }], 'لیست دوم', 'list-two');
  };

  EXT.docs.tune = () => {
    const L = load('pq_tune', []);
    const bl = [{ h1: 'گزارش زمان تنظیم' }, { meta: 'تاریخ تهیه: ' + EXT.today() }];
    if (!L.length) bl.push({ p: 'جلسه‌ای ثبت نشده است.' });
    L.forEach(e => {
      bl.push({ h2: new Date(e.at).toLocaleDateString('fa-IR') }, {
        table: { head: ['مورد', 'مقدار'], rows: [['درصد آزمون', e.score === '' ? '—' : fa(e.score) + '٪'], ['وضعیت عاطفی (۱ تا ۵)', fa(e.mood)], ['خطاها و ضعف‌ها', e.err || '—'], ['مدیریت عاطفی', e.mm], ['راهبرد انتخابی', e.str], ['یادداشت', e.note || '—']] }
      }, { ul: tuneAdvice(e) });
    });
    return EXT.mk(bl, 'گزارش زمان تنظیم', 'tuning-report');
  };
})();
