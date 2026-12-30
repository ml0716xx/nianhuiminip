// 首页（图2）：保留天工智云标题栏，仅展示智慧能管、智能微网两个模块入口

const ui = require('../../utils/ui.js');

Page({
    data: {
        statusBarHeight: 20,
    },

    onLoad() {
        this.setData({ statusBarHeight: ui.statusBarHeight() });
    },

    goEnergy() {
        ui.navigateTo('/pages/energy/energy');
    },

    goMicrogrid() {
        ui.navigateTo('/pages/microgrid/microgrid');
    },
    goVpp() {
        ui.navigateTo('/pages/vpp/vpp');
    },

    openNotification() {
        ui.toast('暂无新消息');
    },
});
