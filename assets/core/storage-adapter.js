/*! MPStorage — لایهٔ ذخیره‌سازی هستهٔ مستر پلنر
 *  اولویت: IndexedDB  →  جایگزین: localStorage  →  حافظهٔ موقت.
 *  همهٔ متدها Promise برمی‌گردانند. هیچ وابستگی بیرونی ندارد.
 *  فروشگاه‌ها: events | sessions | reviews | quizzes | kv
 */
(function(root){
'use strict';
var DB_NAME='mestr-core',DB_VER=1;
var SCHEMA={
  events:{keyPath:'id',indexes:['ts','type'],sort:'ts',limit:5000},
  sessions:{keyPath:'id',indexes:['startedAt'],sort:'startedAt',limit:5000},
  reviews:{keyPath:'id',indexes:['due'],sort:null,limit:0},
  quizzes:{keyPath:'id',indexes:['ts'],sort:'ts',limit:5000},
  kv:{keyPath:'key',indexes:[],sort:null,limit:0}
};
var FB_PREFIX='mestr.core.fb.',FB_EVENT_CAP=500;

function create(opt){
  opt=opt||{};
  var mode=null,db=null,mem={},openP=null;
  var ls=null;
  try{ls=opt.ls===undefined?root.localStorage:opt.ls;if(ls){ls.setItem('__mp_t','1');ls.removeItem('__mp_t');}}catch(e){ls=null;}
  var idbFactory=opt.idb===undefined?root.indexedDB:opt.idb;

  function openIDB(){
    return new Promise(function(res,rej){
      if(!idbFactory)return rej(new Error('no-idb'));
      var rq;try{rq=idbFactory.open(DB_NAME,DB_VER);}catch(e){return rej(e);}
      var t=setTimeout(function(){rej(new Error('idb-timeout'));},4000);
      rq.onupgradeneeded=function(){
        var d=rq.result;
        Object.keys(SCHEMA).forEach(function(n){
          if(d.objectStoreNames.contains(n))return;
          var s=d.createObjectStore(n,{keyPath:SCHEMA[n].keyPath});
          SCHEMA[n].indexes.forEach(function(ix){s.createIndex(ix,ix);});
        });
      };
      rq.onsuccess=function(){clearTimeout(t);res(rq.result);};
      rq.onerror=function(){clearTimeout(t);rej(rq.error||new Error('idb-error'));};
      rq.onblocked=function(){clearTimeout(t);rej(new Error('idb-blocked'));};
    });
  }

  function open(){
    if(openP)return openP;
    openP=(opt.force==='localStorage'||opt.force==='memory'?Promise.reject(new Error('forced')):openIDB())
      .then(function(d){db=d;mode='idb';d.onversionchange=function(){try{d.close();}catch(e){}};})
      .catch(function(){mode=(ls&&opt.force!=='memory')?'localStorage':'memory';})
      .then(function(){return api;});
    return openP;
  }

  /* ---------- جایگزین (localStorage / حافظه) ---------- */
  function fbLoad(store){
    if(mem[store])return mem[store];
    var o={};
    if(mode==='localStorage'&&ls){try{o=JSON.parse(ls.getItem(FB_PREFIX+store))||{};}catch(e){o={};}}
    mem[store]=o;return o;
  }
  function fbFlush(store){
    if(mode!=='localStorage'||!ls)return;
    try{
      var o=mem[store],cap=store==='events'?FB_EVENT_CAP:0;
      if(cap){
        var ks=Object.keys(o);
        if(ks.length>cap){
          ks.sort(function(a,b){return (o[a].ts||0)-(o[b].ts||0);}).slice(0,ks.length-cap).forEach(function(k){delete o[k];});
        }
      }
      ls.setItem(FB_PREFIX+store,JSON.stringify(o));
    }catch(e){
      /* سهمیه پر شد: به حافظهٔ موقت تنزل می‌دهیم تا برنامه نشکند */
      mode='memory';
    }
  }

  /* ---------- IndexedDB ---------- */
  function tx(store,rw,fn){
    return new Promise(function(res,rej){
      var t;try{t=db.transaction(store,rw?'readwrite':'readonly');}catch(e){return rej(e);}
      var st=t.objectStore(store),out;
      try{out=fn(st);}catch(e){try{t.abort();}catch(x){}return rej(e);}
      t.oncomplete=function(){res(out&&'result' in out?out.result:undefined);};
      t.onerror=function(){rej(t.error||new Error('tx-error'));};
      t.onabort=function(){rej(t.error||new Error('tx-abort'));};
    });
  }
  function bad(store){return SCHEMA[store]?null:Promise.reject(new Error('unknown store '+store));}

  function put(store,obj){
    var bd=bad(store);if(bd)return bd;
    return open().then(function(){
      if(mode==='idb')return tx(store,true,function(s){return s.put(obj);}).then(function(){return obj;});
      var k=obj[SCHEMA[store].keyPath];fbLoad(store)[k]=obj;fbFlush(store);return obj;
    });
  }
  function get(store,key){
    var bd=bad(store);if(bd)return bd;
    return open().then(function(){
      if(mode==='idb')return tx(store,false,function(s){return s.get(key);}).then(function(v){return v||null;});
      return fbLoad(store)[key]||null;
    });
  }
  function getAll(store){
    var bd=bad(store);if(bd)return bd;
    return open().then(function(){
      if(mode==='idb')return tx(store,false,function(s){return s.getAll();}).then(function(v){return v||[];});
      var o=fbLoad(store);return Object.keys(o).map(function(k){return o[k];});
    });
  }
  function del(store,key){
    var bd=bad(store);if(bd)return bd;
    return open().then(function(){
      if(mode==='idb')return tx(store,true,function(s){return s.delete(key);}).then(function(){return true;});
      delete fbLoad(store)[key];fbFlush(store);return true;
    });
  }
  function clear(store){
    var bd=bad(store);if(bd)return bd;
    return open().then(function(){
      if(mode==='idb')return tx(store,true,function(s){return s.clear();}).then(function(){return true;});
      mem[store]={};fbFlush(store);return true;
    });
  }
  function count(store){
    var bd=bad(store);if(bd)return bd;
    return open().then(function(){
      if(mode==='idb')return tx(store,false,function(s){return s.count();});
      return Object.keys(fbLoad(store)).length;
    });
  }
  /* حذف قدیمی‌ترین‌ها وقتی تعداد از سقف بیشتر شد */
  function prune(store){
    var bd=bad(store);if(bd)return bd;
    var sc=SCHEMA[store];
    if(!sc.limit||!sc.sort)return Promise.resolve(0);
    return getAll(store).then(function(all){
      if(all.length<=sc.limit)return 0;
      all.sort(function(a,b){return (a[sc.sort]||0)-(b[sc.sort]||0);});
      var extra=all.slice(0,all.length-sc.limit);
      return Promise.all(extra.map(function(x){return del(store,x[sc.keyPath]);})).then(function(){return extra.length;});
    });
  }

  var api={
    open:open,put:put,get:get,getAll:getAll,delete:del,clear:clear,count:count,prune:prune,
    mode:function(){return mode;},
    close:function(){try{if(db)db.close();}catch(e){}},
    stores:Object.keys(SCHEMA)
  };
  return api;
}
root.MPStorage={create:create,DB_NAME:DB_NAME,DB_VER:DB_VER,SCHEMA:SCHEMA};
})(typeof globalThis!=='undefined'?globalThis:this);