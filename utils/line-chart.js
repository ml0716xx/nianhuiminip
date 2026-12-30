// 纯 WXML/WXSS 折线生成器：用旋转线段拼出真实曲线，不依赖 canvas，
// 兼容微信原生与 WorkBuddy H5 预览。所有坐标基于绘图区 rpx 尺寸计算。

function buildSegments(values, opts) {
    const yMin = opts.yMin;
    const yMax = opts.yMax;
    const w = opts.widthRpx;
    const h = opts.heightRpx;
    const span = yMax - yMin || 1;
    const n = values.length;
    if (n < 2) return [];
    const pts = [];
    for (let i = 0; i < n; i++) {
        const v = Math.max(yMin, Math.min(yMax, Number(values[i]) || 0));
        pts.push({
            x: (i / (n - 1)) * w,
            y: (1 - (v - yMin) / span) * h,
        });
    }
    const segs = [];
    for (let i = 0; i < n - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 0.2) continue;
        const deg = Math.atan2(dy, dx) * 180 / Math.PI;
        segs.push({
            l: (((a.x + b.x) / 2 / w) * 100).toFixed(2) + '%',
            t: (((a.y + b.y) / 2 / h) * 100).toFixed(2) + '%',
            w: len.toFixed(1) + 'rpx',
            r: deg.toFixed(2) + 'deg',
        });
    }
    return segs;
}

function buildDots(values, opts, step) {
    const yMin = opts.yMin;
    const yMax = opts.yMax;
    const w = opts.widthRpx;
    const h = opts.heightRpx;
    const span = yMax - yMin || 1;
    const n = values.length;
    const stride = step || 6;
    const dots = [];
    for (let i = 0; i < n; i += stride) {
        const v = Math.max(yMin, Math.min(yMax, Number(values[i]) || 0));
        dots.push({
            l: ((i / (n - 1)) * 100).toFixed(2) + '%',
            t: ((1 - (v - yMin) / span) * 100).toFixed(2) + '%',
        });
    }
    return dots;
}

// 取当前视口高度换算成 rpx，用于横屏自适应
function viewportRpx() {
    let w = 375;
    let h = 667;
    try {
        if (typeof wx !== 'undefined') {
            const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
            if (info && info.windowWidth && info.windowHeight) {
                w = info.windowWidth;
                h = info.windowHeight;
            }
        }
    } catch (e) {}
    const scale = 750 / w;
    return {
        width: 750,
        height: Math.round(h * scale),
        scale: scale,
    };
}

module.exports = {
    buildSegments: buildSegments,
    buildDots: buildDots,
    viewportRpx: viewportRpx,
};
