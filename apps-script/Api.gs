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
 *   GET  ?action=site                           → 13기 사이트: 앱 이름, 공지, 링크, 멤버(공개 항목만)
 *   POST {action:'ggLogin', password}            → 멤버 전체(연락처 포함), 역할(user/admin)
 *   POST {action:'ggUpdate', password, id, data} → 멤버 한 명의 정보 수정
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
    if (action === 'site') return json_(Object.assign({ ok: true }, ggSite_()));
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
    if (body.action === 'ggLogin') return json_(Object.assign({ ok: true }, ggLogin_(body)));
    if (body.action === 'ggUpdate') { lock.waitLock(10000); return json_({ ok: true, member: ggUpdate_(body) }); }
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


/* ───────────────────────── 경기 초등 수석 13기 사이트 (master.cap89.com) ─────────────────────────
 * 탭: Members(name, school, skill1, skill2, mail, site, phonePrivate, phoneWork, photo)
 *     Links(linkName, url) · Settings(adminPassword, userPassword, appName, contacts) · notices(notice)
 * 공개 응답에는 이름·학교·전문 분야·사이트·사진만 보냅니다. 메일·전화는 비밀번호 로그인 뒤에만 보냅니다.
 */
const GG_PUBLIC = ['name', 'school', 'skill1', 'skill2', 'site', 'photo'];
const GG_EDITABLE = ['school', 'skill1', 'skill2', 'mail', 'site', 'phonePrivate', 'phoneWork', 'photo'];

function ggTable_(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh || sh.getLastRow() < 1) return { sh: sh, head: [], rows: [] };
  const values = sh.getDataRange().getDisplayValues();
  const head = values[0].map(h => String(h).trim());
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    if (!values[i].some(v => String(v).trim())) continue;
    const o = { id: i + 1 };
    head.forEach((h, k) => { if (h) o[h] = String(values[i][k] || '').trim(); });
    rows.push(o);
  }
  return { sh: sh, head: head, rows: rows };
}

function ggSettings_() {
  return ggTable_('Settings').rows[0] || {};
}

function ggPick_(m, keys) {
  const o = { id: m.id };
  keys.forEach(k => { o[k] = m[k] || ''; });
  return o;
}

function ggSite_() {
  const st = ggSettings_();
  return {
    appName: st.appName || '경기 초등 수석 13기',
    contacts: st.contacts || '',
    notices: ggTable_('notices').rows.map(r => r.notice).filter(Boolean),
    links: ggTable_('Links').rows.filter(r => r.linkName && /^https?:\/\//.test(r.url)).map(r => ({ name: r.linkName, url: r.url })),
    members: ggTable_('Members').rows.filter(m => m.name).map(m => ggPick_(m, GG_PUBLIC))
  };
}

/** 비밀번호 확인. 틀린 시도가 10분에 20번을 넘으면 잠시 막습니다(무작위 대입 방지). */
function ggRole_(password) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('gg_fails') || 0);
  if (fails >= 20) throw new Error('로그인 시도가 너무 많습니다. 10분 뒤에 다시 시도해 주세요.');
  const st = ggSettings_();
  const pw = String(password || '').trim();
  if (pw && pw === String(st.adminPassword || '').trim()) return 'admin';
  if (pw && pw === String(st.userPassword || '').trim()) return 'user';
  cache.put('gg_fails', String(fails + 1), 600);
  throw new Error('비밀번호가 맞지 않습니다.');
}

function ggLogin_(b) {
  const role = ggRole_(b.password);
  return { role: role, members: ggTable_('Members').rows.filter(m => m.name).map(m => ggPick_(m, ['name'].concat(GG_EDITABLE))) };
}

function ggUpdate_(b) {
  ggRole_(b.password);
  const t = ggTable_('Members');
  const id = Number(b.id);
  if (!(id >= 2 && id <= t.sh.getLastRow())) throw new Error('해당 멤버를 찾을 수 없습니다.');
  const data = b.data || {};
  GG_EDITABLE.forEach(k => {
    if (!(k in data)) return;
    const col = t.head.indexOf(k);
    if (col < 0) return;
    let v = clean_(data[k], k === 'photo' || k === 'site' ? 500 : 120);
    if ((k === 'photo' || k === 'site') && v && !/^(https?:\/\/|www\.)/i.test(v)) throw new Error('주소는 http:// 또는 https:// 로 시작해야 합니다.');
    t.sh.getRange(id, col + 1).setNumberFormat('@').setValue(v);
  });
  const row = t.sh.getRange(id, 1, 1, t.head.length).getDisplayValues()[0];
  const m = { id: id };
  t.head.forEach((h, k) => { m[h] = row[k]; });
  return ggPick_(m, ['name'].concat(GG_EDITABLE));
}
