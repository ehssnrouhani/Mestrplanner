/* guide.js — همراه هوشمند هدایت تحصیلی: آزمونک رغبت (سبک استرانگ) و توانایی (سبک هالند)، جدول امتیازات، ترجیحات و محدودیت‌ها، جدول رشته‌ها، نتیجه */
(function () {
  const { esc, fa, load, save } = EXT;

  const TH = ['R', 'I', 'A', 'S', 'E', 'C'];
  const TN = { R: 'واقع‌گرا (عملی)', I: 'جستجوگر (پژوهشی)', A: 'هنری (خلاق)', S: 'اجتماعی (یاریگر)', E: 'متهور (مدیریتی)', C: 'قراردادی (سازمان‌دهنده)' };

  /* گویه‌ها اصلی و آموزشی‌اند (نه نسخهٔ رسمی آزمون‌ها) */
  const INT = {
    R: ['تعمیر یک وسیلهٔ برقی یا مکانیکی خراب', 'کار با ابزارهایی مثل متّه، اره یا دستگاه جوش', 'کاشتن گیاه یا نگهداری از حیوانات', 'ساخت یا مونتاژ یک سازهٔ عملی با قطعات', 'کار در کارگاه یا فضای باز به‌جای پشت میز', 'کار با ماشین‌آلات و دستگاه‌ها'],
    I: ['انجام آزمایش علمی و ثبت دقیق مشاهده‌ها', 'حل مسئله‌های سخت ریاضی یا منطقی', 'خواندن دربارهٔ کشفیات و پدیده‌های علمی', 'پیدا کردن الگو در جدول‌ها و داده‌ها', 'نوشتن برنامهٔ رایانه‌ای یا طراحی الگوریتم', 'بررسی علت یک پدیده یا خرابی تا رسیدن به ریشهٔ آن'],
    A: ['نقاشی، طراحی یا خوشنویسی', 'نوشتن داستان، شعر یا متن خلاقانه', 'نواختن یا ساختن موسیقی', 'طراحی پوستر، لباس یا دکور', 'عکاسی یا ساخت و تدوین فیلم کوتاه', 'نمایش‌دادن و بازیگری روی صحنه'],
    S: ['کمک به همکلاسی‌ها برای فهمیدن درس', 'گوش‌دادن به مشکل دوستان و همدلی با آن‌ها', 'شرکت در کارهای داوطلبانه و خیریه', 'آموزش دادن به کودکان یا کوچک‌ترها', 'مراقبت از بیمار یا سالمند', 'میانجی‌گری و حل اختلاف بین دو نفر'],
    E: ['سخنرانی یا اداره‌کردن یک جلسه', 'راه‌اندازی یک کسب‌وکار کوچک', 'قانع‌کردن دیگران یا فروش یک محصول', 'رهبری گروه برای رسیدن به یک هدف', 'مذاکره و چانه‌زنی', 'ریسک‌کردن برای رسیدن به سود یا موفقیت بزرگ‌تر'],
    C: ['مرتب‌کردن و فهرست‌بندی اسناد و پرونده‌ها', 'ثبت دقیق ورودی و خروجی (حسابداری ساده)', 'پر کردن فرم‌ها و جدول‌ها با دقت', 'پیروی از دستورالعمل و برنامهٔ منظم', 'کار با صفحه‌گسترده و محاسبات اداری', 'کنترل کیفیت و پیداکردن اشتباه‌های کوچک']
  };
  const ABI = {
    R: ['کار با ابزار و تعمیر وسایل', 'هماهنگی دست و چشم و دقت در کار دستی', 'تشخیص عیب یک دستگاه از روی صدا یا رفتارش', 'توان و استقامت جسمی در کار عملی'],
    I: ['درک مفاهیم ریاضی و علوم', 'یافتن راه‌حل برای مسئلهٔ ناآشنا', 'خواندن و تحلیل نمودار و داده', 'استدلال منطقی و گام‌به‌گام'],
    A: ['ایده‌پردازی و خلق چیزهای تازه', 'بیان خلاق با نوشتن، تصویر یا صدا', 'حس زیبایی‌شناسی و ترکیب رنگ و فرم', 'بیان احساسات و ارائهٔ نمایشی'],
    S: ['درک احساس دیگران', 'توضیح‌دادن مطلب به‌گونه‌ای که دیگران بفهمند', 'همکاری و کار گروهی', 'صبوری و حوصله با آدم‌ها'],
    E: ['اقناع و ترغیب دیگران', 'مدیریت زمان و هماهنگ‌کردن آدم‌ها', 'تصمیم‌گیری در موقعیت نامطمئن', 'اعتمادبه‌نفس در جمع'],
    C: ['نظم و سازمان‌دهی', 'دقت در جزئیات و اعداد', 'رعایت روال و مقررات', 'نگه‌داری منظم مدارک و برنامه‌ها']
  };
  const INTL = [], ABIL = [];
  for (let r = 0; r < 6; r++) TH.forEach(t => INTL.push({ t, q: INT[t][r] }));
  for (let r = 0; r < 4; r++) TH.forEach(t => ABIL.push({ t, q: ABI[t][r] }));

  const COURSES = [['math', 'ریاضی'], ['sci', 'علوم تجربی'], ['fa', 'فارسی و نگارش'], ['ar', 'عربی'], ['soc', 'مطالعات اجتماعی'], ['rel', 'دینی'], ['en', 'زبان انگلیسی'], ['skill', 'کار و فناوری / مهارت عملی']];
  const DIMS = [['hands', 'کار دست‌ورز و عملی (کارگاه، میدانی)'], ['math', 'کار عددی، محاسباتی و استدلالی'], ['people', 'تعامل مستقیم با مردم'], ['create', 'خلاقیت، طراحی و هنر'], ['research', 'پژوهش و آزمایش'], ['early', 'ورود زودتر به بازار کار و درآمد'], ['uni', 'مسیر دانشگاهی بلندمدت و مدرک بالاتر'], ['stable', 'ثبات و امنیت شغلی']];
  const CONS = [['phys', 'محدودیت جسمانی یا سلامتی برای کار عملی، ایستاده یا سنگین', 'ph'], ['cost', 'محدودیت مالی یا ضرورت کوتاه‌بودن مسیر تحصیل', 'co'], ['early', 'نیاز خانواده به ورود زودهنگام به کار', 'early'], ['uni', 'اصرار یا انتظار خانواده برای مسیر دانشگاهی', 'uni']];
  const CL = [['0', 'ندارم'], ['1', 'دارم، انعطاف‌پذیر'], ['2', 'دارم، قطعی']];
  const DESC = [
    ['env', 'محیط کار ترجیحی', ['', 'بیرون / میدانی', 'کارگاه یا کارخانه', 'آزمایشگاه', 'دفتر یا اداری', 'مدرسه یا مرکز درمانی', 'از راه دور', 'ترکیبی']],
    ['hours', 'ساعت کار', ['', 'ثابت و منظم', 'انعطاف‌پذیر', 'شیفتی']],
    ['style', 'شیوهٔ کار', ['', 'فردی', 'تیمی', 'ترکیبی']],
    ['place', 'محل کار و زندگی', ['', 'همین شهر', 'هر شهر ایران', 'خارج از کشور']]
  ];

  /* شاخه‌ها و رشته‌های کلی؛ a = بردار ویژگی‌ها به ترتیب DIMS؛ ph = نیاز جسمانی؛ co = طول/هزینهٔ مسیر؛ c = ضرایب دروس (تقریبی و قابل ویرایش) */
  const FIELDS = [
    { id: 'mp', name: 'ریاضی و فیزیک', br: 'نظری', h: 'IRC', c: [3, 2, 1, 0, 0, 0, 1, 1], a: [2, 5, 1, 2, 4, 1, 5, 3], ph: 1, co: 4, nat: 'بر تفکر ریاضی، مدل‌سازی و علوم پایه تکیه دارد', core: 'ریاضی، فیزیک، شیمی و دروس عمومی', path: 'مهندسی، علوم پایه، رایانه، معماری و مسیرهای فنی-تحلیلی' },
    { id: 'ex', name: 'علوم تجربی', br: 'نظری', h: 'ISR', c: [2, 3, 1, 0, 0, 0, 1, 1], a: [2, 3, 4, 1, 5, 1, 5, 4], ph: 1, co: 5, nat: 'مشاهده، آزمایش و علوم زیستی و زمین', core: 'زیست‌شناسی، شیمی، فیزیک، ریاضی', path: 'پزشکی و پیراپزشکی، داروسازی، دامپزشکی، کشاورزی و علوم پایهٔ زیستی' },
    { id: 'hu', name: 'ادبیات و علوم انسانی', br: 'نظری', h: 'SAE', c: [1, 0, 3, 2, 2, 1, 1, 0], a: [0, 1, 4, 4, 3, 1, 4, 3], ph: 0, co: 3, nat: 'زبان، جامعه، اندیشه و رفتار انسان', core: 'ادبیات، تاریخ و جغرافیا، جامعه‌شناسی، روان‌شناسی، اقتصاد، منطق', path: 'حقوق، روان‌شناسی، مدیریت، علوم تربیتی، ادبیات، علوم اجتماعی و رسانه' },
    { id: 'is', name: 'علوم و معارف اسلامی', br: 'نظری', h: 'SCE', c: [0, 0, 2, 3, 1, 3, 1, 0], a: [0, 1, 4, 2, 3, 2, 3, 4], ph: 0, co: 3, nat: 'فقه، معارف و علوم دینی', core: 'فقه و حقوق، علوم قرآنی، عربی، فلسفه و منطق', path: 'علوم دینی و حوزوی، الهیات، حقوق و مشاغل فرهنگی-تبلیغی' },
    { id: 'te', name: 'فنی‌وحرفه‌ای — صنعت و فناوری', br: 'فنی‌وحرفه‌ای', h: 'RIC', c: [2, 2, 1, 0, 0, 0, 1, 3], a: [5, 3, 1, 2, 2, 5, 3, 4], ph: 4, co: 2, nat: 'مهارت فنی و کارگاهی همراه با مبانی نظری', core: 'برق، الکترونیک، مکانیک، ساختمان، نقشه‌کشی، رایانه و…', path: 'ورود به بازار کار با مهارت، کاردانی و کارشناسی فنی' },
    { id: 'sv', name: 'فنی‌وحرفه‌ای — خدمات (اداری، مالی و…)', br: 'فنی‌وحرفه‌ای', h: 'CES', c: [2, 0, 2, 0, 1, 0, 2, 1], a: [1, 3, 3, 1, 1, 4, 3, 4], ph: 1, co: 2, nat: 'مهارت‌های خدماتی، اداری و مالی', core: 'حسابداری، امور اداری، خدمات و گردشگری و…', path: 'کاردانی و کارشناسی مرتبط، اشتغال در بخش اداری-مالی و خدمات' },
    { id: 'ag', name: 'کشاورزی', br: 'فنی‌وحرفه‌ای / کاردانش', h: 'RIS', c: [1, 3, 1, 0, 0, 0, 0, 3], a: [5, 2, 2, 1, 3, 4, 3, 3], ph: 4, co: 2, nat: 'تولید گیاهی و دامی و صنایع غذایی', core: 'باغبانی، زراعت، دامپروری، صنایع غذایی', path: 'کشاورزی و منابع طبیعی، کسب‌وکار کشاورزی، کاردانی و کارشناسی مرتبط' },
    { id: 'ar', name: 'هنر (هنرستان‌های هنری)', br: 'فنی‌وحرفه‌ای / کاردانش', h: 'ARE', c: [0, 0, 2, 0, 1, 0, 1, 3], a: [4, 1, 2, 5, 1, 4, 3, 2], ph: 3, co: 3, nat: 'خلق اثر و مهارت‌های تجسمی، نمایشی و موسیقی', core: 'طراحی و گرافیک، سینما، موسیقی، صنایع دستی، طراحی دوخت و…', path: 'دانشگاه‌های هنر، طراحی، معماری داخلی، صنایع خلاق و کار آزاد هنری' },
    { id: 'sk', name: 'کاردانش — مهارت‌محور', br: 'کاردانش', h: 'RCE', c: [1, 1, 1, 0, 0, 0, 0, 3], a: [5, 1, 2, 2, 1, 5, 1, 3], ph: 4, co: 1, nat: 'آموزش مهارت‌محور و کوتاه‌تر برای اشتغال', core: 'مهارت‌های حرفه‌ای عملی در گروه‌های صنعت، خدمات، کشاورزی و هنر', path: 'اشتغال یا خوداشتغالی و ادامه در کاردانی‌های مرتبط' }
  ];

  const GD = { int: {}, abi: {}, grades: {}, w: { g: 35, i: 20, a: 20, p: 25 }, coef: {}, prefs: {}, cons: {}, avail: {}, desc: { env: '', hours: '', style: '', place: '', jobs: '', limits: '' }, name: '' };
  const G = () => { const g = load('pq_guide', {}), o = {}; Object.keys(GD).forEach(k => { o[k] = (GD[k] && typeof GD[k] === 'object') ? Object.assign({}, GD[k], g[k] || {}) : (g[k] !== undefined ? g[k] : GD[k]); }); return o; };
  const SG = g => save('pq_guide', g);
  const cof = (f, g, ci) => (g.coef[f.id] && g.coef[f.id][ci] !== undefined && g.coef[f.id][ci] !== '') ? +g.coef[f.id][ci] : f.c[ci];
  const pc = v => v === null || v === undefined ? '—' : fa(Math.round(v)) + '٪';

  /* ---------- محاسبات ---------- */
  function themeScores(g) {
    const o = {};
    TH.forEach(t => {
      let is = 0, ic = 0, as = 0, ac = 0;
      INTL.forEach((it, i) => { if (it.t === t && g.int[i] !== undefined) { is += g.int[i]; ic++; } });
      ABIL.forEach((it, i) => { if (it.t === t && g.abi[i] !== undefined) { as += g.abi[i]; ac++; } });
      const iv = ic ? is / (ic * 2) * 100 : null, av = ac ? (as - ac) / (ac * 4) * 100 : null;
      o[t] = { i: iv, a: av, c: iv !== null && av !== null ? (iv + av) / 2 : (iv !== null ? iv : av) };
    });
    return o;
  }
  const code = ts => TH.filter(t => ts[t].c !== null).sort((x, y) => ts[y].c - ts[x].c || (ts[y].i || 0) - (ts[x].i || 0)).slice(0, 3).join('');

  function fieldScores(g) {
    const ts = themeScores(g), w = g.w, hasPref = Object.keys(g.prefs).length > 0;
    return FIELDS.map(f => {
      let gr = null, num = 0, den = 0;
      COURSES.forEach(([k], ci) => { const v = g.grades[k]; if (v !== '' && v != null && !isNaN(+v)) { const cf = cof(f, g, ci); num += cf * (+v); den += cf * 20; } });
      if (den > 0) gr = num / den * 100;
      const fit = key => { let s = 0, ws = 0;[3, 2, 1].forEach((wt, k) => { const v = ts[f.h[k]][key]; if (v !== null) { s += wt * v; ws += wt; } }); return ws ? s / ws : null; };
      const ifit = fit('i'), afit = fit('a');
      let pf = null;
      if (hasPref) { let s = 0, m = 0; DIMS.forEach(([id], di) => { const pv = +(g.prefs[id] ?? 3); s += pv * f.a[di]; m += pv * 5; }); pf = s / m * 100; }
      let pen = 0;
      CONS.forEach(([id, , key]) => { const lv = +(g.cons[id] || 0); const at = key === 'ph' ? f.ph : key === 'co' ? f.co : key === 'early' ? 5 - f.a[5] : 5 - f.a[6]; pen += (lv === 1 ? 8 : lv === 2 ? 25 : 0) * at / 5; });
      const comps = [[gr, +w.g], [ifit, +w.i], [afit, +w.a], [pf, +w.p]].filter(c => c[0] !== null && c[1] > 0);
      const ws = comps.reduce((a, c) => a + c[1], 0);
      let fin = ws ? comps.reduce((a, c) => a + c[0] * c[1], 0) / ws - pen : null;
      if (fin !== null) fin = Math.max(0, Math.min(100, fin));
      return { f, gr, ifit, afit, pf, pen, fin, out: g.avail[f.id] === false };
    });
  }
  const ranked = g => fieldScores(g).sort((a, b) => (a.out - b.out) || ((b.fin ?? -1) - (a.fin ?? -1)));

  /* ---------- نماها ---------- */
  EXT.views.guide = () => {
    const sg = EXT.seg('guide', [['tests', 'آزمونک‌ها'], ['score', 'جدول امتیازات'], ['pref', 'ترجیحات و محدودیت‌ها'], ['fields', 'جدول رشته‌ها'], ['result', 'نتیجه']]);
    return sg + ({ tests: vTests, score: vScore, pref: vPref, fields: vFields, result: vResult }[EXT.state.guide] || vTests)();
  };

  const bars = (v, cls) => `<div class="meter"><i style="width:${v === null ? 0 : Math.round(v)}%"></i></div>`;

  function vTests() {
    const g = G();
    const q1 = INTL.map((it, i) => `<div class="qi"><div>${fa(i + 1)}. ${esc(it.q)}</div><div class="qo">${[[2, 'دوست دارم'], [1, 'بی‌تفاوتم'], [0, 'دوست ندارم']].map(([v, l]) => `<button data-act="g_ans" data-k="int" data-i="${i}" data-v="${v}" class="${g.int[i] === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`).join('');
    const q2 = ABIL.map((it, i) => `<div class="qi"><div>${fa(i + 1)}. ${esc(it.q)}</div><div class="qo">${[1, 2, 3, 4, 5].map(v => `<button data-act="g_ans" data-k="abi" data-i="${i}" data-v="${v}" class="${g.abi[i] === v ? 'on' : ''}">${fa(v)}</button>`).join('')}</div></div>`).join('');
    return `<div class="tip" style="margin:0 0 10px">این‌ها آزمونک‌های کوتاه و آموزشی‌اند (گویه‌های اصلیِ این اپ، نه نسخهٔ رسمی). الگوی کار هر دو بر شش گرایش هالند (R-I-A-S-E-C) استوار است. برای تصمیم نهایی از مشاور مدرسه و آزمون‌های رسمی کمک بگیرید.</div>
    <section class="card"><h2>۱) آزمونک رغبت (سبک استرانگ) — <span id="gp_i">${fa(Object.keys(g.int).length)} از ${fa(INTL.length)}</span></h2><div class="tip" style="margin:0 0 4px">انجام هر فعالیت را چقدر دوست دارید؟</div>${q1}</section>
    <section class="card"><h2>۲) آزمونک توانایی (سبک هالند) — <span id="gp_a">${fa(Object.keys(g.abi).length)} از ${fa(ABIL.length)}</span></h2><div class="tip" style="margin:0 0 4px">توانایی خود را بسنجید: ۱ ضعیف … ۵ عالی</div>${q2}</section>
    <div class="row"><button class="btn" data-act="x_sub" data-m="guide" data-s="result">مشاهدهٔ نتیجه</button><button class="btn ghost" data-act="g_reset">پاک‌کردن پاسخ‌ها</button></div>${EXT.bar('gtests')}`;
  }
  EXT.acts.g_ans = b => {
    const g = G(); g[b.dataset.k][b.dataset.i] = +b.dataset.v; SG(g);
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    const a = document.getElementById('gp_i'), c = document.getElementById('gp_a');
    if (a) a.textContent = fa(Object.keys(g.int).length) + ' از ' + fa(INTL.length);
    if (c) c.textContent = fa(Object.keys(g.abi).length) + ' از ' + fa(ABIL.length);
  };
  EXT.acts.g_reset = () => { if (confirm('پاسخ‌های هر دو آزمونک پاک شود؟')) { const g = G(); g.int = {}; g.abi = {}; SG(g); render(); } };

  function rankTable(g) {
    const R = ranked(g);
    return `<div class="tw"><table class="tb"><thead><tr><th>رشته</th><th>درسی</th><th>رغبت</th><th>توانایی</th><th>ترجیح</th><th>جریمه</th><th>نهایی</th></tr></thead><tbody>${R.map(r => `<tr style="${r.out ? 'opacity:.5' : ''}"><td>${esc(r.f.name)}${r.out ? '<br><small>در دسترس نیست</small>' : ''}</td><td>${pc(r.gr)}</td><td>${pc(r.ifit)}</td><td>${pc(r.afit)}</td><td>${pc(r.pf)}</td><td>${r.pen ? '−' + fa(Math.round(r.pen)) : '—'}</td><td><b style="color:var(--gold2)">${pc(r.fin)}</b>${bars(r.fin)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function vScore() {
    const g = G();
    const gin = COURSES.map(([k, l]) => `<label>${l}<input type="number" inputmode="decimal" min="0" max="20" step="0.25" value="${esc(g.grades[k] ?? '')}" data-m="gg" data-f="${k}" placeholder="از ۲۰"></label>`);
    const rowsG = []; for (let i = 0; i < gin.length; i += 2) rowsG.push(`<div class="row">${gin[i]}${gin[i + 1] || ''}</div>`);
    const wl = [['g', 'نمرات دروس'], ['i', 'رغبت'], ['a', 'توانایی'], ['p', 'ترجیحات']];
    const coefTbl = `<div class="tw"><table class="tb"><thead><tr><th>رشته</th>${COURSES.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${FIELDS.map(f => `<tr><td>${esc(f.name)}</td>${COURSES.map((c, ci) => `<td><input type="number" inputmode="decimal" min="0" max="9" step="0.5" value="${cof(f, g, ci)}" data-m="gc" data-fid="${f.id}" data-ci="${ci}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<section class="card"><h2>نمرات دروس (از ۲۰)</h2><div class="tip" style="margin:0 0 6px">میانگین نمرهٔ سال‌های اخیر هر درس را بنویسید؛ درس‌های خالی نادیده گرفته می‌شود.</div>${rowsG.join('')}</section>
    <section class="card"><h2>وزن عوامل در امتیاز نهایی</h2><div class="row">${wl.slice(0, 2).map(([k, l]) => `<label>${l}<input type="number" inputmode="numeric" min="0" max="100" value="${g.w[k]}" data-m="gw" data-f="${k}"></label>`).join('')}</div><div class="row">${wl.slice(2).map(([k, l]) => `<label>${l}<input type="number" inputmode="numeric" min="0" max="100" value="${g.w[k]}" data-m="gw" data-f="${k}"></label>`).join('')}</div><div class="tip" style="margin:0">وزن‌ها خودکار به صد تبدیل می‌شوند. عاملی که داده‌اش کامل نیست (مثلاً آزمونک را نداده‌اید) از محاسبه کنار می‌رود.</div></section>
    <section class="card"><h2>جدول امتیازات هدایت تحصیلی</h2><div id="g_tbl">${rankTable(g)}</div><div class="tip">امتیاز نهایی = میانگین وزنی عوامل − جریمهٔ محدودیت‌های قطعی. این ابزار فقط کمک‌تصمیم است و جایگزین محاسبهٔ رسمی مدرسه نیست.</div></section>
    <details class="card"><summary>ضرایب دروس هر رشته (قابل ویرایش)</summary><div class="tip">این ضرایب تقریبی و آموزشی‌اند. ضرایب رسمی سال جاری را از مدرسه یا اداره آموزش‌وپرورش بگیرید و اینجا جایگزین کنید.</div>${coefTbl}<button class="btn sm dim" data-act="g_coefreset">بازگشت به ضرایب پیش‌فرض</button></details>${EXT.bar('gscore')}`;
  }
  EXT.acts.g_coefreset = () => { const g = G(); g.coef = {}; SG(g); render(); EXT.toast('ضرایب پیش‌فرض برگشت'); };

  function vPref() {
    const g = G();
    const sl = DIMS.map(([id, l]) => `<div class="qi"><div>${esc(l)}</div><div class="rng"><span style="font-size:11px;color:var(--mut)">کم</span><input type="range" min="1" max="5" step="1" value="${g.prefs[id] ?? 3}" data-m="gp" data-f="${id}"><span style="font-size:11px;color:var(--mut)">زیاد</span><b id="pv_${id}">${fa(g.prefs[id] ?? 3)}</b></div></div>`).join('');
    const cs = CONS.map(([id, l]) => `<div class="qi"><div>${esc(l)}</div><select data-m="gcon" data-f="${id}">${EXT.opts(CL, g.cons[id] || '0')}</select></div>`).join('');
    const ds = DESC.map(([id, l, o]) => `<label>${l}<select data-m="gd" data-f="${id}">${o.map(x => `<option ${g.desc[id] === x ? 'selected' : ''} value="${esc(x)}">${x || '— انتخاب کنید —'}</option>`).join('')}</select></label>`);
    return `<div class="tip" style="margin:0 0 10px">این جدول را خودتان با ملاک‌های زیر کامل می‌کنید. ترجیحات و محدودیت‌های قطعی در امتیاز رشته‌ها اثر می‌گذارند.</div>
    <section class="card"><h2>الف) ترجیحات شغلی (۱ تا ۵)</h2><div class="tip" style="margin:0">در شغل آینده این موارد چقدر برایتان مهم است؟</div>${sl}</section>
    <section class="card"><h2>ب) ملاک‌های توصیفی</h2><div class="row">${ds[0]}${ds[1]}</div><div class="row">${ds[2]}${ds[3]}</div>
    <label>شغل‌ها یا الگوهای موردعلاقه<input data-m="gd" data-f="jobs" value="${esc(g.desc.jobs)}" placeholder="مثلاً: مهندس برق، معلم، طراح"></label></section>
    <section class="card"><h2>ج) محدودیت‌ها</h2>${cs}<label style="margin-top:8px">توضیح سایر محدودیت‌ها<textarea data-m="gd" data-f="limits" style="min-height:70px" placeholder="مثلاً: نبود هنرستان مرتبط در شهر، شرایط پذیرش خاص…">${esc(g.desc.limits)}</textarea></label></section>${EXT.bar('gpref')}`;
  }

  function vFields() {
    const g = G();
    const cards = FIELDS.map(f => `<div class="fcard"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b>${esc(f.name)}</b><div><span class="chip n">${esc(f.br)}</span><span class="chip">هالند: ${esc(f.h)}</span></div></div>
    <label class="ck" style="border:0;padding:0;white-space:nowrap;font-size:12px"><input type="checkbox" data-m="gav" data-f="${f.id}" ${g.avail[f.id] === false ? '' : 'checked'}><span>در دسترس من</span></label></div>
    <div style="margin-top:4px"><b>ماهیت:</b> ${esc(f.nat)}</div><div><b>محتوا:</b> ${esc(f.core)}</div><div><b>مسیر ادامه:</b> ${esc(f.path)}</div></div>`).join('');
    return `<section class="card"><h2>دسته‌بندی رشته‌ها و ماهیت آن‌ها</h2><div class="tip" style="margin:0 0 6px">اگر رشته‌ای در شهر یا منطقهٔ شما وجود ندارد، «در دسترس من» را بردارید تا از رتبه‌بندی کنار برود. این فهرست کلی است؛ نام دقیق رشته‌های فنی‌وحرفه‌ای و کاردانش ممکن است در هر سال تغییر کند (گزارش‌هایی از بازطراحی آن‌ها منتشر شده)، پس فهرست سال جاری را از مدرسه بگیرید.</div>${cards}</section>${EXT.bar('gfields')}`;
  }

  function insights(ts) {
    const out = [];
    TH.forEach(t => { const x = ts[t]; if (x.i !== null && x.a !== null) { if (x.i - x.a >= 25) out.push(`در گرایش «${TN[t]}» رغبت از توانایی بیشتر است؛ با تمرین و آموزش می‌توان آن را تقویت کرد.`); else if (x.a - x.i >= 25) out.push(`در گرایش «${TN[t]}» توانایی از رغبت بیشتر است؛ یک توانمندیِ احتمالاً نادیده‌گرفته‌شده است.`); } });
    return out;
  }

  function vResult() {
    const g = G(), ts = themeScores(g), cd = code(ts), R = ranked(g).filter(r => !r.out && r.fin !== null).slice(0, 3);
    const ins = insights(ts);
    const th = TH.map(t => `<tr><td>${t} — ${TN[t]}</td><td>${pc(ts[t].i)}</td><td>${pc(ts[t].a)}</td><td><b>${pc(ts[t].c)}</b>${bars(ts[t].c)}</td></tr>`).join('');
    return `<section class="card"><h2>نتیجهٔ هدایت تحصیلی</h2><label>نام دانش‌آموز (برای گزارش)<input data-m="gn" value="${esc(g.name)}" placeholder="اختیاری"></label>
    <div class="big" style="margin:4px 0">${cd || '—'}</div><div style="text-align:center;font-size:12.5px;color:var(--mut)">${cd ? 'کد سه‌حرفی گرایش (ترکیب رغبت و توانایی)' : 'ابتدا آزمونک‌ها را پاسخ دهید'}</div>
    <div class="tw"><table class="tb"><thead><tr><th>گرایش</th><th>رغبت</th><th>توانایی</th><th>ترکیبی</th></tr></thead><tbody>${th}</tbody></table></div>
    ${ins.length ? `<ul style="font-size:13px;padding-right:18px">${ins.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>
    <section class="card"><h2>رشته‌های پیشنهادی</h2>${R.length ? R.map((r, i) => `<div class="hrow"><span>${fa(i + 1)}. <b>${esc(r.f.name)}</b><br><small style="color:var(--mut)">${esc(r.f.br)} · ${esc(r.f.nat)}</small></span><b style="color:var(--gold2)">${pc(r.fin)}</b></div>`).join('') : '<div class="empty">برای رتبه‌بندی، حداقل آزمونک رغبت یا نمرات دروس را کامل کنید.</div>'}
    <div class="tip">این نتیجه فقط یک راهنمای اولیه است. تصمیم نهایی را با خانواده، مشاور مدرسه و ضوابط رسمی سال جاری بگیرید.</div></section>${EXT.bar('gresult')}`;
  }

  /* ---------- رویدادها ---------- */
  EXT.inputs.push(e => {
    const d = e.target.dataset || {}, m = d.m; if (!m) return;
    const g0 = () => G();
    if (m === 'gg' && e.type === 'change') { const g = g0(); g.grades[d.f] = e.target.value; SG(g); const t = document.getElementById('g_tbl'); if (t) t.innerHTML = rankTable(g); }
    else if (m === 'gw' && e.type === 'change') { const g = g0(); g.w[d.f] = Math.max(0, Math.min(100, +e.target.value || 0)); SG(g); const t = document.getElementById('g_tbl'); if (t) t.innerHTML = rankTable(g); }
    else if (m === 'gc' && e.type === 'change') { const g = g0(); (g.coef[d.fid] = g.coef[d.fid] || {})[d.ci] = e.target.value; SG(g); const t = document.getElementById('g_tbl'); if (t) t.innerHTML = rankTable(g); }
    else if (m === 'gp' && e.type === 'input') { const g = g0(); g.prefs[d.f] = +e.target.value; SG(g); const b = document.getElementById('pv_' + d.f); if (b) b.textContent = fa(e.target.value); }
    else if (m === 'gcon' && e.type === 'change') { const g = g0(); g.cons[d.f] = e.target.value; SG(g); }
    else if (m === 'gd' && (e.type === 'change' || e.type === 'input')) { const g = g0(); g.desc[d.f] = e.target.value; SG(g); }
    else if (m === 'gav' && e.type === 'change') { const g = g0(); g.avail[d.f] = e.target.checked; SG(g); }
    else if (m === 'gn' && e.type === 'input') { const g = g0(); g.name = e.target.value; SG(g); }
  });

  /* ---------- بلوک‌های خروجی ---------- */
  const cname = g => g.name ? ` — ${g.name}` : '';
  function bTests(g) {
    const ts = themeScores(g), cd = code(ts);
    return [{ h2: 'نتیجهٔ آزمونک‌های رغبت و توانایی' }, { p: `کد سه‌حرفی گرایش: ${cd || '—'} · پاسخ رغبت: ${fa(Object.keys(g.int).length)} از ${fa(INTL.length)} · پاسخ توانایی: ${fa(Object.keys(g.abi).length)} از ${fa(ABIL.length)}` },
    { table: { head: ['گرایش', 'رغبت', 'توانایی', 'ترکیبی'], rows: TH.map(t => [`${t} — ${TN[t]}`, pc(ts[t].i), pc(ts[t].a), pc(ts[t].c)]) } }, ...(insights(ts).length ? [{ ul: insights(ts) }] : []),
    { p: 'توجه: گویه‌ها آموزشی و اصلی‌اند و جایگزین آزمون‌های رسمی نیستند.' }];
  }
  function bScore(g) {
    const R = ranked(g), wsum = (+g.w.g + +g.w.i + +g.w.a + +g.w.p) || 1;
    return [{ h2: 'جدول امتیازات هدایت تحصیلی' },
    { table: { head: ['درس', 'نمره از ۲۰'], rows: COURSES.map(([k, l]) => [l, g.grades[k] === '' || g.grades[k] == null ? '—' : fa(g.grades[k])]) } },
    { p: `وزن عوامل: نمرات ${fa(Math.round(g.w.g / wsum * 100))}٪ · رغبت ${fa(Math.round(g.w.i / wsum * 100))}٪ · توانایی ${fa(Math.round(g.w.a / wsum * 100))}٪ · ترجیحات ${fa(Math.round(g.w.p / wsum * 100))}٪` },
    { table: { head: ['رشته', 'درسی', 'رغبت', 'توانایی', 'ترجیح', 'جریمه', 'نهایی'], rows: R.map(r => [r.f.name + (r.out ? ' (در دسترس نیست)' : ''), pc(r.gr), pc(r.ifit), pc(r.afit), pc(r.pf), r.pen ? '−' + fa(Math.round(r.pen)) : '—', pc(r.fin)]) } },
    { p: 'ضرایب دروس تقریبی و قابل ویرایش‌اند؛ ضرایب رسمی را از مدرسه بگیرید.' }];
  }
  function bPref(g) {
    return [{ h2: 'جدول ترجیحات و محدودیت‌های شغلی' },
    { table: { head: ['ترجیح شغلی', 'اهمیت (۱ تا ۵)'], rows: DIMS.map(([id, l]) => [l, fa(g.prefs[id] ?? 3)]) } },
    { table: { head: ['ملاک', 'انتخاب شما'], rows: [...DESC.map(([id, l]) => [l, g.desc[id] || '—']), ['شغل‌ها یا الگوهای موردعلاقه', g.desc.jobs || '—']] } },
    { table: { head: ['محدودیت', 'وضعیت'], rows: [...CONS.map(([id, l]) => [l, CL.find(x => x[0] === String(g.cons[id] || '0'))[1]]), ['سایر محدودیت‌ها', g.desc.limits || '—']] } }];
  }
  function bFields(g) {
    return [{ h2: 'دسته‌بندی رشته‌ها و ماهیت آن‌ها' },
    { table: { head: ['رشته', 'شاخه', 'ماهیت', 'محتوا', 'هالند', 'مسیر ادامه', 'در دسترس من'], rows: FIELDS.map(f => [f.name, f.br, f.nat, f.core, f.h, f.path, g.avail[f.id] === false ? 'خیر' : 'بله']) } },
    { p: 'فهرست کلی است؛ نام دقیق رشته‌های فنی‌وحرفه‌ای و کاردانش را از مدرسه بگیرید.' }];
  }
  function bResult(g) {
    const R = ranked(g).filter(r => !r.out && r.fin !== null).slice(0, 3);
    return [{ h2: 'رشته‌های پیشنهادی' }, R.length ? { table: { head: ['رتبه', 'رشته', 'شاخه', 'امتیاز'], rows: R.map((r, i) => [fa(i + 1), r.f.name, r.f.br, pc(r.fin)]) } } : { p: 'داده برای رتبه‌بندی کافی نیست.' },
    { p: 'این نتیجه فقط راهنمای اولیه است؛ تصمیم نهایی را با خانواده، مشاور مدرسه و ضوابط رسمی سال جاری بگیرید.' }];
  }
  const mkDoc = (title, file, fn) => () => { const g = G(); return EXT.mk([{ h1: title + cname(g) }, { meta: 'تاریخ تهیه: ' + EXT.today() }, ...fn(g)], title, file); };
  EXT.docs.gtests = mkDoc('گزارش آزمونک‌های رغبت و توانایی', 'guidance-tests', bTests);
  EXT.docs.gscore = mkDoc('جدول امتیازات هدایت تحصیلی', 'guidance-scores', bScore);
  EXT.docs.gpref = mkDoc('جدول ترجیحات و محدودیت‌های شغلی', 'guidance-preferences', bPref);
  EXT.docs.gfields = mkDoc('جدول رشته‌ها و ماهیت آن‌ها', 'guidance-fields', bFields);
  EXT.docs.gresult = mkDoc('گزارش جامع هدایت تحصیلی', 'guidance-report', g => [...bTests(g), ...bScore(g), ...bPref(g), ...bFields(g), ...bResult(g)]);
})();
