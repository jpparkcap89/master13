# 바이브 코딩으로 더 편하게 — 13기 수석교사 연수 자료

구글 시트 → 앱스 스크립트 → GitHub(선택)의 세 단계로, **원하는 것을 말로 설명해 업무 도구를 만드는 방법(바이브 코딩)**을 안내하는 연수 자료입니다.

## 강의 자료
- **슬라이드 (20장, 발표자 노트 포함)**: https://claude.ai/artifact/YJfXH1CnwM5Aygo664RQL9
- **기록부 앱 (구글 시트 DB)**: https://master.cap89.com/#records
- **실습 가이드 웹페이지**: https://claude.ai/artifact/BSvErnr9RpgBmL6jeWwsPz · 웹사이트: https://master.cap89.com (원본: `index.html`)

## 구성
| 경로 | 내용 |
|---|---|
| `sheets/수업나눔기록부_샘플.csv` | 실습용 가상 데이터. 구글 시트에서 **파일 → 가져오기**로 불러와 시트 이름을 `기록부`로 바꿉니다. |
| `apps-script/Code.gs` | 메뉴 추가, 미제출자 안내 메일, 결과 보고서 문서 생성 예제 |
| `apps-script/Api.gs` | 시트를 DB로 쓰는 웹 앱 API (`doGet` 목록, `doPost` 등록·상태 변경, 편집 코드 확인) |
| `app/index.html` | 예전 주소 호환용 — 첫 화면의 기록부 메뉴(`/#records`)로 이동 |
| `apps-script/appsscript.json` | 앱스 스크립트 설정 (시간대 Asia/Seoul, V8) |
| `apps-script/.clasp.json.example` | clasp 연결용 설정 예시 |
| `docs/prompts.md` | 단계별 프롬프트 모음 |
| `docs/github-clasp.md` | STEP 3: clasp로 GitHub 연결하기 |
| `index.html` | 사이트 전체 — 상단 탭 메뉴(홈·단계·기록부·프롬프트·체크리스트·코드), https://master.cap89.com |

## 구글 시트를 DB로 쓰기 (기록부 앱)
- DB 시트: `13기 연수` 스프레드시트의 `기록부` 탭 (A 날짜 · B 교사 · C 교과 · D 유형 · E 보고서 · F 이메일 · G 안내발송일)
- 웹 앱 주소는 `app/index.html`의 `API` 상수에 들어 있습니다.

**처음 한 번 설정**
1. 시트에서 **확장 프로그램 → Apps Script**를 열고 `Code.gs`, `Api.gs` 내용을 붙여 넣어 저장합니다.
2. 함수 목록에서 `setup`을 골라 실행합니다. `기록부` 탭과 머리글이 만들어지고 **편집 코드**가 실행 로그에 표시됩니다(프로젝트 설정 → 스크립트 속성 `EDIT_CODE`).
3. **배포 → 배포 관리 → 기존 배포 수정(연필) → 버전: 새 버전 → 배포**. 실행 계정은 *나*, 액세스 권한은 *모든 사용자*로 둡니다. 이렇게 하면 배포 주소가 바뀌지 않습니다.

**보안 메모**
- 목록 API는 누구나 읽을 수 있으므로 이메일(F열)은 응답에서 빠집니다. 실습에는 가상 이름을 씁니다.
- 등록·상태 변경에는 편집 코드가 필요합니다. 연수가 끝나면 `EDIT_CODE`를 바꾸거나 배포를 보관 처리하세요.

## 강의 흐름 (약 2시간)
1. **바이브 코딩 소개** (10분)
2. **STEP 1 · 구글 시트로 자료 관리** (30분) — 시트 설계 원칙, AI에게 수식 묻기, 실습 1
3. **STEP 2 · 앱스 스크립트로 자동화** (50분) — 다섯 걸음 순환, 메일·보고서 예제, 안전 수칙
4. **STEP 3 · GitHub 통합 관리 (선택)** (20분) — 버전 기록, clasp, AI 코딩 도구
5. **정리 및 질의응답** (10분)

## 안전 수칙
- 실명·연락처·성적 등 실제 데이터를 AI 대화창에 넣지 않습니다.
- 스크립트는 **시트 사본**에서, 이메일을 **본인 주소로 바꾼** 테스트 데이터로 먼저 실행합니다.
- 학교·교육청의 Google Workspace 관리자 정책과 생성형 AI 활용 지침을 확인합니다.

## 크레딧
실습 가이드의 UI 요소는 [Lucian UX/UI Prompt](https://lucianlabs.dev/uxui-prompt/) #039 · #008 · #014 · #044 (MIT License, © 2026 Seokwoooo)를 사용했습니다.
