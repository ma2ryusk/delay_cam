// Chronos のアイコン（SVG）を生成する。README の「アイコンの再生成」参照
//   node build/make-icon.js
// デザイン：「C」の形をした反時計回りの矢印（時間を巻き戻す）＋ 文字盤の目盛りと針
// 出力:
//   icon.svg                    … Web 用（角丸・背景つき）
//   build/icon-full.svg         … PNG 書き出し用（正方形・背景つき）
//   build/icon-foreground.svg   … Android アダプティブアイコンの前景（透明背景）
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const S = 512;
const C = S / 2;

// 色
const VIOLET = [124, 77, 255];
const PINK = [255, 61, 110];
const ORANGE = [255, 163, 77];

const rad = (d) => (d * Math.PI) / 180;
const f = (n) => n.toFixed(2);
const lerp = (a, b, t) => a + (b - a) * t;
const point = (r, deg, cx, cy) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const rgb = (c) => `rgb(${c.join(',')})`;

// 紫 → ピンク → オレンジ
function gradColor(t) {
    const [a, b, u] = t < 0.5 ? [VIOLET, PINK, t * 2] : [PINK, ORANGE, (t - 0.5) * 2];
    return rgb(a.map((v, i) => Math.round(lerp(v, b[i], u))));
}

// 弧を細かい不透明セグメントで塗り、弧に沿って色を変える（半透明を重ねないので縞が出ない）
function gradientArc(r, width, fromDeg, toDeg, cx, cy) {
    const n = 120;
    let s = '';
    for (let i = 0; i < n; i++) {
        const t0 = i / n;
        const t1 = Math.min(1, (i + 1.5) / n);
        const [x0, y0] = point(r, lerp(fromDeg, toDeg, t0), cx, cy);
        const [x1, y1] = point(r, lerp(fromDeg, toDeg, t1), cx, cy);
        const sweep = toDeg > fromDeg ? 1 : 0;
        s += `<path d="M${f(x0)} ${f(y0)} A${r} ${r} 0 0 ${sweep} ${f(x1)} ${f(y1)}" stroke="${gradColor(t0)}" stroke-width="${f(width)}" fill="none"/>`;
    }
    return s;
}

// 文字盤の目盛り（3・6・9・12時は長く明るく）
function ticks(r0, r1, width, cx, cy) {
    let s = '';
    for (let i = 0; i < 12; i++) {
        const deg = -90 + i * 30;
        const major = i % 3 === 0;
        const [x0, y0] = point(major ? r0 - (r1 - r0) * 0.6 : r0, deg, cx, cy);
        const [x1, y1] = point(r1, deg, cx, cy);
        s += `<path d="M${f(x0)} ${f(y0)} L${f(x1)} ${f(y1)}" stroke="rgba(255,255,255,${major ? 0.75 : 0.28})" stroke-width="${f(major ? width * 1.6 : width)}" stroke-linecap="round"/>`;
    }
    return s;
}

// マーク本体。k は大きさの倍率（1 = 半径150）
function mark(k = 1, cx = C, cy = C) {
    const R = 150 * k;
    const W = 48 * k;
    let s = '';
    // 「C」：右上(-40°)から反時計回りに右下(40°)まで。尾は紫、頭はオレンジ
    s += gradientArc(R, W, -40, -320, cx, cy);
    const [tx, ty] = point(R, -40, cx, cy);
    s += `<circle cx="${f(tx)}" cy="${f(ty)}" r="${f(W / 2)}" fill="${rgb(VIOLET)}"/>`;
    // 矢じり：頭（右下）から、反時計回りの進む向き（画面では右上）へ
    const headDeg = 38;
    const [hx, hy] = point(R, headDeg, cx, cy);
    const tan = rad(headDeg - 90);
    const nrm = rad(headDeg);
    const len = W * 1.05;
    const half = W * 0.95;
    const tip = [hx + Math.cos(tan) * len, hy + Math.sin(tan) * len];
    const a = [hx + Math.cos(nrm) * half, hy + Math.sin(nrm) * half];
    const b = [hx - Math.cos(nrm) * half, hy - Math.sin(nrm) * half];
    s += `<path d="M${f(a[0])} ${f(a[1])} L${f(tip[0])} ${f(tip[1])} L${f(b[0])} ${f(b[1])} Z" fill="${rgb(ORANGE)}" stroke="${rgb(ORANGE)}" stroke-width="${f(6 * k)}" stroke-linejoin="round"/>`;
    // 内側の目盛り
    s += ticks(R - W / 2 - 26 * k, R - W / 2 - 14 * k, 5 * k, cx, cy);
    // 針：長針は12時、短針は10時
    const hand = 12 * k;
    s += `<path d="M${cx} ${cy} V${f(cy - 62 * k)}" stroke="#ffffff" stroke-width="${f(hand)}" stroke-linecap="round"/>`;
    const [px, py] = point(44 * k, -150, cx, cy);
    s += `<path d="M${cx} ${cy} L${f(px)} ${f(py)}" stroke="#ffffff" stroke-opacity="0.85" stroke-width="${f(hand)}" stroke-linecap="round"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${f(13 * k)}" fill="#ffffff"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${f(5.5 * k)}" fill="${rgb(PINK)}"/>`;
    return s;
}

function background(rx) {
    return `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#1d1533"/><stop offset="1" stop-color="#06060a"/></linearGradient>
<radialGradient id="glow" cx="0.5" cy="0.46" r="0.5"><stop offset="0" stop-color="#4a2266" stop-opacity="0.75"/><stop offset="1" stop-color="#4a2266" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${S}" height="${S}" rx="${rx}" fill="url(#bg)"/>
<rect width="${S}" height="${S}" rx="${rx}" fill="url(#glow)"/>`;
}

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>\n`;

// Web 用（角丸）
fs.writeFileSync(path.join(root, 'icon.svg'), svg(background(112) + mark()));
// PNG 書き出し用（正方形：端末側で形が切り抜かれる）
fs.writeFileSync(path.join(__dirname, 'icon-full.svg'), svg(background(0) + mark()));
// アダプティブアイコン前景：108dp 中、安全域 66dp（512 × 66/108 ≒ 313px）に矢じりまで収める
fs.writeFileSync(path.join(__dirname, 'icon-foreground.svg'), svg(mark(0.76)));
console.log('ok');
