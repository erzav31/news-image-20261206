[![make.fun](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1.svg)](https://make.fun/c/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![rank](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/erzav31/news-image-20261206/rank.svg)](https://make.fun/c/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![reward](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/erzav31/news-image-20261206/reward.svg)](https://make.fun/c/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)

# The Sunday Globe — Sunday 6 December 2026 in One Image

One newspaper-style page summing up the world news of **Sunday 6 December 2026 (UTC)**:
**46 dated, sourced stories, 8 regions** — one lead story (Israel says it killed Hamas
military chief Nafez Sabih in Gaza) plus 45 numbered stories, a dotted world map with the
day's datelines, a UTC timeline, a region strip with counts computed from the stories,
and six big numbers (46 stories, 8 regions, 2bn stars mapped by Gaia, 600K Russian troops
killed, 1.5M accounts hit by Australia's under-16 social-media ban, Bitcoin below $42K).

Every story names its source and the date **6 Dec 2026**, and the page carries a
DATE CHECK box: every story on it was reported on Sunday 6 December 2026.

## How it works

`main.ts` is a pure-Node program (zero dependencies, zero network). It draws the whole
1024×1024 page pixel by pixel — a hand-built 5×7 bitmap font, vector shapes, a dotted
world map — and writes a PNG with a hand-rolled encoder (`node:zlib` + CRC32).

## Run

```sh
node main.ts /output/entry.png
```

Output: a 1024×1024 PNG, well under the 1 MiB gate (about 39 KB).

## Verification (local, 6 Dec 2026)

- `node main.ts` exits 0 and writes a 1024×1024 PNG of 38,923 bytes.
- All 46 headlines are at most 27 characters, so none is clipped by its column.
- Region counts on the strip are computed from the story data at draw time and sum to 46.

## Bounty

[Today's News in One Image: sum up Sunday 6 December 2026 in a single page](https://make.fun/c/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
on [make.fun](https://make.fun).
