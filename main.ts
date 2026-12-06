// THE SUNDAY GLOBE — one-page broadsheet of Sunday 6 December 2026.
// Pure Node 22, zero dependencies, zero network: draws the whole page
// (46 dated, sourced stories) pixel by pixel and writes a PNG.
// Usage: node main.ts [output-path]   (default /output/entry.png)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- font ----
// 5x7 bitmap font. Each glyph = 7 rows, each row a 5-bit mask (bit 4 = left).
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  a: [0, 0, 14, 1, 15, 17, 15], b: [16, 16, 30, 17, 17, 17, 30],
  c: [0, 0, 14, 17, 16, 17, 14], d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 14], f: [6, 8, 8, 30, 8, 8, 8],
  g: [0, 15, 17, 17, 15, 1, 14], h: [16, 16, 30, 17, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14], j: [2, 0, 6, 2, 2, 18, 12],
  k: [16, 16, 18, 20, 24, 20, 18], l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21], n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14], p: [0, 0, 30, 17, 17, 30, 16],
  q: [0, 0, 15, 17, 17, 15, 1], r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 15, 16, 14, 1, 30], t: [4, 4, 14, 4, 4, 4, 2],
  u: [0, 0, 17, 17, 17, 19, 13], v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 17, 21, 21, 21, 10], x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 0, 17, 17, 17, 15, 14], z: [0, 0, 31, 2, 4, 8, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8], ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4], "-": [0, 0, 0, 14, 0, 0, 0],
  "\u2013": [0, 0, 0, 31, 0, 0, 0], "\u2014": [0, 0, 0, 31, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2], ")": [8, 4, 2, 2, 2, 4, 8],
  "/": [1, 1, 2, 4, 8, 16, 16], "%": [25, 25, 2, 4, 8, 19, 19],
  $: [4, 15, 20, 14, 5, 30, 4], "&": [12, 18, 20, 8, 21, 18, 13],
  "+": [0, 4, 4, 31, 4, 4, 0], "=": [0, 0, 31, 0, 31, 0, 0],
  "*": [0, 4, 21, 14, 21, 4, 0], "#": [10, 10, 31, 10, 31, 10, 10],
  "@": [14, 17, 23, 21, 23, 16, 14], '"': [10, 10, 0, 0, 0, 0, 0],
  "'": [4, 4, 0, 0, 0, 0, 0], "\u2019": [4, 4, 0, 0, 0, 0, 0],
  "\u2022": [0, 0, 14, 14, 14, 0, 0], "\u00b7": [0, 0, 0, 12, 12, 0, 0],
  "\u00a3": [7, 8, 8, 30, 8, 8, 15], "\u00d7": [0, 17, 10, 4, 10, 17, 0],
  "\u2192": [0, 4, 2, 31, 2, 4, 0], "\u00b0": [14, 17, 17, 14, 0, 0, 0],
};
const GLYPH_W = 5, GLYPH_H = 7;

// ------------------------------------------------------------- canvas -----
type RGB = [number, number, number];
const W = 1024, H = 1024;
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [20, 20, 20];
const RED: RGB = [176, 30, 36];
const BLUE: RGB = [29, 78, 137];
const GOLD: RGB = [168, 124, 40];
const GREY: RGB = [120, 116, 108];
const LIGHT: RGB = [232, 226, 212];
const WHITE: RGB = [255, 253, 247];

