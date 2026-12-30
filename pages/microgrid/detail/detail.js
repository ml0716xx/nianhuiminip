// 策略详情（图4）：当前策略 + 时段手风琴（AI 15 分钟排程 / 天气分组策略）

const AI_QUARTERS_BASE = [
    { time: '13:15~13:30', current: false, s1: '峰谷套利', s1Val: '充电 1000kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
    { time: '13:30~13:45', current: true, s1: '峰谷套利', s1Val: '充电 1000kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
    { time: '13:45~14:00', current: false, s1: '峰谷套利', s1Val: '待机 0kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
];

const AI_QUARTERS_MORE = [
    { time: '14:00~14:15', current: false, s1: '峰谷套利', s1Val: '充电 1000kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
    { time: '14:15~14:30', current: false, s1: '峰谷套利', s1Val: '待机 0kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
    { time: '14:30~14:45', current: false, s1: '峰谷套利', s1Val: '充电 1000kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
    { time: '14:45~15:00', current: false, s1: '峰谷套利', s1Val: '充电 1000kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
    { time: '15:00~15:15', current: false, s1: '峰谷套利', s1Val: '待机 0kW', s2: '余电上网', s2Val: '允许放电偏移量 60kW' },
];

function aiSlots() {
    return [
        {
            key: 's3',
            name: '时段3',
            time: '09:00~17:00',
            active: true,
            expanded: true,
            isAi: true,
            charge: '--%',
            discharge: '--%',
            reverse: '-120kW',
        },
        {
            key: 's4',
            name: '时段4',
            time: '17:00~00:00',
            active: false,
            expanded: false,
            isAi: true,
            charge: '--%',
            discharge: '--%',
            reverse: '-120kW',
        },
    ];
}

function weatherSlots() {
    return [
        {
            key: 'w1',
            name: '时段1',
            time: '00:00~07:00',
            active: true,
            expanded: true,
            isAi: false,
            charge: '--%',
            discharge: '--%',
            reverse: '-100kW',
            rows: [
                { label: '策略1', tag: '峰谷套利', cls: '', val: '充电 600kW' },
                { label: '策略2', tag: '需量控制', cls: 'amber', val: '允许充电偏移量 600kW' },
            ],
        },
        {
            key: 'w2',
            name: '时段2',
            time: '07:00~17:00',
            active: false,
            expanded: false,
            isAi: false,
            charge: '--%',
            discharge: '--%',
            reverse: '-120kW',
            rows: [
                { label: '策略1', tag: '余电上网', cls: 'green', val: '允许放电偏移量 60kW' },
                { label: '策略2', tag: '峰谷套利', cls: '', val: '待机 0kW' },
            ],
        },
        {
            key: 'w3',
            name: '时段3',
            time: '17:00~00:00',
            active: false,
            expanded: false,
            isAi: false,
            charge: '--%',
            discharge: '--%',
            reverse: '-120kW',
            rows: [
                { label: '策略1', tag: '峰谷套利', cls: '', val: '放电 600kW' },
                { label: '策略2', tag: '需量控制', cls: 'amber', val: '允许充电偏移量 450kW' },
            ],
        },
    ];
}

Page({
    data: {
        mode: 'ai',
        typeName: 'AI排程',
        enabled: true,
        slots: [],
        allQuarters: AI_QUARTERS_BASE.concat(AI_QUARTERS_MORE),
        visibleQuarters: AI_QUARTERS_BASE,
        showAll: false,
    },

    onLoad(options) {
        options = options || {};
        if (options.type === 'weather') {
            const name = options.name ? decodeURIComponent(options.name) : '天气分组策略';
            this.setData({
                mode: 'weather',
                typeName: name,
                slots: weatherSlots(),
            });
            return;
        }
        this.setData({
            mode: 'ai',
            typeName: 'AI排程',
            slots: aiSlots(),
            visibleQuarters: this.data.allQuarters.slice(0, 3),
            showAll: false,
        });
    },

    toggleEnabled() {
        this.setData({ enabled: !this.data.enabled });
    },

    tapSlot(e) {
        const idx = e.currentTarget.dataset.idx;
        const slots = this.data.slots.map((s, i) => {
            const next = Object.assign({}, s);
            if (i === idx) {
                next.expanded = !s.expanded;
                if (!s.expanded) next.active = true;
            } else {
                next.active = false;
                next.expanded = false;
            }
            return next;
        });
        this.setData({ slots: slots });
    },

    pickQuarter(e) {
        const idx = e.currentTarget.dataset.q;
        const list = this.data.visibleQuarters.map((q, i) => {
            const next = Object.assign({}, q);
            next.current = i === idx;
            return next;
        });
        this.setData({ visibleQuarters: list });
    },

    toggleAllQuarters() {
        const showAll = !this.data.showAll;
        this.setData({
            showAll: showAll,
            visibleQuarters: showAll ? this.data.allQuarters : this.data.allQuarters.slice(0, 3),
        });
    },
});
