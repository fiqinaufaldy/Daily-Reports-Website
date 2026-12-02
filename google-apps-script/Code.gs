/**
 * Daily Reports - Google Sheets bridge
 * Paste this entire file into a new Google Apps Script project.
 * Set ACCESS_KEY before deploying. Use the exact same key in the website Settings.
 */
const ACCESS_KEY = 'GANTI_DENGAN_KUNCI_ACAK_MINIMAL_32_KARAKTER';
const SPREADSHEET_PROPERTY = 'DAILY_REPORTS_SPREADSHEET_ID';
const SHEET_GUIDE = 'Petunjuk';

function doGet(e) {
  const p = (e && e.parameter) || {};
  return jsonResponse_(p.callback, function () {
    assertKey_(p.key);
    if (p.action === 'status') {
      const state = CacheService.getScriptCache().get('status:' + String(p.requestId || ''));
      return state ? JSON.parse(state) : { ok: true, status: 'pending' };
    }
    if (p.action !== 'load') throw new Error('Aksi tidak dikenal.');
    const id = PropertiesService.getScriptProperties().getProperty(SPREADSHEET_PROPERTY);
    if (!id) return { ok: true, hasData: false, spreadsheetId: '', sheets: {} };
    const ss = SpreadsheetApp.openById(id);
    const sheets = {};
    ss.getSheets().forEach(function (sheet) {
      if (sheet.getName() !== SHEET_GUIDE) sheets[sheet.getName()] = sheet.getDataRange().getValues().map(function (row) {
        return row.map(function (value) { return value instanceof Date ? value.toISOString() : value; });
      });
    });
    const hasData = Object.keys(sheets).some(function (name) { return (sheets[name] || []).length > 1; });
    return { ok: true, hasData: hasData, spreadsheetId: id, sheets: sheets };
  });
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const requestId = String(p.requestId || '');
  try {
    assertKey_(p.key);
    if (p.action !== 'save') throw new Error('Aksi tidak dikenal.');
    const payload = JSON.parse(p.payload || '{}');
    saveSnapshot_(payload);
    const id = PropertiesService.getScriptProperties().getProperty(SPREADSHEET_PROPERTY);
    putStatus_(requestId, { ok: true, status: 'done', spreadsheetId: id });
    return ContentService.createTextOutput('Data Daily Reports tersimpan.');
  } catch (err) {
    putStatus_(requestId, { ok: true, status: 'error', error: String(err && err.message || err) });
    return ContentService.createTextOutput('Gagal menyimpan: ' + String(err && err.message || err));
  }
}

function saveSnapshot_(payload) {
  if (!payload || !payload.sheetNames || !payload.sheets) throw new Error('Data aplikasi tidak lengkap.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const props = PropertiesService.getScriptProperties();
    let id = props.getProperty(SPREADSHEET_PROPERTY);
    let ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Daily Reports');
    if (!id) {
      id = ss.getId();
      props.setProperty(SPREADSHEET_PROPERTY, id);
    }
    const allowedNames = Object.keys(payload.sheetNames).map(function (key) { return String(payload.sheetNames[key]); });
    allowedNames.forEach(function (name) { ensureSheet_(ss, name); });
    ensureSheet_(ss, SHEET_GUIDE);

    Object.keys(payload.sheetNames).forEach(function (key) {
      const name = String(payload.sheetNames[key]);
      const matrix = payload.sheets[key];
      if (!Array.isArray(matrix) || !matrix.length || !Array.isArray(matrix[0])) throw new Error('Format tab ' + name + ' tidak sesuai.');
      const width = Math.max(1, ...matrix.map(function (row) { return Array.isArray(row) ? row.length : 0; }));
      const values = matrix.map(function (row) {
        const normalized = Array.isArray(row) ? row.slice() : [];
        while (normalized.length < width) normalized.push('');
        return normalized.slice(0, width).map(safeCell_);
      });
      const sheet = ss.getSheetByName(name);
      sheet.clearContents();
      sheet.getRange(1, 1, values.length, width).setValues(values);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#dcefe3');
      sheet.autoResizeColumns(1, Math.min(width, 12));
    });
    const guide = ss.getSheetByName(SHEET_GUIDE);
    guide.clearContents();
    guide.getRange(1, 1, 6, 2).setValues([
      ['Daily Reports · Google Sheets', ''],
      ['Status', 'Terhubung melalui Apps Script'],
      ['Spreadsheet', ss.getUrl()],
      ['Sinkronisasi', 'Perubahan dari aplikasi tersimpan otomatis ke tab data. Untuk mengambil edit manual dari Sheet, klik Ambil dari Sheet di Settings aplikasi.'],
      ['Backup', 'Aplikasi juga menyimpan salinan lokal pada browser. Export JSON mencakup foto dan logo.'],
      ['Terakhir diperbarui', new Date().toISOString()]
    ]);
    guide.setFrozenRows(1);
    guide.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#dcefe3');
    guide.setColumnWidth(1, 190);
    guide.setColumnWidth(2, 720);
    const defaultSheet = ss.getSheetByName('Sheet1');
    if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet);
  } finally {
    lock.releaseLock();
  }
}

function ensureSheet_(ss, name) {
  if (!ss.getSheetByName(name)) ss.insertSheet(name);
}

function safeCell_(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' && /^[=+\-@]/.test(value)) return "'" + value;
  return value;
}

function assertKey_(key) {
  if (!ACCESS_KEY || ACCESS_KEY.indexOf('GANTI_DENGAN_') === 0 || ACCESS_KEY.length < 32) throw new Error('Atur ACCESS_KEY di Code.gs sebelum deploy.');
  if (!key || key !== ACCESS_KEY) throw new Error('Kunci sambungan tidak cocok.');
}

function putStatus_(requestId, state) {
  if (requestId) CacheService.getScriptCache().put('status:' + requestId, JSON.stringify(state), 300);
}

function jsonResponse_(callback, handler) {
  let result;
  try { result = handler(); }
  catch (err) { result = { ok: false, error: String(err && err.message || err) }; }
  const json = JSON.stringify(result).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  if (callback && /^__[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
