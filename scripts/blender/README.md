# SYNC 회전 시퀀스 다시 만들기

`SYNC.blend`에는 하루 회고와 주간 행복도 원본 화면이 포함됩니다. `setup_sync.py`가 두 기기의 중심에 회전축을 하나씩 두고 같은 타이밍에 회전시킵니다. `setup_sequence.py`의 `ROT_START_DEG`와 `ROT_END_DEG`가 공통 각도입니다. 기본값은 −40°에서 +40°까지입니다.

아래 명령은 저장소 루트에서 실행합니다. `$source`는 원본 위치로 바꿉니다. `--replace-copy`는 같은 폴더에 있는 `SYNC_scrollseq.blend`만 다시 만듭니다.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$source = (Resolve-Path -LiteralPath '.\SYNC.blend').Path
$copy = Join-Path (Split-Path -Parent $source) 'SYNC_scrollseq.blend'
New-Item -ItemType Directory -Force -Path tmp\sync-test | Out-Null
& $blender -b --factory-startup --disable-autoexec $source --python-exit-code 1 --python scripts\blender\setup_sync.py -- --replace-copy
if ($LASTEXITCODE) { throw '복사본 생성 실패' }
& $blender -b --factory-startup --disable-autoexec $copy -o "$PWD\tmp\sync-test\####" -f 1,23,45,68,90
if ($LASTEXITCODE) { throw '테스트 렌더 실패' }
uv run --with pillow python scripts\blender\check_sequence.py tmp\sync-test
if ($LASTEXITCODE) { throw '테스트 이미지 확인 필요' }
& $blender -b --factory-startup --disable-autoexec $copy -a *> tmp\sync-render.log
if ($LASTEXITCODE) { throw '전체 렌더 실패' }
uv run --with pillow python scripts\blender\check_sequence.py public\sequences\sync --count 90
if ($LASTEXITCODE) { throw '전체 프레임 검사 실패' }
node scripts\blender\pack_previews.mjs
if ($LASTEXITCODE) { throw '스크롤 미리보기 생성 실패 (FFmpeg 및 libwebp 확인)' }
npm run lint
npm run build
```

처음부터 장면을 구성하려면 단일 기기 원본인 `PODO.blend`를 입력으로 사용하고 `setup_sync.py`에 `--textures`로 `app-reflection.png`와 `app-happiness.png`가 있는 폴더를 지정합니다. 기존 `SYNC.blend`가 있으면 생성을 중단합니다.

## 보관용 PODO 단일 기기 렌더

사이트의 PODO 패널은 앱 스크린샷 세 장을 그대로 사용합니다. 아래 명령은 단일 기기 장면을 별도로 시험할 때 사용합니다.

`setup_sequence.py`의 `ROT_START_DEG`, `ROT_END_DEG`가 좌우 회전 각도입니다. 기본값은 −40°와 +40°입니다. `FRAME_COUNT`는 90, `RES`는 1200입니다. 프레임 수를 바꿀 때는 웹의 [시퀀스 설정](../../public/sequences/README.md)과 아래 검사 명령의 개수도 일치시킵니다.

원본은 세로가 로컬 +Y, 화면이 +Z를 보는 `Phone` 계층과 조명, 카메라가 있는 단독 장면입니다. 원본과 출력용 복사본은 Git에서 제외됩니다. 원본 파일 경로를 지정하고 저장소 루트에서 PowerShell로 실행합니다. `--replace-copy`는 같은 폴더의 `_scrollseq.blend` 복사본을 다시 만듭니다. 원본은 저장하지 않습니다.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
$source = (Resolve-Path -LiteralPath '.\PODO.blend').Path  # 실제 원본 경로로 수정
$copy = Join-Path (Split-Path -Parent $source) ([IO.Path]::GetFileNameWithoutExtension($source) + '_scrollseq.blend')
New-Item -ItemType Directory -Force -Path tmp\blender-test | Out-Null
& $blender -b --factory-startup --disable-autoexec $source --python-exit-code 1 --python scripts\blender\setup_sequence.py -- --fit 0.78 --replace-copy
if ($LASTEXITCODE) { throw '복사본 생성 실패' }
& $blender -b --factory-startup --disable-autoexec $copy -o "$PWD\tmp\blender-test\####" -f 1,23,45,68,90
if ($LASTEXITCODE) { throw '테스트 렌더 실패' }
uv run --with pillow python scripts\blender\check_sequence.py tmp\blender-test
if ($LASTEXITCODE) { throw '테스트 이미지의 여백과 중심 확인 필요' }
& $blender -b --factory-startup --disable-autoexec $copy -a *> tmp\render.log
if ($LASTEXITCODE) { throw '전체 렌더 실패' }
uv run --with pillow python scripts\blender\check_sequence.py public\sequences\podo --count 90
if ($LASTEXITCODE) { throw '전체 프레임 검사 실패' }
npm run lint
npm run build
```

`--fit 0.78`은 기존 카메라를 보존하면서 화면 중앙에 새 카메라를 맞춥니다. 이 옵션을 생략하면 원래 카메라를 사용합니다. 6 MB를 넘을 때는 설정 명령 끝에 `--res 1000`을 추가하고 다시 렌더합니다. 위 예시는 WebP 출력을 지원하는 Blender 5.3 기준입니다. PNG로 출력된 환경에서는 배포 전 투명 WebP 품질 80으로 변환합니다.
