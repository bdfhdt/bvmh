/* Repository layer: localStorage for records, IndexedDB for attachments. Replace these methods with API calls later. */
(function (App) {
  var P = 'cerp_', cache = {};
  var SILENT = { audit: 1, notifRead: 1, drafts: 1 };
  function key(c) { return P + c; }
  var DB = {
    all: function (c) { if (!cache[c]) { try { cache[c] = JSON.parse(localStorage.getItem(key(c)) || '[]'); } catch (e) { cache[c] = []; } } return cache[c]; },
    save: function (c, arr) { cache[c] = arr; try { localStorage.setItem(key(c), JSON.stringify(arr)); } catch (e) { if (App.toast) App.toast(App.t('مساحة التخزين ممتلئة'), 'error'); } App.events.emit('db:' + c); App.events.emit('db:change', c); },
    get: function (c, id) { return DB.all(c).find(function (x) { return x.id === id; }); },
    where: function (c, fn) { return DB.all(c).filter(fn); },
    insert: function (c, obj) { obj.id = obj.id || App.U.uid(c.slice(0, 3)); obj.createdAt = obj.createdAt || new Date().toISOString(); var a = DB.all(c).slice(); a.push(obj); DB.save(c, a); log('create', c, obj); return obj; },
    update: function (c, id, patch) { var a = DB.all(c).slice(), i = a.findIndex(function (x) { return x.id === id; }); if (i < 0) return null; a[i] = Object.assign({}, a[i], patch, { updatedAt: new Date().toISOString() }); DB.save(c, a); log('update', c, a[i], Object.keys(patch)); return a[i]; },
    remove: function (c, id) { var it = DB.get(c, id); DB.save(c, DB.all(c).filter(function (x) { return x.id !== id; })); log('delete', c, it || { id: id }); return it; },
    restore: function (c, obj) { var a = DB.all(c).slice(); a.push(obj); DB.save(c, a); log('restore', c, obj); },
    getObj: function (k, def) { try { var v = JSON.parse(localStorage.getItem(key(k))); return v == null ? def : v; } catch (e) { return def; } },
    setObj: function (k, v) { localStorage.setItem(key(k), JSON.stringify(v)); App.events.emit('db:' + k); },
    collections: ['users', 'patients', 'doctors', 'employees', 'appointments', 'visits', 'prescriptions', 'labs', 'invoices', 'services', 'insurers', 'claims', 'coupons', 'packages', 'memberships', 'creditNotes', 'expenses', 'shifts', 'items', 'movements', 'suppliers', 'purchaseOrders', 'attendance', 'payroll', 'advances', 'queue', 'surveys', 'certificates', 'plans', 'audit', 'notifRead', 'drafts', 'rxTemplates'],
    exportAll: function () { var o = { _app: 'clinic-erp', _v: 1, exportedAt: new Date().toISOString() }; DB.collections.forEach(function (c) { o[c] = DB.all(c); }); o.settings = DB.getObj('settings', {}); o.perms = DB.getObj('perms', null); o.prefs = DB.getObj('prefs', {}); return o; },
    importAll: function (o) { if (!o || o._app !== 'clinic-erp') throw new Error('bad file'); DB.collections.forEach(function (c) { DB.save(c, o[c] || []); }); ['settings', 'perms', 'prefs'].forEach(function (k) { if (o[k]) DB.setObj(k, o[k]); }); },
    wipe: function () { Object.keys(localStorage).filter(function (k) { return k.indexOf(P) === 0 && k !== P + 'session'; }).forEach(function (k) { localStorage.removeItem(k); }); cache = {}; return DB.files.clear(); }
  };
  function log(action, c, obj, fields) {
    if (SILENT[c]) return;
    var u = App.auth && App.auth.user ? App.auth.user() : null;
    var a = DB.all('audit').slice(); a.push({ id: App.U.uid('aud'), at: new Date().toISOString(), user: u ? u.name : 'system', role: u ? u.role : '', action: action, entity: c, ref: obj && (obj.name || obj.number || obj.title || obj.id), fields: (fields || []).filter(function (f) { return f !== 'updatedAt'; }).join(', ') });
    if (a.length > 3000) a = a.slice(-3000);
    cache.audit = a; try { localStorage.setItem(key('audit'), JSON.stringify(a)); } catch (e) { }
  }
  DB.log = function (action, entity, ref) { log(action, entity, { name: ref }); };
  DB.silent = function (fn) { var s = log; log = function () { }; try { fn(); } finally { log = s; } };
  // IndexedDB file store (attachments, Blob/Base64)
  var dbp;
  function idb() { if (dbp) return dbp; dbp = new Promise(function (res, rej) { if (!window.indexedDB) return rej(new Error('IndexedDB unavailable')); var r = indexedDB.open('clinic-erp-files', 1); r.onupgradeneeded = function () { var s = r.result.createObjectStore('files', { keyPath: 'id' }); s.createIndex('owner', 'owner'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); return dbp; }
  function tx(mode, fn) { return idb().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('files', mode), req = fn(t.objectStore('files')); t.oncomplete = function () { res(req && 'result' in req ? req.result : undefined); }; t.onerror = function () { rej(t.error); }; }); }); }
  DB.files = {
    put: function (f) { f.id = f.id || App.U.uid('fil'); f.at = f.at || new Date().toISOString(); log('upload', 'files', f); return tx('readwrite', function (s) { return s.put(f); }).then(function () { return f; }); },
    list: function (owner) { return tx('readonly', function (s) { return s.index('owner').getAll(owner); }); },
    get: function (id) { return tx('readonly', function (s) { return s.get(id); }); },
    del: function (id) { log('delete', 'files', { id: id }); return tx('readwrite', function (s) { return s.delete(id); }); },
    clear: function () { return tx('readwrite', function (s) { return s.clear(); }).catch(function () { }); }
  };
  App.db = DB;
})(window.App);
