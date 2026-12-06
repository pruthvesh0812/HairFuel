/**
 * HairFuel → Google Sheets bridge (Google Apps Script web app)
 *
 * Stores everything in ONE tab called "HairFuel":
 *   - one row per logged food  (kind = "entry")
 *   - one row for your profile (kind = "profile", JSON in the last column)
 *
 * Setup: see README.md. Change SECRET below before deploying.
 */
const SECRET = 'CHANGE-ME-to-a-long-random-phrase';
const SHEET_NAME = 'HairFuel';
const HEAD = ['kind','date','meal','food_id','food','qty','time','kcal','protein_g','iron_mg','zinc_mg','vitD_IU','b12_ug','biotin_ug','vitC_mg','vitA_ug','vitE_mg','omega3_g','entry_id','profile_json'];
const NCOL = HEAD.length;

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SHEET_NAME);
  if (!s) s = ss.insertSheet(SHEET_NAME);
  if (s.getLastRow() === 0) {
    s.appendRow(HEAD);
    s.setFrozenRows(1);
    s.getRange(1, 1, 1, NCOL).setFontWeight('bold');
    s.getRange(2, 2, s.getMaxRows() - 1, 1).setNumberFormat('@'); // keep dates as plain text
  }
  return s;
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function day_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v);
}

function doGet(e) {
  try {
    const p = e.parameter || {};
    if (p.token !== SECRET) return out_({ ok: false, error: 'bad secret' });
    if (p.action !== 'load') return out_({ ok: false, error: 'unknown action' });
    const keep = Math.min(120, Math.max(1, parseInt(p.days, 10) || 30));
    const cutoff = Utilities.formatDate(new Date(Date.now() - keep * 864e5), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    const s = sheet_();
    const last = s.getLastRow();
    let profile = null;
    const days = {};
    if (last > 1) {
      const rows = s.getRange(2, 1, last - 1, NCOL).getValues();
      rows.forEach(function (r) {
        if (r[0] === 'profile' && r[NCOL - 1]) {
          try { profile = JSON.parse(r[NCOL - 1]); } catch (err) {}
        } else if (r[0] === 'entry') {
          const d = day_(r[1]);
          if (d < cutoff) return;
          (days[d] = days[d] || []).push({ id: String(r[18]), f: String(r[3]), q: Number(r[5]), m: String(r[2]), t: Number(r[6]) });
        }
      });
    }
    return out_({ ok: true, profile: profile, days: days });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.token !== SECRET) return out_({ ok: false, error: 'bad secret' });
    lock.waitLock(20000);
    const s = sheet_();
    const last = s.getLastRow();

    if (b.action === 'saveProfile') {
      const json = JSON.stringify(b.profile || null);
      let row = -1;
      if (last > 1) {
        const kinds = s.getRange(2, 1, last - 1, 1).getValues();
        for (let i = 0; i < kinds.length; i++) { if (kinds[i][0] === 'profile') { row = i + 2; break; } }
      }
      if (row < 0) {
        const r = new Array(NCOL).fill('');
        r[0] = 'profile'; r[NCOL - 1] = json;
        s.appendRow(r);
      } else {
        s.getRange(row, NCOL).setValue(json);
      }
      return out_({ ok: true });
    }

    if (b.action === 'saveDay') {
      const date = String(b.date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return out_({ ok: false, error: 'bad date' });
      if (last > 1) {
        const vals = s.getRange(2, 1, last - 1, 2).getValues();
        for (let i = vals.length - 1; i >= 0; i--) {
          if (vals[i][0] === 'entry' && day_(vals[i][1]) === date) s.deleteRow(i + 2);
        }
      }
      const rows = (b.entries || []).map(function (en) {
        const n = en.n || [];
        return ['entry', date, en.m, en.f, en.fn || '', en.q, en.t || 0,
          n[0], n[1], n[2], n[3], n[4], n[5], n[6], n[7], n[8], n[9], n[10], en.id, ''];
      });
      if (rows.length) {
        const start = s.getLastRow() + 1;
        s.getRange(start, 2, rows.length, 1).setNumberFormat('@');
        s.getRange(start, 1, rows.length, NCOL).setValues(rows);
      }
      return out_({ ok: true, rows: rows.length });
    }

    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
