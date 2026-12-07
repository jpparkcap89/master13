# STEP 3 (선택) · clasp로 앱스 스크립트를 GitHub와 연결하기

clasp는 구글이 만든 공식 명령줄 도구로, 앱스 스크립트 코드를 내 컴퓨터 폴더로 내려받고(clone/pull) 다시 올릴(push) 수 있게 해 줍니다.
내 폴더를 git 저장소로 관리하면 GitHub에 기록·공유·되돌리기가 가능해집니다.

## 0. 준비물
- Node.js (LTS 버전) — https://nodejs.org
- GitHub 계정과 저장소 하나
- https://script.google.com/home/usersettings 에서 **Google Apps Script API 사용** 켜기

## 1. 설치와 로그인 (처음 한 번)
```bash
npm install -g @google/clasp
clasp login
```

## 2. 내 스크립트 내려받기
1. 시트에서 **확장 프로그램 → Apps Script** → 왼쪽 **⚙ 프로젝트 설정**에서 **스크립트 ID** 복사
2. 저장소 폴더 안에서:
```bash
clasp clone <스크립트 ID>
```
이 저장소의 `apps-script/` 폴더처럼 `Code.gs`, `appsscript.json`, `.clasp.json`이 생깁니다.

## 3. 고치고 올리고 기록하기
```bash
clasp push                     # 시트의 앱스 스크립트로 올리기
git add .
git commit -m "미제출 메일 문구 수정"
git push
```
편집기에서 직접 고쳤다면 `clasp pull`로 먼저 내려받은 뒤 커밋하세요.

## 이 저장소의 코드를 내 시트에 바로 올리려면
1. 내 시트에서 Apps Script를 한 번 열어 프로젝트를 만들고 스크립트 ID를 복사합니다.
2. `apps-script/.clasp.json.example`을 `apps-script/.clasp.json`으로 복사하고 `scriptId`를 채웁니다.
3. `apps-script/` 폴더에서 `clasp push`를 실행합니다.

> `.clasp.json`에는 내 스크립트 ID가 들어가므로 공개 저장소라면 커밋하지 않는 편이 좋습니다(이 저장소의 `.gitignore`에 포함되어 있습니다).

## 명령줄이 부담스럽다면
GitHub 웹사이트에서 **Add file → Upload files**로 `Code.gs`를 올리는 것만으로도 버전 기록은 시작됩니다.
