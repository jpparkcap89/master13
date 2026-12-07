# 바이브 코딩으로 더 편하게 — 13기 수석교사 연수 자료

구글 시트 → 앱스 스크립트 → GitHub(선택)의 세 단계로, **원하는 것을 말로 설명해 업무 도구를 만드는 방법(바이브 코딩)**을 안내하는 연수 자료입니다.

## 강의 자료
- **슬라이드 (20장, 발표자 노트 포함)**: https://claude.ai/artifact/YJfXH1CnwM5Aygo664RQL9
- **실습 가이드 웹페이지**: https://claude.ai/artifact/BSvErnr9RpgBmL6jeWwsPz · 웹사이트: https://master.cap89.com (원본: `index.html`)

## 구성
| 경로 | 내용 |
|---|---|
| `sheets/수업나눔기록부_샘플.csv` | 실습용 가상 데이터. 구글 시트에서 **파일 → 가져오기**로 불러와 시트 이름을 `기록부`로 바꿉니다. |
| `apps-script/Code.gs` | 메뉴 추가, 미제출자 안내 메일, 결과 보고서 문서 생성 예제 |
| `apps-script/appsscript.json` | 앱스 스크립트 설정 (시간대 Asia/Seoul, V8) |
| `apps-script/.clasp.json.example` | clasp 연결용 설정 예시 |
| `docs/prompts.md` | 단계별 프롬프트 모음 |
| `docs/github-clasp.md` | STEP 3: clasp로 GitHub 연결하기 |
| `index.html` | 실습 가이드 페이지 — https://master.cap89.com 에 게시 |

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
