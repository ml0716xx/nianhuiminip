// 智能微网（mgminip-1 原型）：首页(概览) / 功能 / 消息 / 工作台 四个 Tab
// 调整：把「策略」「策略运行」提到首页 Tab 顶部；原 Tab 不变

const ui = require('../../utils/ui.js');
const lc = require('../../utils/line-chart.js');
const { buildMonitorSeries } = require('../../utils/monitor-data.js');

function makeForecastCard(o) {
    // 绘图区 = 卡片全宽 702rpx（spark 用负边距铺满卡片），与 .fc-spark 尺寸保持一致
    const opt = { yMin: 0, yMax: 100, widthRpx: 702, heightRpx: 96 };
    o.sparkLine = lc.buildSegments(o.spark, opt);
    return o;
}

function buildEmbeddedMonitorLines() {
    const raw = buildMonitorSeries(56);
    const opt = { yMin: -1000, yMax: 1500, widthRpx: 534, heightRpx: 260 };
    const socOpt = { yMin: 0, yMax: 100, widthRpx: 534, heightRpx: 260 };
    return {
        soc: lc.buildSegments(raw.soc, socOpt),
        grid: lc.buildSegments(raw.grid, opt),
        ess: lc.buildSegments(raw.ess, opt),
        pv: lc.buildSegments(raw.pv, opt),
        load: lc.buildSegments(raw.load, opt),
    };
}

function sparkPv() {
    const out = [];
    for (let i = 0; i < 36; i++) {
        const t = i / 35;
        const v = t > 0.18 && t < 0.86 ? Math.pow(Math.sin(((t - 0.18) / 0.68) * Math.PI), 1.35) : 0;
        out.push(Math.round(v * (88 + 10 * Math.sin(i * 1.7))));
    }
    return out;
}

function sparkLoad() {
    const out = [];
    for (let i = 0; i < 36; i++) {
        const t = i / 35;
        let v = 16;
        if (t >= 0.18 && t < 0.24) v = 88;
        else if (t < 0.72) v = 88 + 6 * Math.sin(i * 0.7);
        else v = 22;
        out.push(Math.round(v));
    }
    return out;
}

function sparkPrice() {
    const out = [];
    for (let i = 0; i < 36; i++) {
        const t = i / 35;
        let v = 26;
        if (t >= 0.22) v = 52;
        if (t >= 0.42) v = 82;
        if (t >= 0.66) v = 60;
        if (t >= 0.86) v = 45;
        out.push(Math.round(v + 3 * Math.sin(i * 0.5)));
    }
    return out;
}

const STATIONS = ['天合富家'];

const PERIODS = [
    { key: 'day', label: '日' },
    { key: 'month', label: '月' },
    { key: 'year', label: '年' },
    { key: 'total', label: '累计' },
];

// ---------- 柱状图造数（与原型 overviewData 同口径） ----------
function makeBars(aBase, aVar, bBase, bVar, seed, peaks) {
    const list = [];
    for (let i = 0; i < 12; i++) {
        const s = (seed * (i + 3) * 37) % 97;
        const isPeak = peaks.indexOf(i + 1) >= 0;
        const a = Math.round(aBase + (s / 97) * aVar + (isPeak ? aVar * 0.45 : 0));
        const b = Math.round(bBase + (((s * 7) % 53) / 53) * bVar + (isPeak ? bVar * 0.3 : 0));
        list.push({ a: a, b: i === 8 ? 0 : b });
    }
    return list;
}

const GRID_PERIOD = {
    day: { gridImport: 5236, gridExport: 7, bars: makeBars(180, 260, 4, 14, 11, [3, 4, 8]) },
    month: { gridImport: 48230, gridExport: 1210, bars: makeBars(1200, 2200, 30, 90, 23, [6, 7, 8]) },
    year: { gridImport: 315600, gridExport: 9860, bars: makeBars(20000, 12000, 400, 600, 37, [3, 7, 10]) },
    total: { gridImport: 892400, gridExport: 31500, bars: makeBars(24000, 15000, 500, 800, 53, [2, 6, 9]) },
};

