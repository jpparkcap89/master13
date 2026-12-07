/**
 * 수석교사 도구 — 바이브 코딩 연수 예제
 * 시트 이름: '기록부'
 * 열 구성: A 날짜 | B 교사 | C 교과 | D 유형 | E 보고서(제출/미제출) | F 이메일 | G 안내발송일
 *
 * 사용 전: 반드시 시트 사본에서, 이메일을 본인 주소로 바꾼 테스트 데이터로 먼저 실행하세요.
 */

const SHEET_NAME = '기록부';

/** 시트를 열 때 '수석교사 도구' 메뉴를 추가합니다. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('수석교사 도구')
    .addItem('미제출자 안내 메일 보내기', 'sendReminders')
    .addItem('결과 보고서 문서 만들기', 'createReport')
    .addToUi();
}

/** E열이 '미제출'이고 G열(안내발송일)이 비어 있는 행에 개별 안내 메일을 보냅니다. */
function sendReminders() {
  const ui = SpreadsheetApp.getUi();
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    ui.alert(`'${SHEET_NAME}' 시트를 찾을 수 없습니다. 시트 이름을 확인해 주세요.`);
    return;
  }

  const rows = sheet.getDataRange().getValues();
  const targets = [];
  for (let i = 1; i < rows.length; i++) {
    const [date, teacher, subject, type, status, email, sentAt] = rows[i];
    if (status === '미제출' && email && !sentAt) {
      targets.push({ row: i + 1, date, teacher, subject, type, email });
    }
  }

  if (targets.length === 0) {
    ui.alert('안내 메일을 보낼 대상이 없습니다.');
    return;
  }

  const answer = ui.alert(
    `${targets.length}명에게 안내 메일을 보냅니다. 계속할까요?`,
    ui.ButtonSet.YES_NO
  );
  if (answer !== ui.Button.YES) return;

  const tz = Session.getScriptTimeZone();
  targets.forEach((t) => {
    const when = Utilities.formatDate(new Date(t.date), tz, 'M월 d일');
    const subjectLine = `[수업 나눔] ${when} ${t.type} 보고서 제출 안내`;
    const body =
      `${t.teacher} 선생님, 안녕하세요.\n\n` +
      `${when}에 진행하신 ${t.subject} ${t.type}의 보고서가 아직 제출되지 않아 안내드립니다.\n` +
      `편하실 때 제출해 주시면 감사하겠습니다.\n\n수석교사 드림`;
    GmailApp.sendEmail(t.email, subjectLine, body);
    sheet.getRange(t.row, 7).setValue(new Date());
  });

  ui.alert(`${targets.length}명에게 안내 메일을 보냈습니다.`);
}

/** 기록부를 읽어 유형별 건수와 교과별 목록을 담은 구글 문서 보고서를 만듭니다. */
function createReport() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    SpreadsheetApp.getUi().alert(`'${SHEET_NAME}' 시트를 찾을 수 없습니다.`);
    return;
  }
  const rows = sheet.getDataRange().getValues().slice(1).filter((r) => r[0]);
  const tz = Session.getScriptTimeZone();

  const byType = {};
  const bySubject = {};
  rows.forEach(([date, teacher, subject, type, status]) => {
    byType[type] = (byType[type] || 0) + 1;
    (bySubject[subject] = bySubject[subject] || []).push(
      `${Utilities.formatDate(new Date(date), tz, 'M/d')} ${teacher} · ${type} (${status})`
    );
  });

  const doc = DocumentApp.create('2027학년도 1학기 수업 나눔 결과');
  const body = doc.getBody();
  body.appendParagraph('2027학년도 1학기 수업 나눔 결과').setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph(`총 ${rows.length}건`);

  body.appendParagraph('유형별 건수').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  const table = [['유형', '건수']].concat(Object.keys(byType).map((k) => [k, String(byType[k])]));
  body.appendTable(table);

  body.appendParagraph('교과별 목록').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  Object.keys(bySubject).sort().forEach((subject) => {
    body.appendParagraph(subject).setHeading(DocumentApp.ParagraphHeading.HEADING2);
    bySubject[subject].forEach((line) => body.appendListItem(line));
  });

  doc.saveAndClose();
  const html = HtmlService.createHtmlOutput(
    `<p>보고서를 만들었습니다.</p><p><a href="${doc.getUrl()}" target="_blank">문서 열기</a></p>`
  ).setWidth(320).setHeight(120);
  SpreadsheetApp.getUi().showModalDialog(html, '결과 보고서');
}
