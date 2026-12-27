/*! MPEvents — قرارداد رویدادهای آموزشی + گذرگاه رویداد سبک
 *  قالب یکسان: {id, v, type, ts, topicId, activityId, data, private}
 *  شنونده‌ای که خطا بدهد مانع شنونده‌های دیگر نمی‌شود؛ رویداد تکراری (با همان id) دوباره منتشر نمی‌شود.
 */
(function(root){
'use strict';
var SCHEMA_VERSION=1;

function uid(){
  var r='';
  try{var a=new Uint8Array(8);root.crypto.getRandomValues(a);for(var i=0;i<a.length;i++)r+=('0'+a[i].toString(16)).slice(-2);}
  catch(e){r=Math.random().toString(16).slice(2,18);}
  return Date.now().toString(36)+'-'+r;
}
/* هم‌ارزسازی متن فارسی برای شناسهٔ مبحث */
function norm(s){
  return String(s==null?'':s).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
}
function topicId(label){var n=norm(label);return n?'t:'+n.slice(0,90):null;}

var isStr=function(v){return typeof v==='string'&&v.length>0;};
var isNum=function(v){return typeof v==='number'&&isFinite(v);};
var RESULTS=['remembered','partial','forgot'];

/* برای هر نوع رویداد: تابع اعتبارسنجی داده (null = درست، وگرنه متن خطا) */
var TYPES={
  study_started:function(d){return isStr(d.topicLabel)?null:'topicLabel لازم است';},
  focus_session_started:function(d){return isStr(d.sessionId)&&isNum(d.plannedSec)&&d.plannedSec>0?null:'sessionId و plannedSec لازم است';},
  focus_session_completed:function(d){return isStr(d.sessionId)&&isNum(d.activeSec)&&d.activeSec>=0?null:'sessionId و activeSec لازم است';},
  focus_session_aborted:function(d){return isStr(d.sessionId)&&isNum(d.activeSec)&&d.activeSec>=0?null:'sessionId و activeSec لازم است';},
  pqrst_completed:function(d){return isStr(d.topicLabel)?null:'topicLabel لازم است';},
  quiz_submitted:function(d){
    if(!isStr(d.quizId))return 'quizId لازم است';
    if(!(Number.isInteger(d.total)&&d.total>0))return 'total باید عدد صحیح مثبت باشد';
    if(!(Number.isInteger(d.correct)&&d.correct>=0&&d.correct<=d.total))return 'correct باید بین ۰ و total باشد';
    return null;
  },
  review_added:function(d){return isStr(d.reviewId)?null:'reviewId لازم است';},
  review_completed:function(d){return isStr(d.reviewId)&&RESULTS.indexOf(d.result)>-1?null:'reviewId و result معتبر لازم است';},
  plan_updated:function(d){return isStr(d.scope)?null:'scope لازم است';},
  ui_event:function(d){return isStr(d.tool)&&isStr(d.event)?null:'tool و event لازم است';}
};

function validate(ev){
  if(!ev||typeof ev!=='object')return 'رویداد باید شیء باشد';
  if(!isStr(ev.id))return 'id لازم است';
  if(ev.v!==SCHEMA_VERSION)return 'نسخهٔ قالب پشتیبانی نمی‌شود';
  if(!isStr(ev.type)||!TYPES[ev.type])return 'نوع رویداد ناشناخته: '+ev.type;
  if(!isNum(ev.ts)||ev.ts<=0)return 'ts نامعتبر است';
  if(!ev.data||typeof ev.data!=='object')return 'data باید شیء باشد';
  return TYPES[ev.type](ev.data);
}
function create(type,data,o){
  o=o||{};
  var ev={
    id:o.id||uid(),v:SCHEMA_VERSION,type:type,
    ts:isNum(o.ts)?o.ts:Date.now(),
    topicId:o.topicId||null,activityId:o.activityId||null,
    data:data||{},private:!!o.private
  };
  var err=validate(ev);
  return err?{ok:false,error:err}:{ok:true,event:ev};
}

function createBus(opt){
  opt=opt||{};
  var subs={},seen=[],seenSet={},errors=[],tab=uid(),chan=null;
  function on(type,fn){if(typeof fn!=='function')return function(){};(subs[type]=subs[type]||[]).push(fn);return function(){off(type,fn);};}
  function off(type,fn){var a=subs[type];if(!a)return;var i=a.indexOf(fn);if(i>-1)a.splice(i,1);}
  function remember(id){seen.push(id);seenSet[id]=1;if(seen.length>300){delete seenSet[seen.shift()];}}
  function deliver(ev,meta){
    [].concat(subs[ev.type]||[],subs['*']||[]).forEach(function(fn){
      try{fn(ev,meta||{});}catch(e){errors.push({type:ev.type,message:String(e&&e.message||e)});if(errors.length>20)errors.shift();}
    });
  }
  function emit(ev,meta){
    if(!ev||seenSet[ev.id])return false;
    remember(ev.id);
    deliver(ev,meta);
    if(chan&&!(meta&&meta.remote)){try{chan.postMessage({tab:tab,ev:ev});}catch(e){}}
    return true;
  }
  if(opt.broadcast!==false&&typeof root.BroadcastChannel==='function'){
    try{
      chan=new root.BroadcastChannel(opt.channel||'mestr-core');
      chan.onmessage=function(m){
        var d=m&&m.data;
        if(!d||d.tab===tab||validate(d.ev))return;
        emit(d.ev,{remote:true});
      };
    }catch(e){chan=null;}
    if(chan&&typeof chan.unref==='function')chan.unref();
  }
  return {on:on,off:off,emit:emit,errors:function(){return errors.slice();},close:function(){try{if(chan)chan.close();}catch(e){}chan=null;}};
}

root.MPEvents={
  SCHEMA_VERSION:SCHEMA_VERSION,TYPES:Object.keys(TYPES),RESULTS:RESULTS,
  uid:uid,norm:norm,topicId:topicId,validate:validate,create:create,createBus:createBus
};
})(typeof globalThis!=='undefined'?globalThis:this);