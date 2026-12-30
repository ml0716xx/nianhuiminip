# 天工智云体验 · 年会小程序（nianhuiminip）

原生微信小程序，年会现场扫码体验用。三个业务模块：**智慧能管、智能微网、虚拟电厂**。全部为演示数据，不连后端，克隆下来用微信开发者工具打开即可运行。

## 快速开始

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)（稳定版即可）。
2. 克隆仓库：

   ```bash
   git clone git@github.com:ml0716xx/nianhuiminip.git
   ```

   没有 GitHub SSH 密钥的话用 HTTPS：`git clone https://github.com/ml0716xx/nianhuiminip.git`
3. 打开微信开发者工具 →「导入项目」→ 选择**仓库根目录**（`app.json` 所在那一层，不是上一级）。
4. AppID 选「测试号」即可。`project.config.json` 已配置 `appid: touristappid`，直接点「导入」。
5. 导入后即可预览。**不需要** `npm install`，**不需要**「构建 npm」——`miniprogram_npm/` 已随仓库提交。

> 真机预览：测试号无法真机运行。需要在 `project.config.json` 里换成你自己的 AppID，再点「预览」扫码。

## 目录结构

```
.
├── app.js / app.json / app.wxss      入口、路由表、全局样式
├── pages/
│   ├── home/                         首页：三个模块入口
│   ├── login/                        登录页（已旁路，进入即跳首页；恢复方式见 login.js 顶部注释）
│   ├── energy/                       智慧能管
│   │   ├── energy.*                  主页面（发电 / 用能 / 碳排 / 分析 / 设备）
│   │   ├── carbon-report/            能碳报告
│   │   ├── report-center/            报表中心
│   │   └── consumption-report/       消纳报表
│   ├── microgrid/                    智能微网
│   │   ├── microgrid.*               主页面（概览 / 预测 / 调度 / 收益）
│   │   ├── strategy/                 策略运行（独立页）
│   │   ├── detail/                   策略详情
│   │   ├── report/                   策略运行报告
│   │   ├── forecast-detail/          预测详情（横屏折线）
│   │   └── monitor-detail/           监控详情（横屏折线）
│   └── vpp/                          虚拟电厂（聚合资源 / 市场申报 / 过程监控 / 出清结算）
├── utils/
│   ├── ui.js                         toast / 弹窗 / 导航 / 存储 封装
│   ├── line-chart.js                 纯 WXML/WXSS 折线图（旋转线段拼接，不依赖 canvas）
│   ├── monitor-data.js               微网监控曲线数据
│   └── vpp-data.js                   虚拟电厂模拟数据与数字格式化
├── assets/images/                    图片素材
├── miniprogram_npm/                  npm 构建产物（已入库，无需再构建）
├── package.json                      依赖声明
└── project.config.json               开发者工具项目配置
```

## 模块说明

| 模块 | 首页卡片 | 页内 Tab | 子页 |
| --- | --- | --- | --- |
| 智慧能管 | 基础版 · 今日发电量 | 发电（含消纳分析、电站监测）、用能、碳排、分析、设备 | 能碳报告、报表中心、消纳报表 |
| 智能微网 | 标准版 · 今日下网电量 | 概览、预测、调度、收益 | 策略运行、策略详情、策略运行报告、预测详情、监控详情 |
| 虚拟电厂 | 聚合商 · 聚合容量 | 聚合资源、市场申报、过程监控、出清结算 | — |

## 开发约定

- **纯原生**：WXML / WXSS / JS，不使用框架、组件库，不依赖 canvas。
- **数字格式化只用 `toFixed` / `Math.round`**。不要用 `toLocaleString(locales, options)`、`Intl.NumberFormat`——部分安卓机不支持，会把浮点原样打出（例如 `8.450000000000001`）。统一走 `utils/vpp-data.js` 的 `fmtNum`。
- **rpx 布局**：设计基准 750rpx。算卡片内可用宽度要把整条边距链算进去（例如虚拟电厂卡片内宽 = 750 − 页面 48 − 卡片 48 = 654rpx）。放不下优先横向滚动，不要硬压字号。
- **折线图**：`utils/line-chart.js` 的 `buildSegments` 位置按百分比自适应，但线段长度按 `widthRpx / heightRpx` 绝对值计算。改容器尺寸必须同步改这两个参数，否则线段断裂。
- **导航栏**：所有页面 `navigationStyle: custom`，右上角预留 210rpx 避让微信胶囊。

## 关于 npm 依赖

`package.json` 声明了 `@tencent-ai/workbuddy-analytics` 和 `@tencent-ai/workbuddy-cloud-sdk`。当前版本**实际未调用**：云服务已在前一版移除，仅 `app.js` 保留 analytics 初始化，且被 `try/catch` 包裹、applicationId 为占位符。保留依赖是为了后续接云服务时不用重新接入。

`miniprogram_npm/` 已入库，克隆后不需要构建。以后改了依赖，执行「微信开发者工具 → 工具 → 构建 npm」并把 `miniprogram_npm/` 一起提交。

## 常见问题

**导入后提示找不到 app.json**
选错目录了。要选仓库根目录，即 `app.json` 所在那一层。

**页面空白**
「清缓存 → 全部清除」后重新编译。基础库版本建议 ≥ 2.30.0。

**改了代码，云二维码没变**
本地改动和线上试用版是两条线。需要在小程序预览面板点「分享 → 更新」才会同步到云端。

**想恢复登录页**
把 `pages/login/login` 移到 `app.json` 的 `pages` 第一项，并删掉 `pages/login/login.js` 里 `onLoad` 中的 `ui.reLaunch(...)`。

**想真机运行**
`project.config.json` 里的 `touristappid` 换成自己的 AppID。

## 相关

- 云端试用版：WorkBuddy 应用 `wbapp_mNcVBuTGW19QLdwORAdjJG`
