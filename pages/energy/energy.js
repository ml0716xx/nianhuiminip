// 智慧能管：发电 / 用能 / 碳排 / 分析 / 设备 五个 Tab
// 三个趋势图统一卡片骨架，柱状图按 日=24 / 月=31 / 年=12 切换

const ui = require('../../utils/ui.js');

const COUNTS = { '日': 24, '月': 31, '年': 12 };
const XLABELS = {
    '日': ['01:00', '07:00', '13:00', '19:00', '24:00'],
    '月': ['1日', '8日', '15日', '22日', '31日'],
    '年': ['1月', '4月', '7月', '10月', '12月'],
};
const TIME_UNIT = { '日': '时', '月': '日', '年': '月' };

function pct(values, max) {
    return values.map((v) => Math.max(0, Math.min(100, Math.round((v / max) * 100))));
}

function series(count, seed, shape) {
    const out = [];
    for (let i = 0; i < count; i++) {
        const t = count > 1 ? i / (count - 1) : 0;
        let v;
        if (shape === 'day') {
            v = 0.12 + 0.82 * Math.exp(-Math.pow((t - 0.48) / 0.24, 2));
        } else if (shape === 'reduce') {
            v = t > 0.28 && t < 0.6 ? Math.sin(((t - 0.28) / 0.32) * Math.PI) : 0;
        } else if (shape === 'month') {
            v = 0.48 + 0.3 * Math.sin(t * Math.PI * 5 + seed) + 0.15 * Math.cos(t * Math.PI * 11 + seed);
        } else {
            v = 0.45 + 0.26 * Math.sin(t * Math.PI * 2 + seed) + 0.16 * Math.cos(t * Math.PI * 4 + seed);
        }
        v = Math.max(0, Math.min(1, v + (shape === 'reduce' ? 0 : 0.04 * Math.sin(i * 2.3 + seed))));
        out.push(v);
    }
    return out;
}

function scaleValues(values, max) {
    return values.map((v) => Math.round(v * max * 100) / 100);
}

function calcStats(values, labelPrefix, unit, timeUnit) {
    const sum = values.reduce((a, b) => a + b, 0);
    let maxI = 0;
    let minI = 0;
    for (let i = 1; i < values.length; i++) {
        if (values[i] > values[maxI]) maxI = i;
        if (values[i] < values[minI]) minI = i;
    }
    return {
        avg: { label: '平均' + labelPrefix, value: (sum / values.length).toFixed(2), unit: unit },
        max: { label: '最高' + labelPrefix, value: values[maxI].toFixed(2), unit: unit, time: (maxI + 1) + timeUnit },
        min: { label: '最低' + labelPrefix, value: values[minI].toFixed(2), unit: unit, time: (minI + 1) + timeUnit },
    };
}

function buildTrend(meta, range) {
    const count = COUNTS[range];
    let raw;
    if (range === '日' && meta.day24) {
        raw = meta.day24;
    } else if (range === '月' && meta.month31) {
        raw = meta.month31;
    } else if (range === '年' && meta.year12) {
        raw = meta.year12;
    } else {
        raw = scaleValues(series(count, meta.seed, range === '日' ? meta.shape : (range === '月' ? 'month' : 'year')), meta.yMax * 0.95);
    }
    return {
        bars: pct(raw, meta.yMax),
        stats: range === '日' && meta.dayStats ? meta.dayStats : calcStats(raw, meta.statLabel, meta.statUnit, TIME_UNIT[range]),
    };
}

// ---------- 消纳趋势图 ----------
const CA_META = {
    '电量': {
        label: '自消纳比例', value: '100', unit: '%', yLabels: ['400', '300', '200', '100', '0'],
        yMax: 400, seed: 1, shape: 'day', statLabel: '自消纳电量', statUnit: 'kWh',
        day24: scaleValues(series(24, 1, 'day'), 390),
        donut: { center: '2682.3', left: '2682.3', leftSub: '(100%)', right: '0', rightSub: '(0%)' },
        legend: '自消纳电量',
        dayStats: {
            avg: { label: '平均自消纳电量', value: '956.84', unit: 'kWh' },
            max: { label: '最高自消纳电量', value: '390', unit: 'kWh', time: '12时' },
            min: { label: '最低自消纳电量', value: '0', unit: 'kWh', time: '01时' },
        },
    },
    '收益与电费': {
        label: '今日发电收益', value: '1916.24', unit: '元', yLabels: ['2000', '1500', '1000', '500', '0'],
        yMax: 2000, seed: 2, shape: 'day', statLabel: '发电收益', statUnit: '元',
        day24: scaleValues(series(24, 2, 'day'), 1800),
        donut: { center: '1916.24', left: '1916.24', leftSub: '(100%)', right: '0', rightSub: '(0%)' },
        legend: '发电收益',
    },
    '功率': {
        label: '最大发电功率', value: '390', unit: 'kW', yLabels: ['400', '300', '200', '100', '0'],
        yMax: 400, seed: 3, shape: 'day', statLabel: '发电功率', statUnit: 'kW',
        day24: scaleValues(series(24, 3, 'day'), 390),
        donut: { center: '2682.3', left: '2682.3', leftSub: '(100%)', right: '0', rightSub: '(0%)' },
        legend: '实时发电功率',
    },
};

