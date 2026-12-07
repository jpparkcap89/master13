/**
 * 시트를 DB로 쓰는 웹 앱 API — master.cap89.com/app/ 이 이 API를 호출합니다.
 * Code.gs와 같은 Apps Script 프로젝트에 함께 넣어 사용합니다.
 *
 * 처음 한 번:
 *   1) 편집기에서 setup 함수를 선택해 실행 → '기록부' 시트와 머리글, 편집 코드가 만들어집니다.
 *      (실행 로그에 편집 코드가 표시됩니다. 프로젝트 설정 → 스크립트 속성 → EDIT_CODE 에서도 볼 수 있습니다.)
 *   2) 배포 → 배포 관리 → 기존 배포 수정(연필) → 버전: 새 버전 → 배포
 *      실행 계정: 나 / 액세스 권한: 모든 사용자   (배포 주소는 그대로 유지됩니다)
 *
 * API
 *   GET  ?action=list                           → { ok, rows:[{id,date,teacher,subject,type,status,sentAt}] }
 *   POST {action:'add', code, date, teacher, subject, type, email?}
 *   POST {action:'setStatus', code, id, status:'제출'|'미제출'}
 *   POST 본문은 Content-Type: text/plain 의 JSON 문자열로 보냅니다(브라우저 CORS 사전 요청을 피하기 위해).
 *
 * 개인정보: 이메일(F열)은 저장만 하고 API 응답에는 절대 포함하지 않습니다.
 */

const DB_SHEET = '기록부';
const HEADERS = ['날짜', '교사', '교과', '유형', '보고서', '이메일', '안내발송일'];
const TYPES = ['수업 공개', '컨설팅', '협의회', '기타'];
const STATUSES = ['제출', '미제출'];

/** '기록부' 시트, 머리글, 편집 코드를 준비합니다. 여러 번 실행해도 안전합니다. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(DB_SHEET);
  if (!sh) {
    const first = ss.getSheets()[0];
    if (ss.getSheets().length === 1 && first.getLastRow() === 0) {
      first.setName(DB_SHEET); // 비어 있는 '시트1'은 이름만 바꿔 씁니다
      sh = first;
    } else {
      sh = ss.insertSheet(DB_SHEET);
    }
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('yyyy-mm-dd');
  }
  const props = PropertiesService.getScriptProperties();
  let code = props.getProperty('EDIT_CODE');
  if (!code) {
    code = String(Math.floor(100000 + Math.random() * 900000));
    props.setProperty('EDIT_CODE', code);
  }
  Logger.log('준비 완료. 편집 코드: ' + code);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    if (action === 'list') return json_({ ok: true, rows: listRows_() });
    if (action === 'ping') return json_({ ok: true, time: new Date().toISOString() });
    return json_({ ok: false, error: '알 수 없는 요청입니다.' });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    checkCode_(body.code);
    lock.waitLock(10000); // 동시에 여러 명이 저장해도 행이 섞이지 않게 합니다
    if (body.action === 'add') return json_({ ok: true, row: addRow_(body) });
    if (body.action === 'setStatus') return json_({ ok: true, row: setStatus_(body) });
    if (body.action === 'check') return json_({ ok: true });
    return json_({ ok: false, error: '알 수 없는 요청입니다.' });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function sheet_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DB_SHEET);
  if (!sh) throw new Error("'기록부' 시트가 없습니다. 편집기에서 setup을 먼저 실행해 주세요.");
  return sh;
}

function checkCode_(code) {
  const expected = PropertiesService.getScriptProperties().getProperty('EDIT_CODE');
  if (!expected) throw new Error('편집 코드가 설정되지 않았습니다. setup을 먼저 실행해 주세요.');
  if (String(code || '').trim() !== expected) throw new Error('편집 코드가 맞지 않습니다.');
}

function fmtDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v ? String(v) : '';
}

/** 이메일(F열)을 뺀 공개용 행 객체 */
function toPublic_(r, rowNumber) {
  return {
    id: rowNumber,
    date: fmtDate_(r[0]),
    teacher: String(r[1] || ''),
    subject: String(r[2] || ''),
    type: String(r[3] || ''),
    status: String(r[4] || ''),
    sentAt: fmtDate_(r[6])
  };
}

function listRows_() {
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const rows = [];
  values.forEach((r, i) => { if (r[0] || r[1]) rows.push(toPublic_(r, i + 2)); });
  return rows;
}

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/^[=+\-@]+/, '').trim().slice(0, max); // 수식 주입 방지
}

function addRow_(b) {
  const date = clean_(b.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('날짜는 YYYY-MM-DD 형식이어야 합니다.');
  const teacher = clean_(b.teacher, 30);
  const subject = clean_(b.subject, 30);
  const type = TYPES.indexOf(b.type) >= 0 ? b.type : '기타';
  const email = clean_(b.email, 120);
  if (!teacher || !subject) throw new Error('교사와 교과를 입력해 주세요.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('이메일 형식을 확인해 주세요.');
  const sh = sheet_();
  const parts = date.split('-').map(Number);
  const row = [new Date(parts[0], parts[1] - 1, parts[2]), teacher, subject, type, '미제출', email, ''];
  sh.appendRow(row);
  return toPublic_(row, sh.getLastRow());
}

function setStatus_(b) {
  const id = Number(b.id);
  const sh = sheet_();
  if (!(id >= 2 && id <= sh.getLastRow())) throw new Error('해당 기록을 찾을 수 없습니다.');
  if (STATUSES.indexOf(b.status) < 0) throw new Error('상태는 제출 또는 미제출이어야 합니다.');
  sh.getRange(id, 5).setValue(b.status);
  return toPublic_(sh.getRange(id, 1, 1, HEADERS.length).getValues()[0], id);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
