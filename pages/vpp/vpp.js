// 虚拟电厂：完整复刻参考页面交互、下拉选项与模拟数据
const ui = require('../../utils/ui.js');
const lc = require('../../utils/line-chart.js');
const V = require('../../utils/vpp-data.js');

const PLOT_W = 602; // 750 - body48 - card48 - yaxis40 - gap10 - border2

function decorate(list) {
    return list.map((r) => {
        const meta = V.RESOURCE_META[r.kind] || V.RESOURCE_META['光伏'];
        return Object.assign({}, r, { icon: meta.icon, tone: meta.tone, capText: V.fmtNum(r.capacity) + ' MW' });
    });
}

function toPct(vals, max) {
    return vals.map((v) => Math.max(0, Math.min(100, Math.round((v / max) * 100))));
}

function lineOpt(max) {
    return { yMin: 0, yMax: max, widthRpx: PLOT_W, heightRpx: 220 };
}

Page({
    data: {
        statusBarHeight: 20,
        activeTab: 'resource',
        tabs: [
            { key: 'resource', label: '聚合资源' },
            { key: 'market', label: '市场申报' },
            { key: 'monitor', label: '过程监控' },
            { key: 'settle', label: '出清结算' },
        ],
        enterprise: '滨江智慧能源',
        enterpriseDisplay: '天合富家虚拟电厂',
        orgName: '',
        noticeRead: false,
        toast: '',
        dialog: null,

        // 资源
        resourceTypes: ['全部'].concat(V.RESOURCE_TYPES),
        addTypes: V.RESOURCE_TYPES,
        resourceFilter: '全部',
        resources: decorate(V.INITIAL_RESOURCES),
        filteredResources: [],
        resourceCount: 5,
        totalCapacity: '8.45',

        // 市场申报
        marketTypes: ['全部市场'].concat(V.MARKETS.map((m) => m.name)),
        marketTypeIdx: 0,
        marketDates: V.CLEAR_DATES,
        marketDate: V.CLEAR_DATES[0],
        marketDateIdx: 0,
        marketRows: [],
        marketDeclared: '0.00',
        marketCleared: '0.00',
        marketRevenue: '0.00',
        marketCount: 0,
        marketRate: 0,

        // 过程监控
        monitorTypes: V.MARKETS.map((m) => m.name),
        monitorMarketIdx: 0,
        monitorDate: V.CLEAR_DATES[0],
        monitorDateIdx: 0,
        monitor: null,

        // 出清结算
        settleTypes: V.MARKETS.map((m) => m.name),
        settleMarketIdx: 0,
        settleDates: V.SETTLE_DATES,
        settleDate: V.SETTLE_DATES[2],
        settleDateIdx: 2,
        settle: null,

        // 表单
        addName: '',
        addSite: '',
        addKindIdx: 0,
        addCapacity: '',
        offerCap: '',
        offerLimit: '0.00',
        offerEstimate: '0.00',
        orgName: '',
        dialogResource: null,
    },

    onLoad() {
        this._toastTimer = null;
        this.setData({ statusBarHeight: ui.statusBarHeight() });
        this.recompute();
    },

    onUnload() {
        if (this._toastTimer) clearTimeout(this._toastTimer);
    },

    showToast(msg) {
        const self = this;
        this.setData({ toast: msg });
        if (this._toastTimer) clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => self.setData({ toast: '' }), 2800);
    },

    recompute() {
        const d = this.data;
        const resources = decorate(d.resources);
        const filtered = resources.filter((r) => d.resourceFilter === '全部' || r.kind === d.resourceFilter);
        const total = resources.reduce((s, r) => s + r.capacity, 0);

        // 出清明细
        const market = d.marketTypes[d.marketTypeIdx];
        const rows = V.CLEARING_ROWS.filter((r) => r.date === d.marketDate && (market === '全部市场' || r.market === market));
        const declared = rows.reduce((s, r) => s + r.declared, 0);
        const cleared = rows.reduce((s, r) => s + r.cleared, 0);
        const revenue = rows.reduce((s, r) => s + r.revenue, 0);

        // 过程监控
        const mon = V.buildMonitor(d.resources, d.monitorDate, d.monitorMarketIdx);
        const monOpt = lineOpt(mon.yMax);

        // 出清结算
        const stl = V.buildSettlement(d.settleDate, d.settleMarketIdx);
        const stlOpt = lineOpt(stl.yMax);

        this.setData({
            resources: resources,
            filteredResources: filtered,
            resourceCount: resources.length,
            totalCapacity: V.fmtNum(total),
            marketRows: rows,
            marketDeclared: V.fmtNum(declared),
            marketCleared: V.fmtNum(cleared),
            marketRevenue: V.fmtNum(revenue),
            marketCount: rows.length,
            marketRate: declared > 0 ? Math.round((cleared / declared) * 100) : 0,
            monitor: Object.assign({}, mon, {
                targetLine: lc.buildSegments(mon.target, monOpt).filter((_, i) => i % 2 === 0),
                actualLine: lc.buildSegments(mon.actual, monOpt),
                actualArea: toPct(mon.actual, mon.yMax),
            }),
            settle: Object.assign({}, stl, {
                targetLine: lc.buildSegments(stl.target, stlOpt).filter((_, i) => i % 2 === 0),
                actualLine: lc.buildSegments(stl.actual, stlOpt),
                actualArea: toPct(stl.actual, stl.yMax),
                compensationText: V.fmtNum(stl.compensation),
                incomeText: V.fmtNum(stl.income),
                deductionText: V.fmtNum(stl.deduction),
                rateText: V.fmtNum(stl.rate),
                shareText: Math.round(stl.share * 100) + '% / ' + Math.round((1 - stl.share) * 100) + '%',
            }),
        });
    },

    goBack() {
        ui.navigateBack('/pages/home/home');
    },

    switchTab(e) {
        const key = e.currentTarget.dataset.key;
        if (key === this.data.activeTab) return;
        this.setData({ activeTab: key });
    },

    pickResourceFilter(e) {
        this.setData({ resourceFilter: e.currentTarget.dataset.filter }, () => this.recompute());
    },

    pickMarketType(e) {
        this.setData({ marketTypeIdx: Number(e.detail.value) }, () => this.recompute());
    },

    pickMarketDate(e) {
        const idx = Number(e.detail.value);
        this.setData({ marketDate: this.data.marketDates[idx], marketDateIdx: idx }, () => this.recompute());
    },

    pickMonitorDate(e) {
        const idx = Number(e.detail.value);
        this.setData({ monitorDate: this.data.marketDates[idx], monitorDateIdx: idx }, () => this.recompute());
    },

    pickMonitorMarket(e) {
        this.setData({ monitorMarketIdx: Number(e.detail.value) }, () => this.recompute());
    },

    pickSettleDate(e) {
        const idx = Number(e.detail.value);
        this.setData({ settleDate: this.data.settleDates[idx], settleDateIdx: idx }, () => this.recompute());
    },

    pickSettleMarket(e) {
        this.setData({ settleMarketIdx: Number(e.detail.value) }, () => this.recompute());
    },

    // 弹窗
    openDialog(e) {
        const type = e.currentTarget.dataset.type;
        const patch = { dialog: { type: type } };
        if (type === 'org') patch.orgName = this.data.enterprise;
        if (type === 'add') {
            patch.addName = '';
            patch.addSite = '';
            patch.addCapacity = '';
            patch.addKindIdx = Math.max(0, V.RESOURCE_TYPES.indexOf(this.data.resourceFilter));
        }
        if (type === 'resource') {
            const id = e.currentTarget.dataset.id;
            patch.dialogResource = this.data.resources.find((r) => r.id === id) || null;
        }
        if (type === 'offer') {
            const idx = Number(e.currentTarget.dataset.index || 0);
            const m = V.MARKETS[idx];
            const onlineCap = this.data.resources.filter((r) => r.online).reduce((s, r) => s + r.capacity, 0);
            const limit = +Math.min(m.limit, onlineCap).toFixed(2);
            patch.dialog = { type: 'offer', index: idx };
            patch.offerLimit = V.fmtNum(limit);
            patch.offerCap = V.fmtNum(limit);
            patch.offerEstimate = V.fmtNum(limit * m.hours * m.rate);
        }
        this.setData(patch);
    },

    closeDialog() {
        this.setData({ dialog: null });
    },

    noop() {},

    openNotifications() {
        this.setData({ noticeRead: true, dialog: { type: 'notifications' } });
    },

    goOffer(e) {
        const idx = Number(e.currentTarget.dataset.index || 0);
        this.setData({ activeTab: 'market', marketTypeIdx: idx + 1, dialog: null }, () => {
            this.recompute();
            this.openDialog({ currentTarget: { dataset: { type: 'offer', index: idx } } });
        });
    },

    onAddInput(e) {
        const k = e.currentTarget.dataset.k;
        this.setData({ ['add' + k]: e.detail.value });
    },

    onAddKind(e) {
        this.setData({ addKindIdx: Number(e.detail.value) });
    },

    saveAddResource() {
        const d = this.data;
        const name = String(d.addName || '').trim();
        const site = String(d.addSite || '').trim();
        const cap = Number(d.addCapacity);
        if (!name || !site || !(cap > 0)) {
            this.showToast('请填写有效的资源名称和站点');
            return;
        }
        const kind = V.RESOURCE_TYPES[d.addKindIdx];
        const item = {
            id: 'RES-' + String(d.resources.length + 1).padStart(3, '0'),
            name: name,
            site: site,
            kind: kind,
            capacity: cap,
            online: false,
        };
        this.setData({
            resources: d.resources.concat([item]),
            resourceFilter: '全部',
            dialog: null,
        }, () => {
            this.recompute();
            this.showToast('资源已建档，等待设备接入');
        });
    },

    onOrgInput(e) {
        this.setData({ orgName: e.detail.value });
    },

    saveOrg() {
        const name = String(this.data.orgName || '').trim();
        if (!name) return;
        this.setData({ enterprise: name, enterpriseDisplay: name, dialog: null });
        this.showToast('企业信息已更新（演示）');
    },

    onOfferInput(e) {
        const v = e.detail.value;
        const m = V.MARKETS[this.data.dialog.index];
        this.setData({
            offerCap: v,
            offerEstimate: V.fmtNum(Math.min(Number(this.data.offerLimit), Math.max(0, Number(v) || 0)) * m.hours * m.rate),
        });
    },

    confirmOffer() {
        const d = this.data;
        const cap = Number(d.offerCap);
        if (!(cap > 0) || cap > Number(d.offerLimit)) {
            this.showToast('请输入不超过可申报上限的容量');
            return;
        }
        this.setData({ dialog: null });
        this.showToast('可调能力申报已保存（演示）');
    },

    downloadExcel() {
        this.showToast('已下载：申报出清结果-' + this.data.marketTypes[this.data.marketTypeIdx] + '-' + this.data.marketDate + '.xlsx');
    },

    downloadBill() {
        const s = this.data.settle;
        const prefix = s.isForecast ? '预测账单' : '结算账单';
        this.showToast('已下载：' + prefix + '-' + s.market + '-' + this.data.settleDate + '.csv');
    },
});
