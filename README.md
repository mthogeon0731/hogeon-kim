# 김호건 · Hogeon Kim

재밌어 보이는 건 일단 만들어 보는 김호건의 개인 사이트입니다.
Personal site of Hogeon Kim, who builds whatever looks fun and is out looking for happiness.

- 한국어: https://hogeon-kim.vercel.app
- English: https://hogeon-kim.vercel.app/en/

## 구성 · Structure

```
index.html        한국어 페이지 (기본)
en/index.html     영어 페이지
assets/           공통 스타일과 스크롤 동작, 사진, 렌더, 앱 화면, 로고
design/bg.py      첫 화면 배경을 그린 Blender 스크립트
```

두 언어 페이지가 CSS와 JavaScript를 공유하는 정적 사이트입니다. 폰트는 Geist와 Wanted Sans를 씁니다.
`npm run lint`로 검사하고 `npm run build`로 정적 배포 폴더 `dist/`를 만듭니다. 로컬에서는 `python -m http.server 4176 --bind 127.0.0.1 --directory dist`로 볼 수 있습니다.

Both languages share CSS, JavaScript, Geist and Wanted Sans. Run `npm run lint` to validate and `npm run build` to produce the static site in `dist/`. See [scroll sequences](public/sequences/README.md).

## CV 업데이트 · Update the CV

한영 페이지의 CV 버튼은 모두 `/assets/Hogeon-Kim-CV.pdf`를 사용합니다.
Vercel이 이 주소를 Google Drive의 공개 PDF 다운로드로 연결합니다.
PDF는 Git과 배포 파일에서 제외됩니다.

1. Google Drive에서 `포트폴리오/Hogeon_Kim_Comprehensive_Resume.pdf`를 선택합니다.
2. **더보기 → 파일 정보 → 버전 관리 → 새 버전 업로드**에서 공개할 PDF를 선택합니다.
3. [CV 다운로드](https://hogeon-kim.vercel.app/assets/Hogeon-Kim-CV.pdf)로 확인합니다. 재배포는 필요 없습니다.

PDF 하나만 ‘링크가 있는 모든 사용자 · 뷰어’로 유지하세요. Word 원본만 수정하면 다운로드는 바뀌지 않습니다.
기존 PDF를 삭제하고 새 파일을 만들면 파일 ID가 바뀌므로 `vercel.json`의 다운로드 주소를 수정하고 재배포해야 합니다.

Both CV buttons use a temporary Vercel redirect to one public Google Drive PDF.
Use **File information → Manage versions → Upload new version** on the same PDF.
New versions are public without redeploying. Keep the Word source and folder private.
If the Drive file ID changes, update the redirect in `vercel.json` and redeploy.
Test downloads on Vercel because a plain static file server does not apply redirects.

## 배포 · Deploy

```
npx vercel deploy --prod
```

## 배경 그림 다시 그리기 · Re-render the background

색 목록은 `design/bg.py` 맨 위 `BLOBS`에 있습니다.

```
blender --background --python design/bg.py -- 100
```

로고는 각 소유자의 상표입니다. Logos belong to their respective owners.
