/*! MestrPlannerCore — هستهٔ مرکزی یادگیری مستر پلنر (فاز ۱، فقط محلی)
 *  بدون DOM، بدون وابستگی بیرونی، بدون سرور و هوش مصنوعی ابری.
 *  داده‌ها فقط در مرورگر همین دستگاه می‌مانند. اشتراک‌گذاری فقط با رضایت صریح (پیش‌فرض: خاموش).
 *  وابسته به: MPEvents (events.js) و MPStorage (storage-adapter.js)
 */
(function(root){
'use strict';
var E=root.MPEvents,S=root.MPStorage;
var DAY=86400000;
var TRACKER_KEY='mp.learning-tracker.v1',TODOS_KEY='mp.quick_todos.v1',LEGACY_KEY='mestr.events';
var noop=function(){};

/* ---------- تاریخ (محلی) ---------- */
function dayStart(ts){var d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();}
function addDays(ts,n){var d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime();}
function dayKey(ts){var d=new Date(ts),m=d.getMonth()+1,day=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(day<10?'0':'')+day;}

/* ---------- زمان‌بند مرور (رابط قابل گسترش) ----------
 * رابط: {name, label, version, firstDue(now), next(record, result, now) → {step, due}}
 * «ladder-v1» فقط یک نردبان ساده با فاصله‌های ثابت است؛ نه FSRS و نه SM-2.
 * الگوریتم علمی‌تر باید با آزمون و توضیح، با registerScheduler اضافه شود.
 */
var LADDER=[1,3,7,14,30,60];
var ladderV1={
  name:'ladder-v1',label:'نردبان ساده (فاصله‌های ثابت ۱، ۳، ۷، ۱۴، ۳۰، ۶۰ روز)',version:1,
  firstDue:function(now){return addDays(dayStart(now),LADDER[0]);},
  next:function(rec,result,now){
    var step=rec.step||0;
    if(result==='remembered')step=Math.min(step+1,LADDER.length-1);
    else if(result==='forgot')step=0;
    return {step:step,due:addDays(dayStart(now),LADDER[step])};
  }
};

/* ---------- آمار (توابع خالص؛ قابل آزمون) ---------- */
function windowSum(sessions,from,to){
  var sec=0,n=0,c=0;
  sessions.forEach(function(s){if(s.startedAt>=from&&s.startedAt<to){sec+=s.activeSec||0;n++;if(s.completed)c++;}});
  return {min:Math.round(sec/60),sec:sec,sessions:n,completed:c};
}
function streak(sessions,now){
  var days={};sessions.forEach(function(s){days[dayKey(s.startedAt)]=1;});
  var cur=dayStart(now),n=0;
  if(!days[dayKey(cur)])cur=addDays(cur,-1);
  while(days[dayKey(cur)]&&n<400){n++;cur=addDays(cur,-1);}
  return n;
}
var MIN_SESSIONS_FOR_PROGRESS=2;
function progress(sessions,now){
  if(sessions.length<MIN_SESSIONS_FOR_PROGRESS){
    return {status:'insufficient',reason:'داده کافی نیست؛ دست‌کم دو جلسهٔ تمرکز ثبت‌شده لازم است.',have:sessions.length,need:MIN_SESSIONS_FOR_PROGRESS};
  }
  var d0=dayStart(now);
  var last7=windowSum(sessions,addDays(d0,-6),addDays(d0,1));
  var prev7=windowSum(sessions,addDays(d0,-13),addDays(d0,-6));
  return {
    status:'ok',last7:last7,prev7:prev7,
    compare:prev7.sessions>0?{deltaMin:last7.min-prev7.min}:null, /* فقط با تاریخچهٔ خود دانش‌آموز */
    streakDays:streak(sessions,now),
    completionRate:last7.sessions>0?Math.round(last7.completed/last7.sessions*100):null
  };
}
function dueReviews(reviews,now){
  var end=addDays(dayStart(now),1)-1;
  var due=reviews.filter(function(r){return r.due<=end;}).sort(function(a,b){return a.due-b.due;});
  if(!reviews.length)return {status:'insufficient',reason:'هنوز مبحثی برای مرور ثبت نشده است.',items:[],total:0};
  var upcoming=reviews.filter(function(r){return r.due>end;}).sort(function(a,b){return a.due-b.due;})[0]||null;
  return {status:'ok',items:due,total:reviews.length,nextDue:upcoming?upcoming.due:null};
}
var MIN_QUESTIONS_PER_TOPIC=5;
function practiceGaps(quizzes,reviews){
  var by={};
  quizzes.forEach(function(q){
    if(!q.topicId)return;
    var o=by[q.topicId]||(by[q.topicId]={topicId:q.topicId,label:q.topicLabel,total:0,correct:0,quizzes:0});
    o.total+=q.total;o.correct+=q.correct;o.quizzes++;
  });
  var weak=Object.keys(by).map(function(k){var o=by[k];o.accuracy=Math.round(o.correct/o.total*100);return o;})
    .filter(function(o){return o.total>=MIN_QUESTIONS_PER_TOPIC;})
    .sort(function(a,b){return a.accuracy-b.accuracy;}).slice(0,3);
  var forgot=reviews.map(function(r){
    var f=(r.history||[]).filter(function(h){return h.result==='forgot';}).length;
    return {topicId:r.topicId,label:r.topicLabel,forgot:f,of:(r.history||[]).length};
  }).filter(function(x){return x.forgot>0;}).sort(function(a,b){return b.forgot-a.forgot;}).slice(0,3);
  if(!weak.length&&!forgot.length){
    return {status:'insufficient',reason:'داده کافی نیست؛ برای هر مبحث دست‌کم '+MIN_QUESTIONS_PER_TOPIC+' سؤال یا یک مرورِ «فراموش‌شده» لازم است.',weak:[],forgot:[]};
  }
  return {status:'ok',weak:weak,forgot:forgot};
}
function todayPlan(sessions,goal,doneToday,todos,now){
  var d0=dayStart(now),min=windowSum(sessions,d0,addDays(d0,1)).min;
  var pending=todos.filter(function(t){return t&&t.done===false;});
  if(!goal&&!pending.length){
    return {status:'insufficient',reason:'هنوز هدف یادگیری یا کار سریعی برای امروز ثبت نشده است.',focusMinToday:min,goal:null,pending:[]};
  }
  return {
    status:'ok',focusMinToday:min,goal:goal,doneToday:!!doneToday,
    remainingMin:goal?Math.max(0,goal.minutes-min):null,
    pending:pending.slice(0,3).map(function(t){return String(t.text||'').slice(0,80);}),pendingCount:pending.length
  };
}

/* ---------- نمونه‌سازی هسته ---------- */
function createCore(opt){
  opt=opt||{};
  var clock=opt.clock||function(){return Date.now();};
  var store=opt.storage||S.create();
  var bus=opt.bus||E.createBus({broadcast:opt.broadcast});
  var ls=opt.ls;if(ls===undefined){try{ls=root.localStorage;}catch(e){ls=null;}}
  var readyP=null,profile=null,active=null,beatTimer=null;
  var schedulers={'ladder-v1':ladderV1},scheduler=ladderV1;
  var health={storageMode:null,lastError:null};
  var api={};

  function whenReady(fn){return init().then(fn);}
  function fail(msg){return Promise.reject(new Error(msg));}
  function lsJSON(key){try{return ls?JSON.parse(ls.getItem(key)):null;}catch(e){return null;}}

  function newProfile(){
    return {id:E.uid(),createdAt:clock(),schemaVersion:1,
      privacy:{shareWithParents:false,shareWithTeachers:false,syncConsent:false}};
  }

  /* ---------- راه‌اندازی ---------- */
  function init(){
    if(readyP)return readyP;
    readyP=store.open()
      .then(function(){health.storageMode=store.mode();return store.get('kv','profile');})
      .then(function(p){
        if(p&&p.value){profile=p.value;return null;}
        profile=newProfile();return store.put('kv',{key:'profile',value:profile});
      })
      .then(recoverActive)
      .then(migrateLegacy)
      .then(function(){return Promise.all([store.prune('events'),store.prune('sessions'),store.prune('quizzes')]);})
      .then(function(){return api;})
      .catch(function(e){health.lastError=String(e&&e.message||e);return api;});
    return readyP;
  }

  /* مهاجرت کنترل‌شدهٔ mestr.events (فقط کپی؛ کلید قدیمی دست‌نخورده می‌ماند) */
  function migrateLegacy(){
    return store.get('kv','migrated.legacy-events.v1').then(function(flag){
      if(flag)return null;
      var arr=lsJSON(LEGACY_KEY);
      var done=function(n){return store.put('kv',{key:'migrated.legacy-events.v1',value:{at:clock(),count:n}});};
      if(!Array.isArray(arr)||!arr.length)return done(0);
      var items=[];
      arr.forEach(function(x,i){
        if(!x||typeof x.tool!=='string'||typeof x.event!=='string'||typeof x.ts!=='number')return;
        var r=E.create('ui_event',{tool:x.tool.slice(0,60),event:x.event.slice(0,60),legacy:true},
          {id:'legacy-'+x.ts+'-'+i,ts:x.ts});
        if(r.ok)items.push(r.event);
      });
      return Promise.all(items.map(function(ev){return store.put('events',ev);})).then(function(){return done(items.length);});
    });
  }

  /* ---------- جلسهٔ تمرکز ---------- */
  function persistActive(){
    var snap=active?JSON.parse(JSON.stringify(active)):null;
    return whenReady(function(){
      return snap?store.put('kv',{key:'activeFocus',value:snap}):store.delete('kv','activeFocus');
    }).catch(noop);
  }
  function startBeat(){
    stopBeat();
    if(typeof setInterval!=='function')return;
    beatTimer=setInterval(heartbeat,15000);
    if(beatTimer&&beatTimer.unref)beatTimer.unref();
  }
  function heartbeat(){if(active&&active.status==='running'){active.lastBeat=clock();persistActive();return true;}return false;}
  function stopBeat(){if(beatTimer){clearInterval(beatTimer);beatTimer=null;}}
  function accrue(t){
    if(active&&active.status==='running'){active.activeMs+=Math.max(0,t-active.resumedAt);active.resumedAt=t;}
  }
  function saveSession(a,endTs,completed,reason){
    var sec=Math.round(a.activeMs/1000);
    if(!completed&&sec<30)return Promise.resolve(null); /* نویز: جلسهٔ کمتر از ۳۰ ثانیه ذخیره نمی‌شود */
    var s={id:a.id,topicId:a.topicId,topicLabel:a.topicLabel,plannedSec:a.plannedSec,startedAt:a.startedAt,
      endedAt:endTs,activeSec:sec,completed:completed,reason:reason||null,private:false};
    return store.put('sessions',s).then(function(){
      /* بدون whenReady: این تابع داخل init هم صدا زده می‌شود و انتظار دوباره باعث بن‌بست می‌شد */
      return recordRaw(completed?'focus_session_completed':'focus_session_aborted',
        {sessionId:s.id,activeSec:sec,plannedSec:s.plannedSec,reason:reason||null},{topicId:s.topicId});
    }).then(function(){return s;});
  }
  function recoverActive(){
    if(active)return null;
    return store.get('kv','activeFocus').then(function(rec){
      if(!rec||!rec.value||active)return null;
      var a=rec.value;
      if(a.status==='running')a.activeMs+=Math.max(0,(a.lastBeat||a.resumedAt)-a.resumedAt);
      return saveSession(a,a.lastBeat||a.resumedAt,false,'interrupted').then(function(){return store.delete('kv','activeFocus');});
    });
  }
  var focus={
    /* شروع یا ازسرگیری؛ همیشه همگام (sync) برمی‌گردد تا رابط کاربری منتظر نماند */
    start:function(o){
      o=o||{};var t=clock();
      if(active){
        if(active.status==='paused'){active.status='running';active.resumedAt=t;active.lastBeat=t;startBeat();persistActive();}
        return active.id;
      }
      var label=String(o.topic||'').trim().slice(0,90);
      active={id:E.uid(),topicId:E.topicId(label),topicLabel:label,
        plannedSec:o.plannedSec>0?Math.round(o.plannedSec):1500,
        startedAt:t,activeMs:0,resumedAt:t,lastBeat:t,status:'running'};
      persistActive();startBeat();
      record('focus_session_started',{sessionId:active.id,plannedSec:active.plannedSec},{topicId:active.topicId}).catch(noop);
      return active.id;
    },
    pause:function(){
      if(!active||active.status!=='running')return false;
      accrue(clock());active.status='paused';stopBeat();persistActive();return true;
    },
    complete:function(){return finish(true,null);},
    abort:function(reason){return finish(false,reason||'abort');},
    heartbeat:heartbeat,
    current:function(){return active?{id:active.id,topicLabel:active.topicLabel,status:active.status}:null;}
  };
  function finish(completed,reason){
    if(!active)return Promise.resolve(null);
    var t=clock();accrue(t);
    var a=active;active=null;stopBeat();
    persistActive();
    return whenReady(function(){return saveSession(a,t,completed,reason);}).catch(function(e){health.lastError=String(e&&e.message||e);return null;});
  }

  /* ---------- ثبت رویداد ---------- */
  function recordRaw(type,data,o){
    o=o||{};
    var r=E.create(type,data,{ts:clock(),topicId:o.topicId,activityId:o.activityId,id:o.id,private:o.private});
    if(!r.ok)return fail(r.error);
    return store.put('events',r.event).then(function(){bus.emit(r.event);return r.event;});
  }
  function record(type,data,o){return whenReady(function(){return recordRaw(type,data,o);});}

  /* ---------- مرور ---------- */
  function addReview(o){
    var label=String((o&&o.topic)||'').trim().slice(0,90);
    if(!label)return fail('عنوان مبحث لازم است');
    var tid=E.topicId(label),t=clock();
    return whenReady(function(){return store.getAll('reviews');}).then(function(all){
      var ex=all.filter(function(r){return r.topicId===tid;})[0];
      if(ex)return {record:ex,duplicate:true};
      var rec={id:E.uid(),topicId:tid,topicLabel:label,createdAt:t,step:0,due:scheduler.firstDue(t),
        reviewCount:0,history:[],scheduler:scheduler.name,private:false};
      return store.put('reviews',rec)
        .then(function(){return record('review_added',{reviewId:rec.id},{topicId:tid});})
        .then(function(){return {record:rec,duplicate:false};});
    });
  }
  function completeReview(id,result){
    if(E.RESULTS.indexOf(result)<0)return fail('نتیجهٔ مرور نامعتبر است');
    var t=clock();
    return whenReady(function(){return store.get('reviews',id);}).then(function(rec){
      if(!rec)return fail('مرور پیدا نشد');
      var n=scheduler.next(rec,result,t);
      rec.history=(rec.history||[]).concat([{ts:t,result:result}]).slice(-50);
      rec.step=n.step;rec.due=n.due;rec.reviewCount=(rec.reviewCount||0)+1;rec.scheduler=scheduler.name;
      return store.put('reviews',rec)
        .then(function(){return record('review_completed',{reviewId:id,result:result,nextDue:rec.due},{topicId:rec.topicId});})
        .then(function(){return rec;});
    });
  }
  function removeReview(id){return whenReady(function(){return store.delete('reviews',id);});}

  /* ---------- آزمون / تمرین ---------- */
  function recordQuiz(o){
    o=o||{};
    var label=String(o.topic||'').trim().slice(0,90);
    var total=Number(o.total),correct=Number(o.correct);
    if(!label)return fail('عنوان مبحث لازم است');
    if(!(Number.isInteger(total)&&total>0))return fail('تعداد سؤال باید عدد صحیح مثبت باشد');
    if(!(Number.isInteger(correct)&&correct>=0&&correct<=total))return fail('تعداد درست باید بین ۰ و تعداد سؤال باشد');
    var q={id:E.uid(),topicId:E.topicId(label),topicLabel:label,ts:clock(),total:total,correct:correct,
      source:String(o.source||'manual').slice(0,40),private:false};
    return whenReady(function(){return store.put('quizzes',q);})
      .then(function(){return record('quiz_submitted',{quizId:q.id,total:total,correct:correct},{topicId:q.topicId});})
      .then(function(){return q;});
  }
  /* نقطهٔ اتصال ابزارهای آینده (PQRST و ...) */
  function recordPqrst(o){
    var label=String((o&&o.topic)||'').trim().slice(0,90);
    if(!label)return fail('عنوان مبحث لازم است');
    return record('pqrst_completed',{topicLabel:label},{topicId:E.topicId(label)});
  }

  /* ---------- خواندن فقط‌خواندنی از ابزارهای موجود ---------- */
  function trackerGoal(){
    var p=lsJSON(TRACKER_KEY);
    if(!p||p.schemaVersion!==1||!p.goal||typeof p.goal.topic!=='string')return null;
    var m=Number(p.goal.minutes);
    return {topic:p.goal.topic.slice(0,90),mode:String(p.goal.mode||''),minutes:m>0?m:30,days:Number(p.goal.days)||5};
  }
  function trackerDoneToday(){
    var p=lsJSON(TRACKER_KEY);
    return !!(p&&p.records&&p.records[dayKey(clock())]===true);
  }
  function todos(){var a=lsJSON(TODOS_KEY);return Array.isArray(a)?a:[];}

  /* ---------- داشبورد ---------- */
  function dashboard(){
    return whenReady(function(){
      return Promise.all([store.getAll('sessions'),store.getAll('reviews'),store.getAll('quizzes')]);
    }).then(function(r){
      var now=clock(),sessions=r[0],reviews=r[1],quizzes=r[2];
      return {
        now:now,
        today:todayPlan(sessions,trackerGoal(),trackerDoneToday(),todos(),now),
        review:dueReviews(reviews,now),
        practice:practiceGaps(quizzes,reviews),
        progress:progress(sessions,now),
        scheduler:{name:scheduler.name,label:scheduler.label}
      };
    });
  }
  function counts(){
    return whenReady(function(){
      return Promise.all(['events','sessions','reviews','quizzes'].map(function(s){return store.count(s);}));
    }).then(function(c){return {events:c[0],sessions:c[1],reviews:c[2],quizzes:c[3],storageMode:health.storageMode};});
  }

  /* ---------- حریم خصوصی، پشتیبان، پاک‌سازی ---------- */
  function setPrivacy(p){
    return whenReady(function(){
      Object.keys(p||{}).forEach(function(k){if(k in profile.privacy)profile.privacy[k]=p[k]===true;});
      return store.put('kv',{key:'profile',value:profile});
    }).then(function(){return profile.privacy;});
  }
  function exportData(o){
    var inc=!!(o&&o.includePrivate);
    return whenReady(function(){return Promise.all(['events','sessions','reviews','quizzes'].map(function(s){return store.getAll(s);}));})
      .then(function(r){
        var f=function(a){return inc?a:a.filter(function(x){return !x.private;});};
        return {app:'MestrPlannerCore',schemaVersion:1,exportedAt:clock(),profile:{id:profile.id,createdAt:profile.createdAt},
          events:f(r[0]),sessions:f(r[1]),reviews:f(r[2]),quizzes:f(r[3])};
      });
  }
  /* خروجی اشتراک‌گذاری: فقط آمار تجمیعی و فقط با رضایت صریح؛ بدون عنوان مباحث و یادداشت */
  function exportForShare(audience){
    var key=audience==='parents'?'shareWithParents':audience==='teachers'?'shareWithTeachers':null;
    if(!key)return fail('مخاطب نامعتبر است');
    return whenReady(function(){
      if(!profile.privacy[key])return {ok:false,reason:'no_consent'};
      return store.getAll('sessions').then(function(s){
        var p=progress(s,clock());
        return {ok:true,summary:p.status==='ok'?{last7:p.last7,streakDays:p.streakDays}:{status:'insufficient'}};
      });
    });
  }
  function wipe(){
    return whenReady(function(){
      active=null;stopBeat();
      return Promise.all(store.stores.map(function(s){return store.clear(s);}));
    }).then(function(){
      profile=newProfile();
      return store.put('kv',{key:'profile',value:profile});
    }).then(function(){return true;});
  }

  function registerScheduler(s){
    if(!s||typeof s.name!=='string'||typeof s.next!=='function'||typeof s.firstDue!=='function')throw new Error('رابط زمان‌بند ناقص است');
    schedulers[s.name]=s;
  }
  function useScheduler(name){if(!schedulers[name])throw new Error('زمان‌بند ناشناخته');scheduler=schedulers[name];return scheduler.name;}

  api={
    init:init,record:record,focus:focus,
    reviews:{add:addReview,complete:completeReview,remove:removeReview,list:function(){return whenReady(function(){return store.getAll('reviews');});}},
    recordQuiz:recordQuiz,recordPqrst:recordPqrst,
    dashboard:dashboard,counts:counts,
    on:bus.on,off:bus.off,
    trackerGoal:trackerGoal,
    setPrivacy:setPrivacy,privacy:function(){return whenReady(function(){return JSON.parse(JSON.stringify(profile.privacy));});},
    exportData:exportData,exportForShare:exportForShare,wipe:wipe,
    registerScheduler:registerScheduler,useScheduler:useScheduler,
    health:function(){return {storageMode:health.storageMode,lastError:health.lastError,listenerErrors:bus.errors().length};},
    stats:{progress:progress,dueReviews:dueReviews,practiceGaps:practiceGaps,todayPlan:todayPlan,windowSum:windowSum,streak:streak,dayStart:dayStart,addDays:addDays,dayKey:dayKey},
    ladder:LADDER.slice(),version:'1.0.0'
  };
  return api;
}

var inst=createCore();
inst.create=createCore;
root.MestrPlannerCore=inst;
})(typeof globalThis!=='undefined'?globalThis:this);