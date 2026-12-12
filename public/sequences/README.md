# 스크롤 이미지 시퀀스

앱별 폴더에 배경이 투명한 정사각형 WebP를 넣습니다. 권장 크기는 1200 × 1200px, 용량이 크면 1000 × 1000px입니다. 번호는 1부터 시작하며 중간에 빠진 번호가 없어야 합니다.

SYNC는 `public/sequences/sync/0001.webp`부터 `0090.webp`까지 사용합니다. 한 프레임에 하루 회고와 주간 행복도 화면이 각각 한 대씩 들어갑니다. `npm run build`가 이를 `dist/sequences/sync/`로 복사하므로 웹 주소에서는 `public`을 뺍니다. 첫 파일이 없으면 원래 앱 사진이 유지됩니다. PODO는 스크롤 시퀀스 없이 기존 앱 화면 세 장을 사용합니다.

프레임 수를 바꾸려면 `scripts/blender/setup_sequence.py`의 `FRAME_COUNT`와 `assets/sequence.js`의 `frameCount`를 동일하게 바꾸고 다시 렌더한 뒤 빌드합니다. 파일 번호 자릿수는 `pad`, 확장자는 `ext`입니다.

다른 앱은 두 HTML의 해당 패널에 `data-sequence="clockout"`처럼 폴더 이름을 붙이고, `ScrollSequence` 호출의 패널, `framesPath`, 프레임 정보와 대체 텍스트를 해당 앱에 맞춥니다. 기존 사진은 HTML 안에 그대로 둡니다.
