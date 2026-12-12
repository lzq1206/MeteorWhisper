# MeteorWhisper

**MeteorWhisper** 是一款面向天文观测者的流星雨实际可见流量与全天鱼眼模拟工具（纯静态零外网依赖内核，国内普通网络及野外断网环境均可直连运行）。

## 核心特性
- **物理模型**：Bortle/SQM 光污染星数反推（Yale 亮星表）、Krisciunas & Schaefer (1991) 月光散射、辐射点高度衰减、地球向点昼夜追击效应、Poynting–Robertson 质量分选动态亮度分布。
- **24 小时 & 极大前后一周连续视图**：六段天光背景色（白天/民用/航海/天文昏影/月光/纯黑夜）、四因子缩减占比统计、一键搜索「周边100km光污染最小地点」、内置离线矢量地图与地名检索。
- **日本流星电波雷达实测叠加**：通过同源 `data/japan_radar_live.json` 在极大前后一周图叠加日本 RMOB 实时逐时电波回波（支持原始回波 / 估算 ZHRr 切换与手动导入 RMOB `.TXT`）。

## GitHub Pages 部署与日本雷达自动同步
1. 解压本压缩包并推送至 GitHub 仓库（如 `MeteorWhisper`），在仓库 **Settings → Pages** 中启用 `main` 分支根目录部署。
2. 在仓库 **Settings → Actions → General → Workflow permissions** 中开启 **Read and write permissions**。
3. 在 **Actions** 页面手动运行一次 `Sync Japan RMOB Meteor Radar`，之后每小时自动同步日本 RMOB 站点最新实测数据至 `data/japan_radar_live.json`，前端同源直读，无任何第三方跨域或外网阻塞。
