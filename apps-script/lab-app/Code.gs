/**
 * 성취기준 기록 앱 — 백엔드(주방)
 *
 * 식당으로 비유하면
 *   index.html(프론트엔드) = 홀과 메뉴판 : 손님(교사)이 보고 주문하는 화면
 *   Code.gs  (백엔드)      = 주방       : 주문을 받아 재료를 꺼내고 요리하는 곳
 *   구글 시트 (DB)          = 창고·냉장고 : 학생명부, 성취기준, 기록이 보관되는 곳
 *
 * 쓰는 탭: 학생명부(반, 번호, 이름) · 전체 데이터(성취기준) · 기록(기록일시 … 기록 내용)
 * 배포: 배포 → 새 배포 → 유형: 웹 앱 → 실행: 나 → 액세스: 나만(또는 우리 학교) → 배포
 */

// 1) 손님이 가게에 들어오면(웹 앱 주소를 열면) 홀(화면)을 보여 줍니다.
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('성취기준 기록 앱')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// 2) 처음 화면에 필요한 재료: 학생명부와 최근 기록
function getStart() {
  const rows = sheet('학생명부').getDataRange().getDisplayValues().slice(1); // 1행은 머리글
  const roster = rows.filter(r => r[2]).map(r => ({ ban: r[0], no: r[1], name: r[2] }));
  return { roster: roster, records: getRecords() };
}

// 3) 학년군을 고르면 그 학년군의 성취기준을 꺼내 줍니다.
function getStandards(grade) {
  const v = sheet('전체 데이터').getDataRange().getDisplayValues();
  const h = v.findIndex(r => r.indexOf('성취기준 코드') >= 0);   // 머리글이 있는 행 찾기
  const head = v[h];
  const col = name => head.indexOf(name);
  return v.slice(h + 1)
    .filter(r => r[col('성취기준 코드')] && r[col('학년군')] === grade)
    .map(r => ({
      subject: r[col('교과')], code: r[col('성취기준 코드')], text: r[col('성취기준 진술문')],
      A: r[col('A 성취수준')], B: r[col('B 성취수준')], C: r[col('C 성취수준')]
    }));
}

// 4) 주문(기록)을 받아 창고(기록 탭)에 한 줄 넣습니다.
function addRecord(r) {
  if (!r.text) throw new Error('기록 내용을 입력해 주세요.');
  const at = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  const row = [at, r.recorder, r.ban, r.no, r.name, r.subject, r.grade, r.code, r.level, r.text]
    .map(x => String(x || '').replace(/^[=+\-@]+/, ''));   // 수식으로 바뀌지 않게
  const sh = sheet('기록');
  sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  return getRecords();
}

// 5) 최근 기록 50건 (새것이 위로)
function getRecords() {
  const sh = sheet('기록');
  const last = sh.getLastRow();
  if (last < 2) return [];
  const start = Math.max(2, last - 49);
  return sh.getRange(start, 1, last - start + 1, 10).getDisplayValues().reverse();
}

function sheet(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error("'" + name + "' 탭이 없습니다. 탭 이름을 확인해 주세요.");
  return sh;
}
