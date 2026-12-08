/**
 * Insurance Plan Finder — Customers API (Nov 16 2026). Google Apps Script Web App.
 * Sheet tab "Customers": row 1 = header, 1 row per customer. pages = JSON list of linked page ids.
 * Setup: new Google Sheet "IPF Customers" > Extensions > Apps Script > paste > Run setup() once (log shows TOKEN)
 *        > Deploy > New deployment > Web app (Execute as: Me, Access: Anyone) > copy URL.
 * POST (text/plain) JSON {token, action:'get'} | {token, action:'save', rows:[...]}
 * Safety: 'save' with 0 rows is refused if the sheet has data; every save keeps the previous copy in tab "History".
 */
var COLS = ['id', 'name', 'sex', 'age', 'dob', 'icon', 'pages', 'note', 'updated_at', 'bought', 'notes', 'legacy'];   // Dec 3 2026: legacy = 'Y' -> shown in LegacyMan
function setup() {
  var ss = SpreadsheetApp.getActive();
  ['Customers', 'History'].forEach(function (n) { if (!ss.getSheetByName(n)) ss.insertSheet(n); });
  ss.getSheetByName('Customers').getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
  ss.getSheetByName('History').getRange(1, 1, 1, 2).setValues([['ts', 'json']]).setFontWeight('bold');
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('TOKEN')) p.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, ''));
  Logger.log('TOKEN = ' + p.getProperty('TOKEN'));
}
function doGet() { return out_({ ok: true, app: 'IPF Customers API' }); }
function doPost(e) {
  var r; try { r = JSON.parse(e.postData.contents || '{}'); } catch (x) { return out_({ ok: false, error: 'bad json' }); }
  if (r.token !== PropertiesService.getScriptProperties().getProperty('TOKEN')) return out_({ ok: false, error: 'unauthorized' });
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var sh = SpreadsheetApp.getActive().getSheetByName('Customers'); if (!sh) { setup(); sh = SpreadsheetApp.getActive().getSheetByName('Customers'); }
    var cur = read_(sh);
    if (r.action === 'get') return out_({ ok: true, rows: cur });
    if (r.action === 'save') {
      var rows = r.rows || [];
      if (!rows.length && cur.length) return out_({ ok: false, error: 'refusing to save 0 rows over ' + cur.length + ' existing' });
      var h = SpreadsheetApp.getActive().getSheetByName('History');
      h.appendRow([new Date().toISOString(), JSON.stringify(cur)]);
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, COLS.length).clearContent();
      var now = new Date().toISOString();
      var vals = rows.map(function (o) { return COLS.map(function (c) { var v = c === 'updated_at' ? (o[c] || now) : o[c]; return v == null ? '' : (typeof v === 'object' ? JSON.stringify(v) : v); }); });
      if (vals.length) sh.getRange(2, 1, vals.length, COLS.length).setValues(vals);
      return out_({ ok: true, rows: vals.length });
    }
    // Dec 8 2026: CashMan › Insurance Payments — change ONE contract's pay log / surrender value without overwriting the rest.
    // {action:'pay', cid, uid, op:'add'|'del'|'sv', rec:{id,due,d,amt,ch,rm} | id | {sv_now, sv_at}}
    if (r.action === 'pay') {
      var bi = COLS.indexOf('bought'), ui = COLS.indexOf('updated_at'), last = sh.getLastRow(); if (last < 2) return out_({ ok: false, error: 'no data' });
      var data = sh.getRange(2, 1, last - 1, COLS.length).getValues(), row = -1;
      for (var i = 0; i < data.length; i++) if (String(data[i][0]) === String(r.cid)) { row = i; break; }
      if (row < 0) return out_({ ok: false, error: 'customer not found' });
      var B; try { B = JSON.parse(data[row][bi] || '[]'); } catch (x) { B = []; } if (!Array.isArray(B)) B = B ? [B] : [];
      var p = B.filter(function (x) { return x && x.uid === r.uid; })[0]; if (!p) return out_({ ok: false, error: 'policy not found' });
      SpreadsheetApp.getActive().getSheetByName('History').appendRow([new Date().toISOString(), JSON.stringify({ pay: r, before: p.pay || [], sv: p.sv_now })]);
      if (!Array.isArray(p.pay)) p.pay = [];
      if (r.op === 'add' && r.rec) { p.pay = p.pay.filter(function (x) { return x.id !== r.rec.id; }); p.pay.push(r.rec); }
      else if (r.op === 'del') p.pay = p.pay.filter(function (x) { return x.id !== r.id; });
      else if (r.op === 'sv' && r.rec) { p.sv_now = r.rec.sv_now; p.sv_at = r.rec.sv_at; }
      // Dec 8 2026: {op:'div', rec:{year, amt, kind:'a'|'f'}} — amt '' deletes the year
      // Dec 8 2026: {op:'au', rec:{au:bool, au_dm:'dd/mm', card_id}} — autopay set from CashMan (same fields as IPF policy form)
      else if (r.op === 'au' && r.rec) { p.au = !!r.rec.au; p.au_dm = r.rec.au_dm || ''; if (r.rec.card_id !== undefined) p.au_card = r.rec.card_id || ''; }
      // Dec 8 2026: {op:'rprem', rec:{<rider uid>: premium}} — update rider premiums from latest actual payment
      else if (r.op === 'rprem' && r.rec) { B.forEach(function (x) { if (x && x.uid && r.rec[x.uid] != null) { x.prem = +r.rec[x.uid]; x.prem_at = new Date().toISOString().slice(0, 10); } }); }
      else if (r.op === 'svlist' && r.rec && Array.isArray(r.rec.sv)) { p.sv = r.rec.sv; }   // Dec 8 2026: whole yearly surrender table
      else if (r.op === 'div' && r.rec && r.rec.year) { if (!p.div || typeof p.div !== 'object') p.div = {}; var yk = String(r.rec.year); if (r.rec.amt === '' || r.rec.amt == null) delete p.div[yk]; else p.div[yk] = [+r.rec.amt, r.rec.kind === 'f' ? 'f' : 'a']; }
      else return out_({ ok: false, error: 'bad op' });
      var now = new Date().toISOString();
      sh.getRange(row + 2, bi + 1).setValue(JSON.stringify(B)); sh.getRange(row + 2, ui + 1).setValue(now);
      return out_({ ok: true, pay: p.pay, sv_now: p.sv_now, sv_at: p.sv_at, div: p.div || {}, sv: p.sv || [], au: !!p.au, au_dm: p.au_dm || '', au_card: p.au_card || '', updated_at: now });
    }
    return out_({ ok: false, error: 'unknown action' });
  } catch (x) { return out_({ ok: false, error: String(x) }); } finally { try { lock.releaseLock(); } catch (x) { } }
}
function read_(sh) {
  var n = sh.getLastRow() - 1; if (n < 1) return [];
  return sh.getRange(2, 1, n, COLS.length).getValues().filter(function (r) { return r[0] !== ''; }).map(function (r) {
    var o = {}; COLS.forEach(function (c, i) { o[c] = r[i] instanceof Date ? Utilities.formatDate(r[i], 'Asia/Bangkok', 'yyyy-MM-dd') : r[i]; });
    try { o.pages = o.pages ? JSON.parse(o.pages) : []; } catch (e) { o.pages = []; }
    try { o.bought = o.bought ? JSON.parse(o.bought) : null; } catch (e) { o.bought = null; }
    try { o.notes = o.notes ? JSON.parse(o.notes) : []; } catch (e) { o.notes = []; }
    return o;
  });
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