const PV_PERIOD = {
    day: { generation: 6552.7, revenue: 1046.44, bars: makeBars(0, 0, 0, 0, 71, [9, 10, 11, 12]) },
    month: { generation: 153800, revenue: 26773.5, bars: makeBars(3800, 4200, 0, 0, 29, [6, 7, 12]) },
    year: { generation: 986300, revenue: 168420, bars: makeBars(30000, 55000, 0, 0, 41, [5, 8, 11]) },
    total: { generation: 2450000, revenue: 421050, bars: makeBars(35000, 62000, 0, 0, 61, [4, 9, 12]) },
};

const ESS_PERIOD = {
    day: { charge: 1285, discharge: 1168, revenue: 443.82, bars: makeBars(80, 260, 60, 200, 17, [4, 8, 12]) },
    month: { charge: 27900, discharge: 25500, revenue: 5295.29, bars: makeBars(500, 700, 400, 650, 31, [3, 7, 11]) },
    year: { charge: 288500, discharge: 265600, revenue: 52140, bars: makeBars(15000, 11000, 12000, 9000, 47, [2, 6, 10]) },
    total: { charge: 885000, discharge: 756000, revenue: 152300, bars: makeBars(20000, 16000, 16000, 13000, 67, [5, 8, 12]) },
};

const STATION_PERIOD = {
    day: { charge: 0, revenue: 0, bars: makeBars(0, 0, 0, 0, 19, []) },
    month: { charge: 0, revenue: 0, bars: makeBars(0, 0, 0, 0, 19, []) },
    year: { charge: 12400, revenue: 9860, bars: makeBars(300, 800, 0, 0, 19, [6, 10]) },
    total: { charge: 45800, revenue: 36500, bars: makeBars(500, 1100, 0, 0, 43, [4, 9]) },
};

function normalizeBars(bars, maxH) {
    let max = 0;
    bars.forEach((b) => {
        if (b.a > max) max = b.a;
        if (b.b > max) max = b.b;
    });
    if (!max) max = 1;
    return bars.map((b) => ({
        ha: Math.round((b.a / max) * maxH),
        hb: Math.round((b.b / max) * maxH),
    }));
}

function buildPanel(subTab, period) {
    const H = 200;
    if (subTab === 'grid') {
        const d = GRID_PERIOD[period];
        return {
            subTab: subTab,
            overviewTitle: '效益总览',
            overviewAccent: 'amber',
            overview: [
                { l: '今日下网电量', v: '3045', u: 'kWh', tone: 'amber' },
                { l: '今日上网电量', v: '504', u: 'kWh', tone: 'orange' },
            ],
            deviceStats: null,
            deviceTitle: '',
            mainTitle: '电网电量',
            stats: [
                { l: '下网电量', v: String(d.gridImport), u: 'kWh', tone: 'amber' },
                { l: '上网电量', v: String(d.gridExport), u: 'kWh', tone: 'orange' },
            ],
            chart: normalizeBars(d.bars, H),
            seriesA: { color: '#FBBF24', label: '电网下网电量' },
            seriesB: { color: '#F97316', label: '电网上网电量' },
            hasB: true,
            accent: 'amber',
        };
    }
    if (subTab === 'pv') {
        const d = PV_PERIOD[period];
        return {
            subTab: subTab,
            overviewTitle: '效益总览',
            overviewAccent: 'amber',
            overview: [
                { l: '今日发电量', v: '6149.2', u: 'kWh', tone: 'amber' },
                { l: '今日光伏收益', v: '2677.35', u: '元', tone: 'green' },
            ],
            deviceTitle: '设备统计',
            deviceStats: [
                { l: '装机容量', v: '1.6', u: 'MWp', tone: '' },
                { l: '逆变器数量', v: '1', u: '台', tone: '' },
            ],
            mainTitle: '发电量&收益',
            stats: [
                { l: '发电量', v: String(d.generation), u: 'kWh', tone: 'amber' },
                { l: '光伏收益', v: String(Math.round(d.revenue * 100) / 100), u: '元', tone: 'green' },
            ],
            chart: normalizeBars(d.bars, H),
            seriesA: { color: '#3B82F6', label: '光伏发电量' },
            seriesB: { color: '', label: '' },
            hasB: false,
            accent: 'amber',
        };
    }
    if (subTab === 'ess') {
        const d = ESS_PERIOD[period];
        return {
            subTab: subTab,
            overviewTitle: '效益总览',
            overviewAccent: 'violet',
            overview: [
                { l: '今日充电量', v: '1198', u: 'kWh', tone: 'violet' },
                { l: '今日放电量', v: '436', u: 'kWh', tone: 'pink' },
                { l: '今日储能收益', v: '-375.44', u: '元', tone: 'red' },
            ],
            deviceTitle: '设备统计',
            deviceStats: [
                { l: '装机容量', v: '1.04', u: 'MWh', tone: '' },
                { l: '储能数量', v: '4', u: '台', tone: '' },
            ],
            mainTitle: '充放电量&收益',
            stats: [
                { l: '充电量', v: String(d.charge), u: 'kWh', tone: 'violet' },
                { l: '放电量', v: String(d.discharge), u: 'kWh', tone: 'pink' },
                { l: '储能收益', v: String(Math.round(d.revenue * 100) / 100), u: '元', tone: 'green' },
            ],
            chart: normalizeBars(d.bars, H),
            seriesA: { color: '#F0ABFC', label: '储能放电量' },
            seriesB: { color: '#8B5CF6', label: '储能充电量' },
            hasB: true,
            accent: 'violet',
        };
    }
    const d = STATION_PERIOD[period];
    return {
        subTab: 'ev',
        overviewTitle: '效益总览',
        overviewAccent: 'cyan',
        overview: [
            { l: '今日充电量', v: '0', u: 'kWh', tone: '' },
            { l: '今日充电收益', v: '0', u: '元', tone: '' },
        ],
        deviceTitle: '设备统计',
        deviceStats: [
            { l: '直流桩数量', v: '0', u: '台', tone: '' },
            { l: '交流桩数量', v: '0', u: '台', tone: '' },
        ],
        mainTitle: '充电量&收益',
        stats: [
            { l: '充电量', v: String(d.charge), u: 'kWh', tone: 'cyan' },
            { l: '充电收益', v: String(d.revenue), u: '元', tone: 'green' },
        ],
        chart: normalizeBars(d.bars, H),
        seriesA: { color: '#10B981', label: '充电站充电量' },
        seriesB: { color: '', label: '' },
        hasB: false,
        accent: 'cyan',
    };
}

