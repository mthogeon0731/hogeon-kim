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

```
npx vercel deploy --prod
```

## 배경 그림 다시 그리기 · Re-render the background

색 목록은 `design/bg.py` 맨 위 `BLOBS`에 있습니다.

```
blender --background --python design/bg.py -- 100
```

로고는 각 소유자의 상표입니다. Logos belong to their respective owners.