// ---------- 碳排趋势图 ----------
const CARBON_META = {
    '总碳排': {
        label: '总碳排', value: '13.4', unit: 'tCO₂', yUnit: 'kgCO₂',
        yLabels: ['2000', '1500', '1000', '500', '0'], yMax: 2000,
        seed: 11, shape: 'day', statLabel: '总碳排', statUnit: 'kgCO₂',
        day24: [0, 0, 0, 0, 0, 0, 0, 0, 1150, 1100, 1170, 1130, 930, 900, 880, 810, 1000, 1020, 1180, 1110, 800, 0, 0, 0],
        dayStats: {
            avg: { label: '平均总碳排', value: '956.84', unit: 'kgCO₂' },
            max: { label: '最高总碳排', value: '1.19', unit: 'tCO₂', time: '11时' },
            min: { label: '最低总碳排', value: '0', unit: 'kgCO₂', time: '14时' },
        },
    },
    '碳减排': {
        label: '碳减排', value: '524.9', unit: 'kgCO₂', yUnit: 'kgCO₂',
        yLabels: ['200', '150', '100', '50', '0'], yMax: 200,
        seed: 12, shape: 'reduce', statLabel: '碳减排', statUnit: 'kgCO₂',
        day24: [0, 0, 0, 0, 0, 0, 0, 0, 0, 18, 60, 110, 175.39, 152, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        dayStats: {
            avg: { label: '平均碳减排', value: '37.49', unit: 'kgCO₂' },
            max: { label: '最高碳减排', value: '175.39', unit: 'kgCO₂', time: '12时' },
            min: { label: '最低碳减排', value: '0', unit: 'kgCO₂', time: '01时等' },
        },
    },
    '净碳排': {
        label: '净碳排', value: '12.87', unit: 'tCO₂', yUnit: 'kgCO₂',
        yLabels: ['2000', '1500', '1000', '500', '0'], yMax: 2000,
        seed: 13, shape: 'day', statLabel: '净碳排', statUnit: 'kgCO₂',
        day24: [0, 0, 0, 0, 0, 0, 0, 0, 1130, 1080, 1150, 1110, 910, 880, 860, 790, 980, 1000, 1150, 1090, 780, 0, 0, 0],
        dayStats: {
            avg: { label: '平均净碳排', value: '919.34', unit: 'kgCO₂' },
            max: { label: '最高净碳排', value: '1.15', unit: 'tCO₂', time: '01时等' },
            min: { label: '最低净碳排', value: '0', unit: 'kgCO₂', time: '14时' },
        },
    },
};

// ---------- 用能趋势图 ----------
const USE_META = {
    '电量': {
        label: '总用电量', value: '2.24', unit: '万kWh', yUnit: 'kWh',
        yLabels: ['2000', '1500', '1000', '500', '0'], yMax: 2000,
        seed: 21, shape: 'day', statLabel: '用电量', statUnit: '', legend: '总用电量', unitNote: '单位：kWh',
        day24: [0, 0, 0, 0, 0, 0, 0, 0, 1900, 1850, 1920, 1880, 1550, 1480, 1420, 1300, 1700, 1800, 1986.6, 1850, 1380, 0, 0, 0],
        dayStats: {
            avg: { label: '平均用电量', value: '1596.86', unit: '', time: '' },
            max: { label: '最高用电量', value: '1986.6', unit: '', time: '11时' },
            min: { label: '最低用电量', value: '0', unit: '', time: '14时' },
        },
    },
    '费用': {
        label: '总电费', value: '1.19', unit: '万元', yUnit: '元',
        yLabels: ['2000', '1500', '1000', '500', '0'], yMax: 2000,
        seed: 22, shape: 'day', statLabel: '电费', statUnit: '', legend: '总电费', unitNote: '单位：元',
        day24: [0, 0, 0, 0, 0, 0, 0, 0, 700, 720, 715, 680, 600, 580, 570, 950, 1180, 1350, 1419.23, 1280, 980, 0, 0, 0],
        dayStats: {
            avg: { label: '平均电费', value: '850.71', unit: '', time: '' },
            max: { label: '最高电费', value: '1419.23', unit: '', time: '11时' },
            min: { label: '最低电费', value: '0', unit: '', time: '14时' },
        },
    },
    '功率': {
        label: '最大总用电功率', value: '2.12', unit: 'MW', yUnit: 'kW',
        yLabels: ['4000', '3000', '2000', '1000', '0'], yMax: 4000,
        seed: 23, shape: 'day', statLabel: '用电功率', statUnit: 'kW', legend: '总用电功率',
        caption: '2026年12月24日 11:30',
        day24: [1950, 2050, 1980, 1900, 2000, 1920, 1850, 1500, 1300, 1200, 1450, 1550, 1350, 1700, 1850, 2000, 2100, 1950, 1800, 1900, 2050, 2150, 1900, 1750],
    },
};

function view(meta, range, extra) {
    const built = buildTrend(meta, range);
    return Object.assign({}, meta, built, extra || {});
}

Page({
    data: {
        statusBarHeight: 20,
        activeTab: 'generation',
        date: '2026-12-24',
        dateCn: '2026年12月24日',
        month: '2026-12',
        tabs: [
            { key: 'generation', label: '发电' },
            { key: 'consumption', label: '用能' },
            { key: 'carbon', label: '碳排' },
            { key: 'analysis', label: '分析' },
            { key: 'device', label: '设备' },
        ],
        ranges: ['日', '月', '年'],
        weather: '7.9°C',
        // 消纳分析
        caTopTab: '电量',
        caTopTabs: ['电量', '收益与电费', '功率'],
        caRange: '日',
        caView: view(CA_META['电量'], '日'),
        caXLabels: XLABELS['日'],
        // 用能
        useMetric: '电量',
        useMetrics: ['电量', '费用', '功率'],
        useRange: '日',
        useView: view(USE_META['电量'], '日'),
        useXLabels: XLABELS['日'],
        // 碳排
        carbonMetric: '总碳排',
        carbonMetrics: ['总碳排', '碳减排', '净碳排'],
        carbonRange: '日',
        carbonView: view(CARBON_META['总碳排'], '日'),
        carbonXLabels: XLABELS['日'],
    },

    onLoad(options) {
        this.setData({ statusBarHeight: ui.statusBarHeight() });
        if (options && options.tab) {
            const exists = this.data.tabs.some((t) => t.key === options.tab);
            if (exists) this.setData({ activeTab: options.tab });
        }
    },

    goBack() {
        ui.navigateBack('/pages/home/home');
    },

    switchTab(e) {
        const key = e.currentTarget.dataset.key;
        if (key === this.data.activeTab) return;
        this.setData({ activeTab: key });
    },

    showDemoTip(e) {
        const name = e.currentTarget.dataset.name || '该功能';
        ui.toast(name + ' · 年会体验版演示');
    },

    openCarbonReport() {
        ui.navigateTo('/pages/energy/carbon-report/carbon-report');
    },

    openReportCenter() {
        ui.navigateTo('/pages/energy/report-center/report-center');
    },

    // ================= 消纳分析 =================
    pickCaTopTab(e) {
        const tab = e.currentTarget.dataset.tab;
        if (tab === this.data.caTopTab) return;
        this.setData({ caTopTab: tab, caView: view(CA_META[tab], this.data.caRange) });
    },

    pickCaRange(e) {
        const range = e.currentTarget.dataset.range;
        if (range === this.data.caRange) return;
        this.setData({
            caRange: range,
            caView: view(CA_META[this.data.caTopTab], range),
            caXLabels: XLABELS[range],
        });
    },

    shiftDate(delta) {
        const parts = this.data.date.split('-').map(Number);
        const d = new Date(parts[0], parts[1] - 1, parts[2] + delta);
        const p = (n) => (n < 10 ? '0' + n : '' + n);
        const date = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
        this.setData({ date: date, dateCn: d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日' });
    },

    prevCaDay() { this.shiftDate(-1); },
    nextCaDay() { this.shiftDate(1); },
    prevUseDay() { this.shiftDate(-1); },
    nextUseDay() { this.shiftDate(1); },
    prevCarbonDay() { this.shiftDate(-1); },
    nextCarbonDay() { this.shiftDate(1); },

    pickUseMetric(e) {
        const m = e.currentTarget.dataset.m;
        if (m === this.data.useMetric) return;
        this.setData({ useMetric: m, useView: view(USE_META[m], this.data.useRange) });
    },

    pickUseRange(e) {
        const range = e.currentTarget.dataset.range;
        if (range === this.data.useRange) return;
        this.setData({
            useRange: range,
            useView: view(USE_META[this.data.useMetric], range),
            useXLabels: XLABELS[range],
        });
    },

    pickCarbonMetric(e) {
        const m = e.currentTarget.dataset.m;
        if (m === this.data.carbonMetric) return;
        this.setData({ carbonMetric: m, carbonView: view(CARBON_META[m], this.data.carbonRange) });
    },

    pickCarbonRange(e) {
        const range = e.currentTarget.dataset.range;
        if (range === this.data.carbonRange) return;
        this.setData({
            carbonRange: range,
            carbonView: view(CARBON_META[this.data.carbonMetric], range),
            carbonXLabels: XLABELS[range],
        });
    },

    viewReport() {
        ui.toast('明细报表 · 年会体验版演示');
    },

    onNotify() {
        ui.toast('暂无新消息');
    },
});
