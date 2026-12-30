// 能量全景 · 监控曲线数据（竖屏内嵌与横屏详情共用）
// 左轴 kW：-1000 ~ 1500；右轴 %：0 ~ 100（储能SOC 用右轴）

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function jitter(i, a, b, c) {
    return Math.sin(i * a) * 0.55 + Math.cos(i * b) * 0.3 + Math.sin(i * c) * 0.15;
}

// 返回各曲线的真实物理量数组（soc 为百分比，其余为 kW）
function buildMonitorSeries(count) {
    const n = count || 72;
    const soc = [];
    const grid = [];
    const ess = [];
    const pv = [];
    const load = [];
    for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        // 蓝色：储能 SOC 平滑爬升到 100%
        const s = t < 0.18
            ? 50 + 8 * (t / 0.18)
            : t < 0.62
                ? 58 + 42 * Math.pow((t - 0.18) / 0.44, 1.25)
                : 100;
        soc.push(clamp(s, 0, 100));

        // 绿色：电网功率，前段 900~1200 抖动，后段跌到 300~600
        const gBase = t < 0.55 ? 1020 : t < 0.66 ? 700 : 420;
        const gJit = jitter(i, 1.7, 3.1, 5.3) * (t < 0.55 ? 130 : 160);
        grid.push(clamp(gBase + gJit, 200, 1350));

        // 紫色：储能功率，前段 -600~-800 抖动，13:15 归零
        const eBase = t < 0.64 ? -680 + 120 * Math.sin(i * 0.09) : -680 * (1 - clamp((t - 0.64) / 0.07, 0, 1));
        const eJit = t < 0.64 ? jitter(i, 2.1, 4.3, 6.7) * 110 : 0;
        ess.push(clamp(eBase + eJit, -950, 0));

        // 橙色：光伏发电功率，平稳 ~500
        pv.push(clamp(510 + 45 * Math.sin(i * 0.12) + 22 * Math.cos(i * 0.31), 400, 620));

        // 红色：总负荷功率，800~1000 抖动
        const lBase = t < 0.5 ? 900 : 820;
        load.push(clamp(lBase + jitter(i, 2.3, 4.9, 7.1) * 110, 650, 1150));
    }
    return { soc, grid, ess, pv, load };
}

const MONITOR_SERIES = [
    { key: 'soc', color: '#2f8fef', label: '储能SOC', group: 'key' },
    { key: 'grid', color: '#16a34a', label: '电网功率', group: 'key' },
    { key: 'ess', color: '#8b5cf6', label: '储能功率', group: 'ref' },
    { key: 'pv', color: '#f59e0b', label: '光伏发电功率', group: 'ref' },
    { key: 'load', color: '#f87171', label: '总负荷功率', group: 'ref' },
];

module.exports = { buildMonitorSeries, MONITOR_SERIES, clamp };
