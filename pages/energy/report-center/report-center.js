const ui = require('../../../utils/ui.js');

Page({
    data: { statusBarHeight: 20 },

    onLoad() {
        this.setData({ statusBarHeight: ui.statusBarHeight() });
    },

    goBack() {
        ui.navigateBack('/pages/energy/energy');
    },

    openConsumptionReport() {
        ui.navigateTo('/pages/energy/consumption-report/consumption-report');
    },
});
