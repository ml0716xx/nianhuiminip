// 能量全景 · 监控横屏详情（真实折线 + 点击显示数值）
const ui = require('../../../utils/ui.js');
const lc = require('../../../utils/line-chart.js');
const { buildMonitorSeries, MONITOR_SERIES } = require('../../../utils/monitor-data.js');

const N = 72;
const HITS = 36;
const PLOT_W = 568; // 平铺满宽：750 - 左右边距48 - 左轴64 - 间距8 - 右轴50 - 间距12

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

Page({
    data: {
        date: '2026-12-24',
        yLeft: ['1,500', '1,000', '500', '0', '-500', '-1,000'],
        yRight: ['100', '80', '60', '40', '20', '0'],
        xLabels: ['', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45'],
        series: MONITOR_SERIES,
        refTops: [14, 38],
        plotH: 160,
        hitCols: [],
        tip: null,
        lines: { soc: [], grid: [], ess: [], pv: [], load: [] },
    },

    onLoad() {
        this.render();
    },

    render() {
        const vp = lc.viewportRpx();
        const plotH = Math.round(clamp(vp.height - 172, 115, 180));
        const raw = buildMonitorSeries(N);
        this._raw = raw;
        const leftOpt = { yMin: -1000, yMax: 1500, widthRpx: PLOT_W, heightRpx: plotH };
        const socOpt = { yMin: 0, yMax: 100, widthRpx: PLOT_W, heightRpx: plotH };
        this.setData({
            plotH: plotH,
            hitCols: Array.from({ length: HITS }, (_, i) => ({ idx: Math.round((i / (HITS - 1)) * (N - 1)) })),
            lines: {
                soc: lc.buildSegments(raw.soc, socOpt),
                grid: lc.buildSegments(raw.grid, leftOpt),
                ess: lc.buildSegments(raw.ess, leftOpt),
                pv: lc.buildSegments(raw.pv, leftOpt),
                load: lc.buildSegments(raw.load, leftOpt),
            },
        });
    },

    // 手指点击后才显示游标与该时刻数值
    onTapPoint(e) {
        const idx = Number(e.currentTarget.dataset.idx || 0);
        const raw = this._raw;
        const mins = 12 * 60 + Math.round((idx / (N - 1)) * 105);
        const hh = Math.floor(mins / 60);
        const mm = mins % 60;
        const vals = {
            soc: Math.round(raw.soc[idx]) + '%',
            grid: Math.round(raw.grid[idx]) + 'kW',
            ess: Math.round(raw.ess[idx]) + 'kW',
            pv: Math.round(raw.pv[idx]) + 'kW',
            load: Math.round(raw.load[idx]) + 'kW',
        };
        const rows = MONITOR_SERIES.map((s) => ({
            color: s.color,
            text: s.label + '：' + vals[s.key],
        }));
        const pct = (idx / (N - 1)) * 100;
        this.setData({
            tip: {
                left: Math.min(pct, 46),
                time: (hh < 10 ? '0' + hh : '' + hh) + ':' + (mm < 10 ? '0' + mm : '' + mm),
                rows: rows,
            },
        });
    },

    goBack() {
        ui.navigateBack('/pages/microgrid/microgrid');
    },

    shiftDate(e) {
        const delta = Number(e.currentTarget.dataset.delta || 0);
        const parts = this.data.date.split('-').map(Number);
        const d = new Date(parts[0], parts[1] - 1, parts[2] + delta);
        const p = (n) => (n < 10 ? '0' + n : '' + n);
        this.setData({ date: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) });
    },
});