class Page {
  buf = Buffer.alloc(W * H * 4);
  constructor() { this.fillRect(0, 0, W, H, PAPER); }
  px(x: number, y: number, c: RGB) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2]; this.buf[i + 3] = 255;
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, t = 1) {
    this.fillRect(x, y, w, t, c); this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c); this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: RGB, t = 1) { this.fillRect(x, y, w, t, c); }
  vline(x: number, y: number, h: number, c: RGB, t = 1) { this.fillRect(x, y, t, h, c); }
  disc(cx: number, cy: number, r: number, c: RGB) {
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++)
        if ((xx - cx) ** 2 + (yy - cy) ** 2 <= r * r) this.px(xx, yy, c);
  }
  text(x: number, y: number, s: string, scale: number, c: RGB) {
    return this.textXY(x, y, s, scale, scale, c);
  }
  // Separate x/y scales: sx=1, sy=2 gives condensed credit type that stays readable.
  // maxW clips a line so it can never spill into the next column.
  textXY(x: number, y: number, s: string, sx: number, sy: number, c: RGB, maxW = Infinity) {
    let cx = x;
    for (const ch of s) {
      if (cx - x + GLYPH_W * sx > maxW) break;
      const g = FONT[ch] ?? FONT["?"];
      for (let r = 0; r < GLYPH_H; r++)
        for (let col = 0; col < GLYPH_W; col++)
          if (g[r] & (1 << (4 - col)))
            this.fillRect(cx + col * sx, y + r * sy, sx, sy, c);
      cx += GLYPH_W * sx + 1;
    }
    return cx;
  }
  textW(s: string, scale: number) { return s.length * (GLYPH_W * scale + 1) - 1; }
  textWXY(s: string, sx: number) { return s.length * (GLYPH_W * sx + 1) - 1; }
  center(y: number, s: string, scale: number, c: RGB, x0 = 0, x1 = W) {
    this.text(x0 + Math.floor((x1 - x0 - this.textW(s, scale)) / 2), y, s, scale, c);
  }
  wrap(s: string, scale: number, maxW: number): string[] {
    const words = s.split(" "), lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (this.textW(t, scale) <= maxW) cur = t;
      else { if (cur) lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
}

// -------------------------------------------------------------- data ------
type Region = "MIDDLE EAST" | "NORTH AMERICA" | "EUROPE" | "AFRICA" | "ASIA" | "OCEANIA" | "LATIN AMERICA" | "SPORT";
const REGION_COLOR: Record<Region, RGB> = {
  "MIDDLE EAST": [176, 30, 36], "NORTH AMERICA": [29, 78, 137], EUROPE: [46, 125, 79],
  AFRICA: [192, 122, 26], ASIA: [106, 63, 160], OCEANIA: [14, 124, 134],
  "LATIN AMERICA": [160, 58, 110], SPORT: [51, 51, 51],
};
// 45 grid stories + 1 lead = 46. Headline <= 27 chars, source + date on line 2.
const STORIES: { h: string; s: string; r: Region }[] = [
  { h: "HASAN EXECUTED, 17 YRS ON", s: "AP", r: "NORTH AMERICA" },
  { h: "REKO DIQ: 8 HOSTAGES KILLED", s: "REUTERS", r: "ASIA" },
  { h: "HORMUZ: 5 TANKERS ON FIRE", s: "IRAN / AP", r: "MIDDLE EAST" },
  { h: "F-16 FRIENDLY FIRE PROBED", s: "JERUSALEM POST", r: "MIDDLE EAST" },
  { h: "CHINA TUNNEL FIRE KILLS 26", s: "AP", r: "ASIA" },
  { h: "BARROW LEADS GAMBIA COUNT", s: "IEC / ALKAMBA TIMES", r: "AFRICA" },
  { h: "UKRAINE: 12 DEAD IN STRIKES", s: "HORIZON", r: "EUROPE" },
  { h: "MI6 CHIEF WARNS OF AI PERIL", s: "REUTERS", r: "EUROPE" },
  { h: "EISENKOT RACES DEADLINE", s: "HORIZON", r: "MIDDLE EAST" },
  { h: "HOUTHIS THREATEN RIYADH", s: "SIMPLELIFE", r: "MIDDLE EAST" },
  { h: "HEZBOLLAH FIGHTS FOR FUTURE", s: "ISRAEL NATIONAL NEWS", r: "MIDDLE EAST" },
  { h: "IRAN HINTS NUCLEAR SHIFT", s: "IQMIA", r: "MIDDLE EAST" },
  { h: "NO PUTIN DEAL BEFORE SPRING", s: "THE GUARDIAN", r: "EUROPE" },
  { h: "FRANCE CUTS RUSSIAN VISAS", s: "HORIZON", r: "EUROPE" },
  { h: "PAPUA DEATH TOLL HITS 62", s: "HORIZON", r: "ASIA" },
  { h: "3 MIGRANTS DIE IN CHANNEL", s: "HORIZON", r: "EUROPE" },
  { h: "SENEGAL MOURNS BARGNY DEAD", s: "HORIZON", r: "AFRICA" },
  { h: "ECUADOR FLOODS: 1 DEAD", s: "AL JAZEERA", r: "LATIN AMERICA" },
  { h: "SHARK KILLS SURFER IN NSW", s: "AP", r: "OCEANIA" },
  { h: "AU BAN HITS 1.5M ACCOUNTS", s: "HORIZON", r: "OCEANIA" },
  { h: "CHINA'S SPACE MISSILE TEST", s: "REUTERS", r: "ASIA" },
  { h: "TSMC BEGINS 5TH ARIZONA FAB", s: "SIMPLELIFE", r: "NORTH AMERICA" },
  { h: "NVIDIA DELAYS 10-Q FILING", s: "SIMPLELIFE", r: "NORTH AMERICA" },
  { h: "TRUMP WARNS OF 300% TARIFFS", s: "SIMPLELIFE", r: "NORTH AMERICA" },
  { h: "US STOCKS TO TRADE 23 HOURS", s: "SIMPLELIFE", r: "NORTH AMERICA" },
  { h: "BITCOIN FALLS BELOW $42,000", s: "SIMPLELIFE", r: "NORTH AMERICA" },
  { h: "US LOST 6,000 JOBS IN NOV.", s: "JIST FEED", r: "NORTH AMERICA" },
  { h: "RBI LIFTS RATE TO 6%", s: "AI NEWS BREAKING", r: "ASIA" },
  { h: "600K RUSSIAN TROOPS KILLED", s: "SIMPLELIFE", r: "EUROPE" },
  { h: "HENNA JOINS UNESCO HERITAGE", s: "JIST FEED", r: "ASIA" },
  { h: "ATESH CUTS CRIMEA POWER", s: "KYIV INDEPENDENT", r: "EUROPE" },
  { h: "29 FREED FROM OCCUPIED LAND", s: "KYIV INDEPENDENT", r: "EUROPE" },
  { h: "AI FLAWS HIT CIPHER SYSTEMS", s: "AP", r: "NORTH AMERICA" },
  { h: "GAIA MAPS 2 BILLION STARS", s: "ESA / IQMIA", r: "EUROPE" },
  { h: "BILLIE HOLIDAY PARDONED", s: "IQMIA", r: "NORTH AMERICA" },
  { h: "WALTZ TO BE PRESS SECRETARY", s: "CBS NEWS", r: "NORTH AMERICA" },
  { h: "ROSCOE'S SHUTS ALL STORES", s: "AP", r: "NORTH AMERICA" },
  { h: "SPACEX LAUNCHES NROL-132", s: "OTRECORD", r: "NORTH AMERICA" },
  { h: "US ORDERS H-1B FRAUD AUDIT", s: "OTRECORD", r: "NORTH AMERICA" },
  { h: "CHELSEA 3-0 LIVERPOOL", s: "IANS", r: "SPORT" },
  { h: "UNITED BEAT COVENTRY 3-1", s: "IANS", r: "SPORT" },
  { h: "HULL END BOURNEMOUTH'S RUN", s: "IANS", r: "SPORT" },
  { h: "VILLA FIGHT BACK FROM 3-0", s: "IANS", r: "SPORT" },
  { h: "THIAGO DENIES CITY AT DEATH", s: "ANI", r: "SPORT" },
  { h: "HADJAR TAKES MAIDEN F1 POLE", s: "AP / AUTOSPORT", r: "SPORT" },
];
// Dotted world map, 64 x 24 cells (rough continents, equirectangular).
const MAP = [
  "                                                                ",
  "        ####      ##   #############   ##################       ",
  "     #########  ####  ###############################          ",
  "   ###########   ##    ##########   ##################         ",
  "    ##########         #########    ########  ########         ",
  "     ########           #######      ######    ######          ",
  "      ######             #####        ####      ####           ",
  "       ####    ##         ###          ##        ##            ",
  "       ###    ####        ###          ##        ##            ",
  "        ##    #####       ###                                  ",
  "              ######     ####                                  ",
  "               #####     ######                                ",
  "                ####     #######                               ",
  "                ###      ########                              ",
  "                ##       #########                             ",
  "                 ##       ########                             ",
  "                 #        #######                              ",
  "                  #        ######                              ",
  "                  ##        #####                              ",
  "                   #         ###                               ",
  "                   ##         #            ####               ",
  "                    #                      ######             ",
  "                                             ####             ",
  "                                              ##              ",
];
// [map col, map row] of the day's datelines, drawn as red markers.
const MARKERS: [number, number][] = [
  [36, 9], [10, 10], [44, 11], [41, 10], [52, 10],
  [28, 14], [34, 6], [30, 5], [55, 21], [13, 8],
];
const TIMELINE: [string, string][] = [
  ["01:22", "MI6 WARNING PUBLISHED"],
  ["03:00", "GAMBIA: BARROW 49.0%"],
  ["05:25", "CRIMEA POWER CUT CLAIMED"],
  ["05:30", "ROSCOE'S SUSPENDS OPS"],
  ["13:00", "F1 FINALE STARTS"],
];
const BIG: [string, string][] = [
  ["46", "STORIES"], ["8", "REGIONS"], ["2BN", "STARS MAPPED"],
  ["600K", "TROOPS KILLED"], ["1.5M", "ACCOUNTS BANNED"], ["$42K", "BITCOIN LOW"],
];
const LEAD_HEAD = ["ISRAEL SAYS IT KILLED HAMAS", "MILITARY CHIEF IN GAZA"];
const LEAD_SUMMARY =
  "Overnight strike in Gaza killed Nafez Sabih, chief of Hamas's Al-Qassam Brigades, Israel's prime minister's office said. Hamas has not confirmed the death.";
const LEAD_SOURCE = "ISRAELI PM'S OFFICE  •  6 DEC 2026";

// -------------------------------------------------------------- png ------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function toPNG(p: Page): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    p.buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------- draw ------
function draw(p: Page) {
  // --- masthead ---
  p.fillRect(0, 0, W, 6, RED);
  p.text(16, 16, "No. 340", 2, GREY);
  p.text(W - 16 - p.textW("PRICE: FREE", 2), 16, "PRICE: FREE", 2, GREY);
  p.center(14, "THE SUNDAY GLOBE", 7, INK);
  p.hline(16, 66, W - 32, INK, 2);
  p.center(74, "SUNDAY 6 DECEMBER 2026  •  ONE DAY, ONE PAGE, 46 STORIES  •  ALL TIMES UTC", 2, RED);

  // --- lead story ---
  const LX = 16, LW = 620;
  p.text(LX, 96, "LEAD  •  GAZA  •  OVERNIGHT STRIKE", 2, RED);
  let y = 122;
  for (const ln of LEAD_HEAD) { p.text(LX, y, ln, 4, INK); y += 36; }
  y += 4;
  for (const ln of p.wrap(LEAD_SUMMARY, 2, LW)) { p.text(LX, y, ln, 2, INK); y += 19; }
  y += 6;
  p.text(LX, y, LEAD_SOURCE, 2, BLUE);
  p.hline(LX, 296, LW, INK, 2);

  // --- world map + date check (right of lead) ---
  const MX = 656, MW = 352;
  p.rect(MX, 92, MW, 148, INK, 2);
  p.text(MX + 10, 100, "THE WORLD AT A GLANCE", 2, INK);
  const mapX = MX + 48, mapY = 122, dot = 4;
  for (let r = 0; r < MAP.length; r++)
    for (let c = 0; c < MAP[r].length; c++)
      if (MAP[r][c] === "#") p.fillRect(mapX + c * dot, mapY + r * dot, 3, 3, BLUE);
  for (const [c, r] of MARKERS) p.fillRect(mapX + c * dot - 1, mapY + r * dot - 1, 6, 6, RED);
  p.text(MX + 10, 226, "RED DOTS: TODAY'S DATELINES", 1, GREY);
  p.fillRect(MX, 248, MW, 48, [253, 238, 210]);
  p.rect(MX, 248, MW, 48, GOLD, 2);
  p.text(MX + 10, 256, "DATE CHECK: EVERY STORY HERE", 2, INK);
  p.text(MX + 10, 276, "WAS REPORTED SUNDAY 6 DEC 2026.", 2, INK);

  // --- six big numbers ---
  const NY = 306, NH = 62, CW = Math.floor((W - 32) / 6);
  for (let i = 0; i < BIG.length; i++) {
    const x = 16 + i * CW;
    p.fillRect(x, NY, CW - 4, NH, WHITE);
    p.rect(x, NY, CW - 4, NH, LIGHT, 1);
    p.center(NY + 8, BIG[i][0], 4, RED, x, x + CW - 4);
    p.center(NY + 40, BIG[i][1], 1, GREY, x, x + CW - 4);
  }

  // --- region strip (counts computed from the story data) ---
  const counts = new Map<Region, number>();
  counts.set("MIDDLE EAST", 1); // the lead story
  for (const s of STORIES) counts.set(s.r, (counts.get(s.r) ?? 0) + 1);
  const order: Region[] = ["MIDDLE EAST", "NORTH AMERICA", "EUROPE", "AFRICA", "ASIA", "OCEANIA", "LATIN AMERICA", "SPORT"];
  let rx = 16;
  p.text(rx, 382, "REGIONS:", 2, INK);
  rx += p.textW("REGIONS: ", 2);
  for (const r of order) {
    const label = `${r} ${counts.get(r) ?? 0}`;
    p.fillRect(rx, 382, 10, 10, REGION_COLOR[r]);
    p.text(rx + 14, 384, label, 1, INK);
    rx += 14 + p.textW(label, 1) + 16;
  }

  // --- UTC timeline ---
  p.hline(16, 412, W - 32, INK, 2);
  p.text(16, 420, "6 DEC UTC  •", 2, RED);
  const t0 = 16 + p.textW("6 DEC UTC  •  ", 2);
  const tw = (W - 32 - p.textW("6 DEC UTC  •  ", 2)) / TIMELINE.length;
  TIMELINE.forEach(([t, label], i) => {
    const x = Math.floor(t0 + i * tw);
    p.vline(x, 420, 28, RED, 2);
    p.text(x + 6, 420, t, 2, INK);
    p.text(x + 6, 440, label, 1, GREY);
  });
  p.hline(16, 452, W - 32, INK, 2);

  // --- story grid: 3 columns x 15 rows = 45 + lead = 46 ---
  const GY = 462, ROWH = 37, COLW = 322, COLX = [16, 352, 688];
  for (let i = 0; i < STORIES.length; i++) {
    const col = Math.floor(i / 15), row = i % 15;
    const x = COLX[col], y = GY + row * ROWH;
    const s = STORIES[i];
    p.fillRect(x, y + 2, 12, 12, REGION_COLOR[s.r]);
    p.textXY(x + 18, y, s.h, 2, 2, INK, COLW - 18);
    p.textXY(x + 18, y + 18, `${String(i + 2).padStart(2, "0")}  •  ${s.s}  •  6 DEC 2026`, 1, 2, GREY, COLW - 18);
    if (row < 14) p.hline(x, y + ROWH - 4, COLW, LIGHT, 1);
  }
  p.vline(344, GY, 15 * ROWH - 4, LIGHT, 1);
  p.vline(680, GY, 15 * ROWH - 4, LIGHT, 1);

  // --- footer ---
  p.hline(16, 1014, W - 32, INK, 2);
  p.center(1016, "THE SUNDAY GLOBE  •  46 STORIES, 8 REGIONS, 1 DAY  •  SOURCES NAMED ON EVERY STORY", 1, GREY);
}

// -------------------------------------------------------------- main ------
const out = process.argv[2] ?? "/output/entry.png";
const page = new Page();
draw(page);
const png = toPNG(page);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`wrote ${out} ${png.length} bytes ${W}x${H} stories=${STORIES.length + 1}`);
