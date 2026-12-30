// 预测算法 · 横屏曲线详情（光伏 / 负荷 / 电价）
const ui = require('../../../utils/ui.js');
const lc = require('../../../utils/line-chart.js');

const N = 65;
const HITS = 33;
const PLOT_W = 634; // 平铺满宽：750 - 左右边距48 - 左轴60 - 间距8

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function buildCurves(type) {
    const a = [];
    const f = [];
    const a2 = [];
    const f2 = [];
    for (let i = 0; i < N; i++) {
        const h = (i / (N - 1)) * 24;
        if (type === 'pv') {
            const env = h >= 7.5 && h <= 16.5 ? Math.sin(((h - 7.5) / 9) * Math.PI) : 0;
            const jit = 0.72 + 0.28 * Math.abs(Math.sin(i * 3.7) * Math.cos(i * 1.9));
            a.push(env > 0 ? clamp(env * 520 * jit + 18 * Math.sin(i * 7.3), 0, 600) : 0);
            f.push((Math.round(env * 8) / 8) * 400);
        } else if (type === 'load') {
            let av;
            let fv;
            if (h < 7) {
                av = 280 + 55 * Math.sin(i * 4.1) + 35 * Math.cos(i * 9.3) + (i % 9 === 0 ? 180 : 0);
                fv = 240;
            } else if (h < 12) {
                av = 950 + 130 * Math.sin(i * 2.9) + 90 * Math.cos(i * 6.7) + 45 * Math.sin(i * 11.1);
                fv = 980 + 40 * Math.sin(i * 0.7);
            } else {
                av = 900 - (h - 12) * 35 + 110 * Math.sin(i * 3.3) + 60 * Math.cos(i * 8.1);
                fv = h > 17 ? 260 + 40 * Math.sin(i * 0.6) : 870 - (h - 12) * 42;
            }
            a.push(clamp(av, 120, 1300));
            f.push(clamp(fv, 200, 1100));
        } else {
            let b1;
            let bf1;
            let b2;
            let bf2;
            if (h < 4) { b1 = 0.63; bf1 = 0.63; b2 = 0.35; bf2 = 0.35; }
            else if (h < 8) { b1 = 0.54; bf1 = 0.54; b2 = 0.36; bf2 = 0.35; }
            else if (h < 10) { b1 = 0.86; bf1 = 0.86; b2 = 0.48; bf2 = 0.48; }
            else if (h < 11.5) { b1 = 0.69; bf1 = 0.69; b2 = 0.52; bf2 = 0.50; }
            else if (h < 13) { b1 = 0.98; bf1 = 1.08; b2 = 0.95; bf2 = 0.90; }
            else if (h < 16) { b1 = 1.05; bf1 = 1.08; b2 = 0.88; bf2 = 0.90; }
            else if (h < 20) { b1 = 0.82; bf1 = 0.84; b2 = 0.48; bf2 = 0.50; }
            else { b1 = 0.67; bf1 = 0.68; b2 = 0.39; bf2 = 0.40; }
            a.push(b1);
            f.push(bf1);
            a2.push(b2);
            f2.push(bf2);
        }
    }
    return { a, f, a2, f2 };
}

function timeAt(idx) {
    const h = (idx / (N - 1)) * 24;
    const hh = Math.floor(h);
    const mm = Math.floor((h - hh) * 60);
    return (hh < 10 ? '0' + hh : '' + hh) + ':' + (mm < 10 ? '0' + mm : '' + mm);
}

