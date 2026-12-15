// Chronos のアイコン（SVG）を生成する。README の「アイコンの再生成」参照
//   node build/make-icon.js
// 出力:
//   icon.svg                    … Web 用（角丸・背景つき）
//   build/icon-full.svg         … PNG 書き出し用（正方形・背景つき）
//   build/icon-foreground.svg   … Android アダプティブアイコンの前景（透明背景）
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

// 色
const BG_TOP = '#1b1430';
const BG_BOTTOM = '#07070b';
const GLOW = '#3a1d4f';
const ARC_BG = [24, 16, 38]; // 軌跡の下あたりの背景色
// 軌跡（尾 → 頭）: 紫 → ピンク → オレンジ
const STOPS = [
    [0.0, [124, 77, 255], 0.0],
    [0.45, [255, 61, 110], 0.85],
    [1.0, [255, 163, 77], 1.0],
];

function lerp(a, b, t) { return a + (b - a) * t; }
function colorAt(t) {
    for (let i = 0; i < STOPS.length - 1; i++) {
        const [t0, c0, a0] = STOPS[i];
        const [t1, c1, a1] = STOPS[i + 1];
        if (t <= t1) {
            const u = (t - t0) / (t1 - t0);
            const c = c0.map((v, k) => Math.round(lerp(v, c1[k], u)));
            const a = lerp(a0, a1, u);
            // 背景色と混ぜて不透明色にする（半透明を重ねると縞が出るため）
            const m = c.map((v, k) => Math.round(lerp(ARC_BG[k], v, a)));
            return { rgb: `rgb(${m.join(',')})`, a: 1 };
        }
    }
    const last = STOPS[STOPS.length - 1];
    return { rgb: `rgb(${last[1].join(',')})`, a: last[2] };
}

// 中心 (cx, cy)・半径 r の「時を巻き戻す軌跡」と時計の針
function mark(cx, cy, r) {
    const stroke = r * 0.22;
    const headDeg = -135;         // 頭：10時半の位置（反時計回りに進む）
    const sweep = 280;            // 軌跡の長さ（度）
    const segs = 90;
    const toXY = (deg) => {
        const rad = (deg * Math.PI) / 180;
        return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
    };
    let out = '';
    // 尾（薄い）から頭（濃い）へ、短い弧を重ねてグラデーションにする
    for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1.6) / segs;
        const d0 = headDeg + sweep * (1 - t0);
        const d1 = headDeg + sweep * (1 - Math.min(1, t1));
        const [x0, y0] = toXY(d0);
        const [x1, y1] = toXY(d1);
        const { rgb, a } = colorAt(t0);
        out += `<path d="M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}" stroke="${rgb}" stroke-opacity="${a.toFixed(3)}" stroke-width="${stroke.toFixed(2)}" fill="none"/>`;
    }
    // 頭の丸
    const [hx, hy] = toXY(headDeg);
    out += `<circle cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r="${(stroke * 0.5).toFixed(2)}" fill="#ffa34d"/>`;
    // 針：長針は12時、短針は頭（10時半）の方向
    const hand = r * 0.12;
    const minLen = r * 0.62;
    const hourLen = r * 0.44;
    const hr = (headDeg * Math.PI) / 180;
    out += `<path d="M${cx} ${cy} V${(cy - minLen).toFixed(2)}" stroke="#ffffff" stroke-width="${hand.toFixed(2)}" stroke-linecap="round"/>`;
    out += `<path d="M${cx} ${cy} L${(cx + hourLen * Math.cos(hr)).toFixed(2)} ${(cy + hourLen * Math.sin(hr)).toFixed(2)}" stroke="#ffffff" stroke-opacity="0.85" stroke-width="${hand.toFixed(2)}" stroke-linecap="round"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="${(hand * 1.1).toFixed(2)}" fill="#ffffff"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="${(hand * 0.45).toFixed(2)}" fill="#ff3d6e"/>`;
    return out;
}

function background(size, rx) {
    return `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${BG_TOP}"/><stop offset="1" stop-color="${BG_BOTTOM}"/></linearGradient>
<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${GLOW}" stop-opacity="0.9"/><stop offset="1" stop-color="${GLOW}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${size}" height="${size}" rx="${rx}" fill="url(#bg)"/>
<circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.42}" fill="url(#glow)"/>`;
}

const S = 512;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>\n`;

// Web 用（角丸）
fs.writeFileSync(path.join(root, 'icon.svg'), svg(background(S, 112) + mark(256, 256, 150)));
// PNG 書き出し用（正方形：端末側で形が切り抜かれる）
fs.writeFileSync(path.join(__dirname, 'icon-full.svg'), svg(background(S, 0) + mark(256, 256, 150)));
// アダプティブアイコン前景：108dp 中、安全域 66dp に収める（512 × 66/108 ≒ 313 → 半径約 118）
fs.writeFileSync(path.join(__dirname, 'icon-foreground.svg'), svg(mark(256, 256, 112)));
console.log('ok');
