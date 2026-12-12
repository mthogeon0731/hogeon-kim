"""Check five test renders or every frame with --count N. Run with Pillow."""
import argparse
from pathlib import Path

from PIL import Image


def measure(path):
    with Image.open(path) as image:
        alpha = image.convert("RGBA").getchannel("A")
    w, h = alpha.size
    clear = all(alpha.getpixel((x, y)) == 0 for x in (0, w - 1) for y in (0, h - 1))
    bounds = alpha.getbbox()
    if bounds is None:
        raise ValueError("empty alpha channel")
    left, top, right, bottom = bounds
    margin = min(left / w, top / h, (w - right) / w, (h - bottom) / h)
    return clear, margin, (bottom - top) / h, (left + right) / (2 * w), (top + bottom) / (2 * h)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--count", type=int)
    args = parser.parse_args()
    if args.count is not None and args.count < 1:
        parser.error("--count must be positive")
    frames = range(1, args.count + 1) if args.count else (1, 23, 45, 68, 90)
    results, missing, failed = [], [], []
    for number in frames:
        path = args.directory / f"{number:04d}.webp"
        if not path.is_file():
            path = path.with_suffix(".png")
        if not path.is_file():
            missing.append(path.stem)
            continue
        try:
            clear, margin, height, x, y = measure(path)
        except (OSError, ValueError) as exc:
            print(path.name, exc)
            failed.append(path.name)
            continue
        results.append((clear, margin, height, x, y, path.stat().st_size))
        if not clear or margin < .05 or not .55 <= height <= .85:
            failed.append(path.name)
        if not args.count:
            print(f"{path.name} corners_clear={clear} margin={margin:.2%} "
                  f"height={height:.2%} center=({x:.2%}, {y:.2%})")

    print(f"Measured {len(results)}/{len(frames)}. Missing: {missing}. Failed: {failed}.")
    if not results:
        return 1
    corners, margins, heights, xs, ys, sizes = zip(*results)
    dx, dy = max(xs) - min(xs), max(ys) - min(ys)
    print(f"All corners clear={all(corners)} margin={min(margins):.2%}..{max(margins):.2%} "
          f"height={min(heights):.2%}..{max(heights):.2%} center drift=({dx:.2%}, {dy:.2%})")
    print(f"Bytes min={min(sizes)} max={max(sizes)} mean={sum(sizes)/len(sizes):.1f} total={sum(sizes)}")
    return 1 if missing or failed or max(dx, dy) > .03 + 1e-12 else 0


if __name__ == "__main__":
    raise SystemExit(main())
