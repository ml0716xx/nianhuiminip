// 策略运行报告（图5-10）：总收益 + 光伏收益 + 储能收益 + 四张趋势图（纯 view 绘制）

const ui = require('../../../utils/ui.js');

const DAYS = ['12-01', '12-02', '12-03', '12-04', '12-05', '12-06'];

const REV_SIM = [6200, 2400, 5100, 1300, 1500, 1550];
const REV_ACT = [5700, 2100, 5750, 1100, 900, 1500];
const REV_MAX = 12000;
const REV_H = 220;

const PV_SIM = [89, 100, 91, 100, 100, 100];
const PV_ACT = [97, 100, 95, 97, 100, 95];
const PV_H = 200;

const ESS_SIM_DIS = [3300, 1700, 2100, 1100, 1400, 1600];
const ESS_ACT_DIS = [3000, 2300, 3400, 1880, 2200, 2600];
const ESS_SIM_CHG = [1800, 1900, 2000, 1200, 1600, 1700];
const ESS_ACT_CHG = [3300, 2600, 3700, 2050, 2460, 2750];
const ESS_H = 150;
const ESS_MAX = 6000;

const PRICE_H = 260;
const PRICE_MAX = 2;
const PRICE_XS = [40, 136, 232, 328, 424, 520];
const PRICE_BARS = [0.95, 0.52, 0.86, 0.46, 0.48, 0.50];

function hOf(v, max, H) {
    return Math.round((v / max) * H);
}

function buildLine(name, color, vals) {
    const pts = vals.map((v, i) => ({
        x: PRICE_XS[i],
        y: Number((PRICE_H - (v / PRICE_MAX) * PRICE_H).toFixed(1)),
    }));
    const segments = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        segments.push({
            left: a.x,
            top: a.y,
            width: Number(Math.sqrt(dx * dx + dy * dy).toFixed(1)),
            deg: Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(2)),
        });
    }
    const dots = pts.map((p) => ({ left: Number((p.x - 5).toFixed(1)), top: Number((p.y - 5).toFixed(1)) }));
    return { name: name, color: color, segments: segments, dots: dots };
}

const revGroups = DAYS.map((d, i) => ({
    day: d,
    hSim: hOf(REV_SIM[i], REV_MAX, REV_H),
    hAct: hOf(REV_ACT[i], REV_MAX, REV_H),
}));
const pvGroups = DAYS.map((d, i) => ({
    day: d,
    hSim: hOf(PV_SIM[i], 100, PV_H),
    hAct: hOf(PV_ACT[i], 100, PV_H),
}));
const essGroups = DAYS.map((d, i) => ({
    day: d,
    left: PRICE_XS[i] - 34,
    hSimDis: hOf(ESS_SIM_DIS[i], ESS_MAX, ESS_H),
    hActDis: hOf(ESS_ACT_DIS[i], ESS_MAX, ESS_H),
    hSimChg: hOf(ESS_SIM_CHG[i], ESS_MAX, ESS_H),
    hActChg: hOf(ESS_ACT_CHG[i], ESS_MAX, ESS_H),
}));
const priceBars = PRICE_BARS.map((v, i) => ({
    left: PRICE_XS[i] - 12,
    h: hOf(v, PRICE_MAX, PRICE_H),
}));
const priceLines = [
    buildLine('当日平均放电电价', '#8b5cf6', [0.84, 1.08, 0.90, 0.93, 0.82, 0.80]),
    buildLine('充电成本', '#e879f9', [0.36, 0.39, 0.26, 0.42, 0.34, 0.42]),
    buildLine('模拟放电电价', '#22d3ee', [1.11, 1.16, 1.18, 1.18, 1.19, 1.20]),
    buildLine('模拟充电成本', '#f472b6', [0.35, 0.36, 0.36, 0.36, 0.37, 0.37]),
];

const PV_CELLS = [
    { label: '发电量', value: '11.32', unit: '万kWh', delta: '+0.02%', dir: 'up', base: '11.32' },
    { label: '上网电量', value: '1.33', unit: '万kWh', delta: '-2.46%', dir: 'down', base: '1.36' },
    { label: '入储电量', value: '1.47', unit: '万kWh', delta: '+7.33%', dir: 'up', base: '1.37' },
];

const ESS_CELLS = [
    { label: '充电量', value: '6.98', unit: '万kWh', delta: '+68.06%', dir: 'up', base: '4.15' },
    { label: '放电量', value: '6.42', unit: '万kWh', delta: '+69.1%', dir: 'up', base: '3.79' },
    { label: '充电成本', value: '0.3117', unit: '元/kWh', delta: '+12.67%', dir: 'up', base: '0.2766' },
    { label: '放电价格', value: '1.0254', unit: '元/kWh', delta: '-12.58%', dir: 'down', base: '1.173' },
];

Page({
    data: {
        month: '2026-12',
        days: DAYS,
        revGroups: revGroups,
        pvGroups: pvGroups,
        essGroups: essGroups,
        priceBars: priceBars,
        priceLines: priceLines,
        pvCells: PV_CELLS,
        essCells: ESS_CELLS,
        selRev: -1,
        selPv: -1,
        selEss: -1,
        revSelText: '',
        pvSelText: '',
        essSelText: '',
    },

    prevMonth() {
        const [y, m] = this.data.month.split('-').map(Number);
        const d = new Date(y, m - 2, 1);
        const p = (n) => (n < 10 ? '0' + n : '' + n);
        this.setData({ month: d.getFullYear() + '-' + p(d.getMonth() + 1) });
        this.clearSelection();
        ui.toast('演示数据为 2026-12 月报');
    },

    nextMonth() {
        const [y, m] = this.data.month.split('-').map(Number);
        const d = new Date(y, m, 1);
        const p = (n) => (n < 10 ? '0' + n : '' + n);
        this.setData({ month: d.getFullYear() + '-' + p(d.getMonth() + 1) });
        this.clearSelection();
        ui.toast('演示数据为 2026-12 月报');
    },

    clearSelection() {
        this.setData({ selRev: -1, selPv: -1, selEss: -1, revSelText: '', pvSelText: '', essSelText: '' });
    },

    tapRev(e) {
        const i = Number(e.currentTarget.dataset.idx);
        if (this.data.selRev === i) {
            this.setData({ selRev: -1, revSelText: '' });
            return;
        }
        this.setData({
            selRev: i,
            revSelText: DAYS[i] + ' · 模拟策略收益 ¥' + REV_SIM[i] + ' · 当日实际收益 ¥' + REV_ACT[i],
        });
    },

    tapPv(e) {
        const i = Number(e.currentTarget.dataset.idx);
        if (this.data.selPv === i) {
            this.setData({ selPv: -1, pvSelText: '' });
            return;
        }
        this.setData({
            selPv: i,
            pvSelText: DAYS[i] + ' · 模拟策略消纳率 ' + PV_SIM[i] + '% · 当日实际消纳率 ' + PV_ACT[i] + '%',
        });
    },

    tapEss(e) {
        const i = Number(e.currentTarget.dataset.idx);
        if (this.data.selEss === i) {
            this.setData({ selEss: -1, essSelText: '' });
            return;
        }
        this.setData({
            selEss: i,
            essSelText: DAYS[i] + ' · 模拟策略放电 ' + ESS_SIM_DIS[i] + ' kWh / 充电 ' + ESS_SIM_CHG[i] + ' kWh · 当日实际放电 ' + ESS_ACT_DIS[i] + ' kWh / 充电 ' + ESS_ACT_CHG[i] + ' kWh',
        });
    },
});
