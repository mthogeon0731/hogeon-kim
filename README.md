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

두 언어 페이지가 CSS와 JavaScript를 공유하는 정적 사이트입니다. 별도 빌드 과정은 없습니다. 폰트는 Geist와 Wanted Sans를 씁니다.
Both language pages share CSS and JavaScript and run without a build step. Fonts are Geist and Wanted Sans.

## 배포 · Deploy

두 언어의 CV 카드가 같은 영문 PDF를 사용합니다. 공개 Git 기록에는 PDF를 저장하지 않습니다.
처음 배포하거나 CV를 갱신할 때 Google Drive의 `포트폴리오/Hogeon_Kim_Comprehensive_Resume.pdf`를
`assets/Hogeon-Kim-CV.pdf`로 저장한 뒤 이 폴더에서 배포하세요. 원본과 자동으로 동기화되지 않습니다.
페이지 수가 바뀌면 두 HTML 파일의 `cv-format`도 수정하세요.

The CV is a public download on the deployed site. For a new checkout or an update, place the current
English PDF at `assets/Hogeon-Kim-CV.pdf` before deploying. The file stays out of Git history.

```
npx vercel deploy --prod
```

## 배경 그림 다시 그리기 · Re-render the background

색 목록은 `design/bg.py` 맨 위 `BLOBS`에 있습니다.

```
blender --background --python design/bg.py -- 100
```

로고는 각 소유자의 상표입니다. Logos belong to their respective owners.
