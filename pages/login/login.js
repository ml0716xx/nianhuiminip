// 登录页（图1）：当前已旁路，任何入口进入都直接跳首页；
// 需要恢复登录页时：把本页移到 app.json pages 第一项，并删除下方 onLoad 中的 reLaunch

const ui = require('../../utils/ui.js');

const AGREEMENTS = {
    user: {
        title: '用户协议',
        body: '本页面为天工智云年会体验版本。登录仅用于现场扫码体验智慧能管与智能微网演示内容，不涉及真实账号开通与个人信息采集。',
    },
    privacy: {
        title: '隐私政策',
        body: '体验版本不会上传或存储您的手机号与验证码，页面数据均为演示数据，仅用于现场产品展示。',
    },
};

Page({
    data: {
        phone: '',
        code: '',
        agreed: false,
        canLogin: true,
        countdown: 0,
        loading: false,
        agreementShow: false,
        agreementTitle: '',
        agreementBody: '',
    },

    onLoad() {
        ui.reLaunch('/pages/home/home');
    },

    onUnload() {
        if (this.timer) clearInterval(this.timer);
    },

    onPhoneInput(e) {
        this.setData({ phone: e.detail.value });
    },

    onCodeInput(e) {
        this.setData({ code: e.detail.value });
    },

    toggleAgree() {
        this.setData({ agreed: !this.data.agreed });
    },

    getCode() {
        ui.toast('年会体验版无需验证码，直接点击登录即可');
    },

    login() {
        this.enter();
    },

    quickVerify() {
        this.enter();
    },

    enter() {
        if (this.data.loading) return;
        this.setData({ loading: true });
        ui.reLaunch('/pages/home/home');
        setTimeout(() => {
            this.setData({ loading: false });
        }, 800);
    },

    openAgreement(e) {
        const type = e.currentTarget.dataset.type;
        const item = AGREEMENTS[type] || AGREEMENTS.user;
        this.setData({
            agreementShow: true,
            agreementTitle: item.title,
            agreementBody: item.body,
        });
    },

    closeAgreement() {
        this.setData({ agreementShow: false });
    },

    openApply() {
        ui.toast('年会体验版：点击登录即可体验全部模块');
    },

    noop() {},
});
