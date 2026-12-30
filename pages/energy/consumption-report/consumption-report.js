const ui = require('../../../utils/ui.js');

const TYPES = ['电量', '收益与电费', '度电电价', '分时电量', '分时收益与电费'];
const PERIODS = ['日', '月', '年', '总'];

Page({
    data: {
        statusBarHeight: 20,
        station: '天合富家',
        types: TYPES,
        periods: PERIODS,
        reportType: '电量',
        period: '月',
        interval: '1日',
        scope: '本月',
        startDate: '2026-12-01',
        endDate: '2026-12-24',
    },

    onLoad() {
        this.setData({ statusBarHeight: ui.statusBarHeight() });
    },

    goBack() {
        ui.navigateBack('/pages/energy/report-center/report-center');
    },

    pickStation() {
        ui.toast('当前对象：天合富家');
    },

    pickType(e) {
        this.setData({ reportType: e.currentTarget.dataset.type });
    },

    pickPeriod(e) {
        const p = e.currentTarget.dataset.period;
        const interval = { '日': '1日', '月': '1月', '年': '1年', '总': '全部' }[p] || '1日';
        this.setData({ period: p, interval: interval });
    },

    pickScope(e) {
        const s = e.currentTarget.dataset.scope;
        this.setData({
            scope: s,
            startDate: s === '本月' ? '2026-12-01' : '2026-11-01',
            endDate: s === '本月' ? '2026-12-24' : '2026-11-30',
        });
    },

    previewHeader() {
        ui.toast('报表表头：日期 / 发电量 / 自消纳电量 / 上网电量');
    },

    generate() {
        ui.modal({
            title: '生成报表',
            content: '已按「' + this.data.reportType + ' · ' + this.data.period + ' · ' + this.data.scope + '」生成消纳报表（演示数据）',
            showCancel: false,
            confirmText: '知道了',
        });
    },
});
