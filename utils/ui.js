// 预览环境 API 兼容层：wx.* 的弹层 / 路由 API 在预览里可能不存在，
// 统一包一层「存在才调用」，保证主流程（跳转、切页）不因弹层缺失而中断。

function has(name) {
    return typeof wx !== 'undefined' && typeof wx[name] === 'function';
}

function toast(title) {
    if (has('showToast')) {
        wx.showToast({ title: title, icon: 'none', duration: 1800 });
    }
}

function modal(opts) {
    if (has('showModal')) {
        wx.showModal(opts);
    }
}

function actionSheet(itemList, onTap) {
    if (has('showActionSheet')) {
        wx.showActionSheet({
            itemList: itemList,
            success: function (res) {
                onTap(res.tapIndex);
            },
        });
    }
}

function statusBarHeight() {
    try {
        if (has('getWindowInfo')) {
            return wx.getWindowInfo().statusBarHeight || 20;
        }
        if (has('getSystemInfoSync')) {
            return wx.getSystemInfoSync().statusBarHeight || 20;
        }
    } catch (e) {
        // 取不到状态栏高度时用默认值
    }
    return 20;
}

function go(method, url) {
    if (!has(method)) {
        toast('当前环境不支持页面跳转');
        return;
    }
    wx[method]({
        url: url,
        fail: function (err) {
            toast('页面暂未开放');
            console.error('[route]', method, url, err && err.errMsg);
        },
    });
}

function navigateTo(url) {
    go('navigateTo', url);
}

function redirectTo(url) {
    go('redirectTo', url);
}

function reLaunch(url) {
    go('reLaunch', url);
}

function navigateBack(fallbackUrl) {
    if (has('navigateBack')) {
        wx.navigateBack({
            delta: 1,
            fail: function () {
                if (fallbackUrl) reLaunch(fallbackUrl);
            },
        });
        return;
    }
    if (fallbackUrl) reLaunch(fallbackUrl);
}

function getStorage(key, fallback) {
    try {
        const v = wx.getStorageSync(key);
        return v === '' || v === undefined || v === null ? fallback : v;
    } catch (e) {
        return fallback;
    }
}

function setStorage(key, value) {
    try {
        wx.setStorageSync(key, value);
    } catch (e) {
        // 忽略存储失败
    }
}

module.exports = {
    toast: toast,
    modal: modal,
    actionSheet: actionSheet,
    statusBarHeight: statusBarHeight,
    navigateTo: navigateTo,
    redirectTo: redirectTo,
    reLaunch: reLaunch,
    navigateBack: navigateBack,
    getStorage: getStorage,
    setStorage: setStorage,
};
