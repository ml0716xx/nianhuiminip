const ui = require('../../../utils/ui.js');

const MONTHS = ['11', '10', '09', '08', '07', '06', '05', '04', '03', '02', '01'];

Page({
    data: {
        statusBarHeight: 20,
        station: '天合富家',
        year: '2026年',
        group: '基础版',
        reports: [],
    },

    onLoad() {
        this.setData({
            statusBarHeight: ui.statusBarHeight(),
            reports: MONTHS.map((m) => ({
                month: m,
                title: '2026年' + m + '月能碳月报-基础版',
            })),
        });
    },

    goBack() {
        ui.navigateBack('/pages/energy/energy');
    },

    pickStation() {
        ui.toast('当前对象：天合富家');
    },

    pickYear() {
        const years = ['2026年', '2025年', '2024年'];
        ui.actionSheet(years, (idx) => {
            const year = years[idx];
            this.setData({
                year: year,
                reports: MONTHS.map((m) => ({
                    month: m,
                    title: year + m + '月能碳月报-基础版',
                })),
            });
        });
    },

    openReport(e) {
        ui.toast('正在查看：' + (e.currentTarget.dataset.title || '能碳月报'));
    },

    shareReport(e) {
        ui.toast('已生成分享链接：' + (e.currentTarget.dataset.title || '能碳月报'));
    },
});
