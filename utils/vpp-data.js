// 虚拟电厂模拟数据：按参考页面生成器 1:1 复刻
const RESOURCE_TYPES = ['光伏', '储能', '空调', '充电桩', '产线负荷'];

const RESOURCE_META = {
    '光伏': { icon: '光', tone: 'amber' },
    '储能': { icon: '储', tone: 'green' },
    '空调': { icon: '空', tone: 'blue' },
    '充电桩': { icon: '充', tone: 'purple' },
    '产线负荷': { icon: '产', tone: 'gray' },
};

const INITIAL_RESOURCES = [
    { id: 'PV-001', name: '东区屋顶光伏', kind: '光伏', site: '滨江产业园 · 东区', capacity: 3.2, online: true },
    { id: 'ES-002', name: '园区工商业储能', kind: '储能', site: '滨江产业园 · 能源站', capacity: 2.5, online: true },
    { id: 'AC-003', name: '综合楼中央空调', kind: '空调', site: '滨江产业园 · 综合楼', capacity: 1.2, online: true },
    { id: 'EV-004', name: '西区快充站', kind: '充电桩', site: '滨江产业园 · 西区', capacity: 0.75, online: true },
    { id: 'PL-005', name: '智能制造一号产线', kind: '产线负荷', site: '滨江产业园 · 一号厂房', capacity: 0.8, online: false },
];

const MARKETS = [
    { name: '需求响应', title: '园区晚高峰削峰响应', slot: '17:00–19:00', rate: 850, hours: 2, offset: 1, limit: 1.5 },
    { name: '调峰', title: '午间调峰能力征集', slot: '12:00–14:00', rate: 680, hours: 2, offset: 2, limit: 1.2 },
];

function pad(n) {
    return n < 10 ? '0' + n : '' + n;
}