const CONFIG = {
    pv: {
        title: '光伏发电预测对照表',
        yUnit: 'kW',
        yMax: 600,
        yLabels: ['600', '500', '400', '300', '200', '100', '0'],
        xLabels: ['', '04:00', '08:00', '12:00', '16:00', '20:00', ''],
        legend: [
            { color: '#14532d', dash: false, dot: true, text: '实际功率' },
            { color: '#6ee7a8', dash: true, dot: false, text: '光伏预测' },
        ],
        tipColors: ['#14532d', '#6ee7a8'],
        tipNames: ['实际功率', '光伏预测'],
    },
    load: {
        title: '负荷预测对照表',
        yUnit: 'kW',
        yMax: 1400,
        yLabels: ['1400', '1200', '1000', '800', '600', '400', '200', '0'],
        xLabels: ['', '04:00', '08:00', '12:00', '16:00', '20:00', ''],
        legend: [
            { color: '#2563eb', dash: false, dot: true, text: '实际功率' },
            { color: '#60a5fa', dash: true, dot: false, text: '负荷预测' },
        ],
        tipColors: ['#2563eb', '#60a5fa'],
        tipNames: ['实际功率', '负荷预测'],
    },
    price: {
        title: '购电&上网电价',
        yUnit: '元/kWh',
        yMax: 1.2,
        yLabels: ['1.2', '1.0', '0.8', '0.6', '0.4', '0.2', '0'],
        xLabels: ['', '04:00', '08:00', '12:00', '16:00', '20:00', ''],
        legend: [
            { color: '#eab308', dash: false, dot: true, text: '购电电价实际' },
            { color: '#fde047', dash: true, dot: false, text: '购电电价预测' },
            { color: '#0ea5e9', dash: false, dot: true, text: '上网电价实际' },
            { color: '#7dd3fc', dash: true, dot: false, text: '上网电价预测' },
        ],
        tipColors: ['#eab308', '#fde047', '#0ea5e9', '#7dd3fc'],
        tipNames: ['购电实际', '购电预测', '上网实际', '上网预测'],
    },
};

Page({
    data: {
        type: 'pv',
        title: '',
        yUnit: '',
        yLabels: [],
        xLabels: [],
        legend: [],
        gridLines: [0, 16.7, 33.3, 50, 66.7, 83.3, 100],
        plotH: 170,
        hitCols: [],
        cursor: null,
        tip: null,
        segA: [], segF: [], segA2: [], segF2: [],
        dotsA: [], dotsA2: [],
    },

    onLoad(options) {
        const type = CONFIG[options && options.type] ? options.type : 'pv';
        const cfg = CONFIG[type];
        const vp = lc.viewportRpx();
        // 横屏高度上限锁死，避免预览环境按竖屏高度放大
        const plotH = Math.round(clamp(vp.height - 134, 120, 205));
        const opt = { yMin: 0, yMax: cfg.yMax, widthRpx: PLOT_W, heightRpx: plotH };
        const curves = buildCurves(type);
        this._curves = curves;
        this._cfg = cfg;
        this._opt = opt;
        this.setData({
            type: type,
            title: cfg.title,
            yUnit: cfg.yUnit,
            yLabels: cfg.yLabels,
            xLabels: cfg.xLabels,
            legend: cfg.legend,
            plotH: plotH,
            gridLines: cfg.yLabels.map((v, i) => (i / (cfg.yLabels.length - 1)) * 100),
            hitCols: Array.from({ length: HITS }, (_, i) => ({ idx: i * 2 })),
            segA: lc.buildSegments(curves.a, opt),
            segF: lc.buildSegments(curves.f, opt),
            segA2: type === 'price' ? lc.buildSegments(curves.a2, opt) : [],
            segF2: type === 'price' ? lc.buildSegments(curves.f2, opt) : [],
            dotsA: lc.buildDots(curves.a, opt, 4),
            dotsA2: type === 'price' ? lc.buildDots(curves.a2, opt, 4) : [],
        });
    },

    // 手指点击图表后才显示游标与数值提示
    onTapPoint(e) {
        const idx = Number(e.currentTarget.dataset.idx || 0);
        const c = this._curves;
        const cfg = this._cfg;
        let vals;
        if (this.data.type === 'price') {
            vals = [c.a[idx], c.f[idx], c.a2[idx], c.f2[idx]].map((v) => v.toFixed(4) + '元/kWh');
        } else {
            vals = [Math.round(c.a[idx]) + 'kW', Math.round(c.f[idx]) + 'kW'];
        }
        const rows = cfg.tipNames.map((name, i) => ({
            color: cfg.tipColors[i],
            text: name + '：' + vals[i],
        }));
        const pct = (idx / (N - 1)) * 100;
        this.setData({
            cursor: pct,
            tip: {
                left: Math.min(pct, 52),
                time: timeAt(idx),
                rows: rows,
            },
        });
    },

    goBack() {
        ui.navigateBack('/pages/microgrid/microgrid');
    },
});