// 监控视图：2 小时粒度抽点
function buildMonitor() {
    const pv = [0, 0, 12, 120, 386, 512, 486, 340, 168, 42, 0, 0];
    const load = [186, 172, 165, 210, 468, 723, 690, 612, 540, 398, 265, 208];
    const max = 723;
    const H = 190;
    const bars = [];
    for (let i = 0; i < 12; i++) {
        bars.push({
            hp: Math.round((pv[i] / max) * H),
            hl: Math.round((load[i] / max) * H),
        });
    }
    return bars;
}


const MICRO_DATA = {
    modeText: '并网模式：天盈AI智能排程运行中',
    weather: '24°C',
    statTime: '12-22 14:30',
    dataTime: '12-22 14:30',
    flow: {
        pv: '486.74',
        grid: '385.7',
        ess: '149.2',
        soc: '81.1',
        load: '723.24',
    },
    revenues: [
        { l: '当月收益', v: '7765.59', u: '元', tone: 'green' },
        { l: '当年收益', v: '69.53', u: '万元', tone: '' },
        { l: '累计收益', v: '70.55', u: '万元', tone: '' },
    ],
    supply: [
        { l: '下网电量', v: '3045', u: 'kWh', tone: '' },
        { l: '光伏发电量', v: '6149.2', u: 'kWh', tone: 'amber' },
        { l: '储能放电量', v: '436', u: 'kWh', tone: 'green' },
    ],
    consumption: [
        { l: '上网电量', v: '504', u: 'kWh', tone: '' },
        { l: '储能充电量', v: '1198', u: 'kWh', tone: 'green' },
        { l: '负载用电量', v: '7928.2', u: 'kWh', tone: 'violet' },
    ],
    social: [
        { l: 'CO₂减排量', v: '947.24', u: '吨', theme: 'blue' },
        { l: '等效植树量', v: '1276', u: '棵', theme: 'green' },
        { l: '节约标准煤', v: '487.15', u: '吨', theme: 'amber' },
    ],
};

// ================= 策略 tab 数据（同 strategy 页） =================
const AI_ROWS = [
    { no: 1, time: '00:00~07:00', strategy: '峰谷套利/需量控制', ai: false },
    { no: 2, time: '07:00~09:00', strategy: '余电上网/峰谷套利', ai: false },
    { no: 3, time: '09:00~17:00', strategy: '参数已由AI智能排程托管', ai: true },
    { no: 4, time: '17:00~00:00', strategy: '参数已由AI智能排程托管', ai: true },
];