function fmtDate(delta) {
    const d = new Date();
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function fmtOffsetDate(delta) {
    const d = new Date();
    d.setDate(d.getDate() + delta);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

function fmt2(v) {
    return Number(v).toFixed(2);
}

function fmtNum(v) {
    return fmt2(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// 近 7 天（含今日）与近 15 天（含今日）
const CLEAR_DATES = Array.from({ length: 7 }, (_, i) => fmtDate(-i));
const SETTLE_DATES = Array.from({ length: 15 }, (_, i) => fmtDate(-i));

// 出清明细：7天 × 3市场 × 2时段
function buildClearingRows() {
    const rows = [];
    for (let t = 0; t < CLEAR_DATES.length; t++) {
        for (let r = 0; r < MARKETS.length; r++) {
            const m = MARKETS[r];
            const parts = m.slot.split('–');
            const start = Number(parts[0].slice(0, 2));
            const end = Number(parts[1].slice(0, 2));
            for (let a = 0; a < end - start; a++) {
                const s = (t * 7 + r * 3 + a * 5) % 10;
                const declared = +(m.limit * (0.75 + s * 0.025)).toFixed(2);
                const cleared = s === 9 ? 0 : +(declared * (0.7 + (s % 4) * 0.1)).toFixed(2);
                const price = Math.round(m.rate * (0.9 + (s % 5) * 0.04));
                rows.push({
                    date: CLEAR_DATES[t],
                    market: m.name,
                    slot: pad(start + a) + ':00–' + pad(start + a + 1) + ':00',
                    declared: declared,
                    cleared: cleared,
                    price: price,
                    revenue: +(cleared * price).toFixed(2),
                    status: cleared === 0 ? '未中标' : cleared < declared ? '部分出清' : '全额出清',
                });
            }
        }
    }
    return rows;
}

const CLEARING_ROWS = buildClearingRows();

// 分钟级曲线：把关键点线性插值到 1 分钟粒度，并叠加微小确定性抖动
function minuteCurve(keyframes, count) {
    const n = count || 151;
    const out = [];
    const segs = keyframes.length - 1;
    for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * segs;
        const k = Math.min(segs - 1, Math.floor(x));
        const t = x - k;
        const base = keyframes[k] + (keyframes[k + 1] - keyframes[k]) * t;
        const jitter = Math.sin(i * 1.73) * 0.006 + Math.cos(i * 0.91) * 0.004;
        out.push(Math.max(0, +(base + jitter).toFixed(4)));
    }
    return out;
}

// 过程监控：按日期与市场生成关键点、响应达成率、偏差预警与设备状态
function buildMonitor(resources, date, marketIdx) {
    const dIdx = CLEAR_DATES.indexOf(date);
    const m = MARKETS[marketIdx] || MARKETS[0];
    const list = resources.map((r) => ({
        id: r.id,
        name: r.name,
        kind: r.kind,
        site: r.site,
        capacity: r.capacity,
        online: r.online && !(dIdx > 0 && (dIdx % 2 === 0 ? r.id === 'EV-004' : r.id === 'AC-003')),
    }));
    const online = list.filter((r) => r.online);
    const power = online.reduce((sum, r) => sum + r.capacity, 0) * (0.64 - dIdx * 0.018);
    const pv = online.filter((r) => r.kind === '光伏').reduce((sum, r) => sum + r.capacity, 0) * (0.7 - dIdx * 0.03);
    const soc = online.some((r) => r.kind === '储能') ? String(72 - dIdx * 3) : '—';
    const dev = [10 + dIdx * 2 + marketIdx, 0, 5 + dIdx, 5];
    const peak = Math.round(m.limit * 83) + dIdx * 4;
    const target = [0].concat(dev.map(() => peak / 100)).concat([0]);
    const actual = [0].concat(dev.map((v) => (peak - v) / 100)).concat([0]);
    const rate = Math.round((1 - dev.reduce((s, v) => s + v, 0) / (peak * dev.length)) * 100);
    const startMin = Number(m.slot.slice(0, 2)) * 60;
    const stepMin = m.hours * 15;
    const labels = Array.from({ length: 6 }, (_, i) => {
        const v = startMin + (i - 1) * stepMin;
        return pad(Math.floor(v / 60)) + ':' + pad(v % 60);
    });
    const totalMin = labels.length === 6 ? 150 : (m.hours + 0.5) * 60;
    return {
        valid: dIdx >= 0,
        powerLabel: dIdx === 0 ? '实时功率' : '历史功率',
        power: fmtNum(Math.max(0, power)),
        pv: fmtNum(Math.max(0, pv)),
        soc: soc,
        rate: rate,
        warn: labels[1] + ' 实际调节低于目标 ' + fmt2(dev[0] / 100) + ' MW，' + labels[2] + ' 达到目标。',
        onlineCount: online.length,
        offlineCount: list.length - online.length,
        devices: list,
        labels: labels,
        target: minuteCurve(target, 151),
        actual: minuteCurve(actual, 151),
        yMax: Math.max(2, Math.ceil(Math.max.apply(null, target.concat(actual)))),
    };
}

// 出清结算：按日期与市场生成汇总、基线对比曲线与账单；今日为预测值
function buildSettlement(date, marketIdx) {
    const k = SETTLE_DATES.indexOf(date);
    const isForecast = k === 0;
    const m = MARKETS[marketIdx] || MARKETS[0];
    const j = (k * 3 + marketIdx * 7) % 11;
    const base = 4.8 + j * 0.1 + marketIdx * 0.15;
    let item = {
        name: m.title,
        baseline: base,
        actual: base - m.limit * (0.6 + (j % 4) * 0.08),
        deduction: (j % 5) * 10,
        share: 0.85,
    };
    if (k === 2 && marketIdx === 0) item = { name: '园区晚峰需求响应', baseline: 5.6, actual: 4.4, deduction: 40, share: 0.85 };
    if (k === 9 && marketIdx === 1) item = { name: '园区午间调峰响应', baseline: 5.2, actual: 4.3, deduction: 20, share: 0.85 };
    const startMin = Number(m.slot.slice(0, 2)) * 60;
    const stepMin = m.hours * 15;
    const labels = Array.from({ length: 6 }, (_, i) => {
        const v = startMin + (i - 1) * stepMin;
        return pad(Math.floor(v / 60)) + ':' + pad(v % 60);
    });
    const compensation = +((item.baseline - item.actual) * m.hours * m.rate).toFixed(2);
    const income = +((compensation - item.deduction) * item.share).toFixed(2);
    const target = [item.baseline - 0.2, item.baseline, item.baseline, item.baseline + 0.1, item.baseline - 0.1, item.baseline];
    const actual = [item.baseline - 0.2, item.actual + 0.1, item.actual - 0.05, item.actual - 0.05, item.actual, item.baseline - 0.1];
    return {
        name: item.name,
        market: m.name,
        rate: m.rate,
        baseline: item.baseline,
        actual: item.actual,
        deduction: item.deduction,
        share: item.share,
        compensation: compensation,
        income: income,
        isForecast: isForecast,
        billBadge: isForecast ? '预测' : '已结算',
        incomeLabel: isForecast ? '预计结算收益' : '企业结算收益',
        curveActualLabel: isForecast ? '预测负荷' : '实际负荷',
        billTotalLabel: isForecast ? '预计结算收益' : '实际结算收益',
        labels: labels,
        target: minuteCurve(target, 151),
        actual: minuteCurve(actual, 151),
        yMax: Math.ceil(Math.max.apply(null, target.concat(actual))),
        avgText: '平均基线 ' + fmtNum(item.baseline) + ' MW · 响应期间平均' + (isForecast ? '预测' : '实际') + '负荷 ' + fmtNum(item.actual) + ' MW',
    };
}

module.exports = {
    RESOURCE_TYPES: RESOURCE_TYPES,
    RESOURCE_META: RESOURCE_META,
    INITIAL_RESOURCES: INITIAL_RESOURCES,
    MARKETS: MARKETS,
    CLEAR_DATES: CLEAR_DATES,
    SETTLE_DATES: SETTLE_DATES,
    CLEARING_ROWS: CLEARING_ROWS,
    fmt2: fmt2,
    fmtNum: fmtNum,
    fmtOffsetDate: fmtOffsetDate,
    minuteCurve: minuteCurve,
    buildMonitor: buildMonitor,
    buildSettlement: buildSettlement,
};
