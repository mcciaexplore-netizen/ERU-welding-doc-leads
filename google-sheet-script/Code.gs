/**
 * MCCIA Welding Brochure – lead capture backend (Google Apps Script)
 *
 * Receives the form submission from the landing page and appends one row to a Google Sheet.
 * Setup: see SETUP-GUIDE.md. In short: paste this into Extensions > Apps Script of the Sheet,
 * run setup() once, then Deploy > New deployment > Web app (Execute as: Me, Access: Anyone).
 */

// ----------------------------- settings ----------------------------------
var SHEET_NAME   = 'Leads';
var TIMEZONE     = 'Asia/Kolkata';
var NOTIFY_EMAIL = '';   // optional: e.g. 'pratikj@mcciapune.com' to get an email for every new lead. Leave '' to turn off.

var HEADERS = [
  'Timestamp (IST)', 'Company Name', 'Mobile', 'Email', 'Language', 'Source',
  'Submission ID',
  'Follow-up Status', 'Assigned To', 'Notes'          // columns for your team; the form never writes to these
];
var COL_ID = 7;      // 1-based column of "Submission ID" (used to ignore duplicates)

// ----------------------------- one-time setup ----------------------------
/** Run this once from the editor (select "setup" > Run). Creates the sheet, header row and formatting. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight('bold').setBackground('#9A5A18').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    sh.setColumnWidths(1, 1, 150);
    sh.setColumnWidths(2, 1, 240);
    sh.setColumnWidths(3, 1, 120);
    sh.setColumnWidths(4, 1, 240);
    sh.setColumnWidths(8, 1, 140);
    sh.setColumnWidths(10, 1, 300);
  }
  // keep mobile numbers as text so nothing is reformatted or loses a leading digit
  sh.getRange(2, 3, sh.getMaxRows() - 1, 1).setNumberFormat('@');
  // dropdown for follow-up status
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['New', 'Called', 'Interested', 'Registered', 'Not interested'], true)
    .setAllowInvalid(true).build();
  sh.getRange(2, 8, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  SpreadsheetApp.flush();
}

// ----------------------------- web endpoints -----------------------------
/** Health check: open the /exec URL in a browser; you should see {"ok":true,...}. */
function doGet() {
  return json_({ ok: true, service: 'MCCIA welding brochure lead capture' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);                       // several visitors can submit at the same moment
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    var company = clean_(data.company, 120);
    var mobile  = String(data.mobile || '').replace(/\D/g, '');
    var email   = clean_(data.email, 150).toLowerCase();
    var id      = clean_(data.id, 64);

    // Server-side validation (never trust the browser). "permanent" tells the page not to retry.
    if (company.length < 2)                     return json_({ ok: false, permanent: true, error: 'company' });
    if (!/^[6-9]\d{9}$/.test(mobile))           return json_({ ok: false, permanent: true, error: 'mobile' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, permanent: true, error: 'email' });

    var sh = getSheet_();

    // Ignore a re-send of the same submission (the page retries when the network is poor)
    if (id && sh.getLastRow() > 1) {
      var hit = sh.getRange(2, COL_ID, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
      if (hit) return json_({ ok: true, duplicate: true });
    }

    var row = [
      Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
      company, mobile, email,
      data.lang === 'mr' ? 'Marathi' : 'English',
      clean_(data.source, 40),
      id, 'New', '', ''
    ];
    var r = sh.getLastRow() + 1;
    // Plain-text format: keeps the mobile number intact and stops text starting with = + - @
    // from ever being run as a spreadsheet formula.
    var target = sh.getRange(r, 1, 1, row.length);
    target.setNumberFormat('@');
    target.setValues([row]);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, 'New brochure download: ' + company,
        'Company: ' + company + '\nMobile: ' + mobile + '\nEmail: ' + email +
        '\nLanguage: ' + row[4] + '\nSource: ' + row[5] + '\nTime: ' + row[0]);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });   // not permanent: the page will retry
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// ----------------------------- helpers -----------------------------------
function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { setup(); sh = ss.getSheetByName(SHEET_NAME); }
  return sh;
}
function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
