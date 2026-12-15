// tailwind.css の生成設定（README の「スタイルの再生成」参照）
module.exports = {
    content: ['./gymnastics_delay_cam.html'],
    theme: {
        extend: {
            colors: {
                // 名前は互換のため navy のまま（中身は Chronos の黒系パレット）
                navy: {
                    950: '#0b0a10',
                    900: '#14121c',
                    800: '#1e1b28',
                    700: '#2c2838',
                },
                brand: {
                    orange: '#ff5a52',
                    orangeHover: '#e8483f',
                    amber: '#ffa34d',
                    violet: '#7c4dff',
                },
            },
            fontFamily: {
                // Webフォントは読み込まず、端末に入っている日本語フォントを使う（Android は Noto Sans CJK）
                sans: ['system-ui', '-apple-system', '"Hiragino Sans"', '"Noto Sans JP"', '"Noto Sans CJK JP"', '"Yu Gothic UI"', 'Meiryo', 'sans-serif'],
            },
        },
    },
    plugins: [],
};
