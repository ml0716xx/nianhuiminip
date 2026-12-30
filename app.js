try {
  require('@tencent-ai/workbuddy-analytics').init({ applicationId: '__WORKBUDDY_APPLICATION_ID__' });
} catch (_) {}

App({
  globalData: {
    appName: '天工智云',
    stationName: '天合富家',
  },

  onLaunch() {
    try {
      wx.setStorageSync('stationName', this.globalData.stationName);
    } catch (e) {
      // 预览环境存储不可用时使用默认站点
    }
  },
});