const WEATHER_ROWS = [
    { no: 1, time: '00:00~07:00', strategy: '峰谷套利' },
    { no: 2, time: '07:00~17:00', strategy: '余电上网/峰谷套利' },
    { no: 3, time: '17:00~00:00', strategy: '峰谷套利' },
];

// ================= 策略运行 tab 数据（同 report 页） =================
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

const REV_GROUPS = DAYS.map((d, i) => ({
    day: d,
    hSim: hOf(REV_SIM[i], REV_MAX, REV_H),
    hAct: hOf(REV_ACT[i], REV_MAX, REV_H),
}));
const PV_GROUPS = DAYS.map((d, i) => ({
    day: d,
    hSim: hOf(PV_SIM[i], 100, PV_H),
    hAct: hOf(PV_ACT[i], 100, PV_H),
}));
const ESS_GROUPS = DAYS.map((d, i) => ({
    day: d,
    left: PRICE_XS[i] - 34,
    hSimDis: hOf(ESS_SIM_DIS[i], ESS_MAX, ESS_H),
    hActDis: hOf(ESS_ACT_DIS[i], ESS_MAX, ESS_H),
    hSimChg: hOf(ESS_SIM_CHG[i], ESS_MAX, ESS_H),
    hActChg: hOf(ESS_ACT_CHG[i], ESS_MAX, ESS_H),
}));
const PRICE_BARS_LIST = PRICE_BARS.map((v, i) => ({
    left: PRICE_XS[i] - 12,
    h: hOf(v, PRICE_MAX, PRICE_H),
}));
const PRICE_LINES = [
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

const PANEL_SUBS = ['grid', 'pv', 'ess', 'ev'];

Page({
    data: {
        statusBarHeight: 20,
        title: '智能微网',
        stationName: '天合富家',
        stations: STATIONS,
        subTab: 'micro',
        subTabs: [
            { key: 'micro', label: '概览' },
            { key: 'forecast', label: '预测' },
            { key: 'strategy', label: '调度' },
            { key: 'report', label: '收益' },
        ],
        forecastCards: [
            makeForecastCard({ type: 'pv', icon: '光', tone: 'green', title: '光伏总预测', sub: '今日发电量', value: '2,112.08', unit: 'kWh', metaLabel: '峰值发电(kW)', metaValue: '254.56', spark: sparkPv() }),
            makeForecastCard({ type: 'load', icon: '荷', tone: 'blue', title: '负荷总预测', sub: '今日用电量', value: '12,362.07', unit: 'kWh', metaLabel: '峰值负载(kW)', metaValue: '995.07', spark: sparkLoad() }),
            makeForecastCard({ type: 'price', icon: '价', tone: 'purple', title: '购电电价', sub: '电价预测', value: '0.5183-1.1031', unit: '元/kWh', metaLabel: '上网电价(元/kWh)', metaValue: '0.3256-0.9432', small: true, spark: sparkPrice() }),
        ],
        monitorLines: buildEmbeddedMonitorLines(),
        // 策略 tab（同 pages/microgrid/strategy）
        aiEnabled: true,
        aiRows: AI_ROWS,
        stDate: '2026-12-22',
        groups: [
            { id: 'g1', name: '1月2月12月晴', enabled: false, rows: WEATHER_ROWS },
        ],
        // 策略运行 tab（同 pages/microgrid/report）
        month: '2026-12',
        days: DAYS,
        revGroups: REV_GROUPS,
        pvGroups: PV_GROUPS,
        essGroups: ESS_GROUPS,
        priceBars: PRICE_BARS_LIST,
        priceLines: PRICE_LINES,
        pvCells: PV_CELLS,
        essCells: ESS_CELLS,
        selRev: -1,
        selPv: -1,
        selEss: -1,
        revSelText: '',
        pvSelText: '',
        essSelText: '',
        flowView: 'flow',
        periods: PERIODS,
        period: 'day',
        date: '2026-10-08',
        micro: MICRO_DATA,
        monitorBars: buildMonitor(),
        panel: buildPanel('grid', 'day'),
        xLabels12: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
        unreadCount: 3,
    },

    onLoad() {
        this.setData({ statusBarHeight: ui.statusBarHeight() });
    },

    onShow() {
        try {
            const app = getApp();
            let name = (app && app.globalData && app.globalData.stationName) || '天合富家';
            if (STATIONS.indexOf(name) < 0) name = '天合富家';
            if (name !== this.data.stationName) this.setData({ stationName: name });
        } catch (e) {
            // 忽略
        }
    },

    goBack() {
        ui.navigateBack('/pages/home/home');
    },

    pickStation() {
        ui.actionSheet(this.data.stations, (idx) => {
            this.applyStation(this.data.stations[idx]);
        });
    },

    applyStation(name) {
        if (!name || STATIONS.indexOf(name) < 0) return;
        this.setData({ stationName: name });
        try {
            getApp().globalData.stationName = name;
        } catch (e) {
            // 忽略
        }
        ui.setStorage('stationName', name);
    },

    goMessages() {
        ui.toast('您有 ' + this.data.unreadCount + ' 条未读消息');
    },

    switchSubTab(e) {
        const key = e.currentTarget.dataset.key;
        if (key === this.data.subTab) return;
        const next = { subTab: key };
        if (PANEL_SUBS.indexOf(key) >= 0) {
            next.panel = buildPanel(key, this.data.period);
        }
        this.setData(next);
    },

    // 跳到首页下某个子 tab（策略 / 天盈AI 等）
    goSubTab(key) {
        this.setData({ subTab: key });
    },

    switchFlowView(e) {
        const v = e.currentTarget.dataset.v;
        if (v === this.data.flowView) return;
        this.setData({ flowView: v });
    },

    openForecastDetail(e) {
        const type = e.currentTarget.dataset.type || 'pv';
        ui.navigateTo('/pages/microgrid/forecast-detail/forecast-detail?type=' + type);
    },

    openMonitorDetail() {
        ui.navigateTo('/pages/microgrid/monitor-detail/monitor-detail');
    },

    switchPeriod(e) {
        const p = e.currentTarget.dataset.p;
        if (p === this.data.period) return;
        this.setData({ period: p, panel: buildPanel(this.data.subTab, p) });
    },

    shiftDate(e) {
        const delta = Number(e.currentTarget.dataset.delta || 0);
        const parts = this.data.date.split('-').map(Number);
        const d = new Date(parts[0], parts[1] - 1, parts[2] + delta);
        const p = (n) => (n < 10 ? '0' + n : '' + n);
        const next = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
        this.setData({ date: next });
    },

    // ================= 策略 tab =================
    toggleAi() {
        this.setData({ aiEnabled: !this.data.aiEnabled });
    },

    toggleGroup(e) {
        const idx = e.currentTarget.dataset.idx;
        const key = 'groups[' + idx + '].enabled';
        this.setData({ [key]: !this.data.groups[idx].enabled });
    },

    changeStDate() {
        const dates = ['2026-12-22', '2026-12-21', '2026-12-20', '2026-12-19'];
        ui.actionSheet(dates, (idx) => {
            this.setData({ stDate: dates[idx] });
        });
    },

    viewAiDetail() {
        ui.navigateTo('/pages/microgrid/detail/detail?type=ai');
    },

    openAiRow(e) {
        const slot = e.currentTarget.dataset.slot;
        ui.navigateTo('/pages/microgrid/detail/detail?type=ai&slot=' + slot);
    },

    openWeatherRow(e) {
        const idx = e.currentTarget.dataset.idx;
        const name = e.currentTarget.dataset.name;
        ui.navigateTo('/pages/microgrid/detail/detail?type=weather&slot=' + idx + '&name=' + encodeURIComponent(name));
    },

    viewWeatherDetail(e) {
        const idx = e.currentTarget.dataset.idx;
        const name = this.data.groups[idx].name;
        ui.navigateTo('/pages/microgrid/detail/detail?type=weather&name=' + encodeURIComponent(name));
    },

    // ================= 策略运行 tab =================
    prevMonth() {
        const ym = this.data.month.split('-').map(Number);
        const d = new Date(ym[0], ym[1] - 2, 1);
        const p = (n) => (n < 10 ? '0' + n : '' + n);
        this.setData({ month: d.getFullYear() + '-' + p(d.getMonth() + 1) });
        this.clearSelection();
        ui.toast('演示数据为 2026-12 月报');
    },

    nextMonth() {
        const ym = this.data.month.split('-').map(Number);
        const d = new Date(ym[0], ym[1], 1);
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
