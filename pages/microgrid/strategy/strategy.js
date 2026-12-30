// 策略（图3）：站点 + 日期 + AI排程/天气分组 时段列表；查看详情进入策略详情（图4）

const ui = require('../../../utils/ui.js');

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

Page({
    data: {
        siteName: '天合富家',
        date: '2026-12-22',
        aiEnabled: true,
        aiRows: AI_ROWS,
        groups: [
            { id: 'g1', name: '1月2月12月晴', enabled: false, rows: WEATHER_ROWS },
        ],
    },

    toggleAi() {
        this.setData({ aiEnabled: !this.data.aiEnabled });
    },

    toggleGroup(e) {
        const idx = e.currentTarget.dataset.idx;
        const key = 'groups[' + idx + '].enabled';
        this.setData({ [key]: !this.data.groups[idx].enabled });
    },

    changeDate() {
        const dates = ['2026-12-22', '2026-12-21', '2026-12-20', '2026-12-19'];
        ui.actionSheet(dates, (idx) => {
            this.setData({ date: dates[idx] });
        });
    },

    viewAiDetail() {
        ui.navigateTo('/pages/microgrid/detail/detail?type=ai');
    },

    openRow(e) {
        const slot = e.currentTarget.dataset.slot;
        ui.navigateTo('/pages/microgrid/detail/detail?type=ai&slot=' + slot);
    },

    openGroupRow(e) {
        const idx = e.currentTarget.dataset.idx;
        const name = e.currentTarget.dataset.name;
        ui.navigateTo('/pages/microgrid/detail/detail?type=weather&slot=' + idx + '&name=' + encodeURIComponent(name));
    },

    viewGroupDetail(e) {
        const idx = e.currentTarget.dataset.idx;
        const name = this.data.groups[idx].name;
        ui.navigateTo('/pages/microgrid/detail/detail?type=weather&name=' + encodeURIComponent(name));
    },
});
