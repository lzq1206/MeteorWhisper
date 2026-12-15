# MeteorWhisper

**MeteorWhisper** 是一款面向天文观测者的流星雨实际可见流量与全天鱼眼模拟工具。

## 核心特性
- **物理模型**：Bortle/SQM 光污染星数反推（Yale 亮星表）、Krisciunas & Schaefer (1991) 月光散射、辐射点高度衰减、地球向点昼夜追击效应、分流星雨的亮度分布与质量分选经验模型。
- **24 小时 & 极大前后一周连续视图**：六段天光背景色（白天/民用/航海/天文昏影/月光/纯黑夜）、四因子缩减占比统计、一键搜索「周边100km光污染最小地点」、内置离线矢量地图与地名检索。
- **日本流星电波雷达实测叠加**：通过同源 `data/japan_radar_live.json` 在极大前后一周图叠加日本 RMOB 实时逐时电波回波（支持原始回波 / 估算 ZHRr 切换与手动导入 RMOB `.TXT`）。

## 观测数据和模型

- 极大时刻以 [IMO 2027 流星雨年历表 5](https://www.imo.net/files/data/calendar/cal2027.pdf) 的典型极大太阳黄经为目标。使用 [Astronomy Engine](https://github.com/cosinekitty/astronomy) 2.1.19（MIT）计算地球日心位置，在 J2000 黄道坐标系内按年求解。结果是模型预测，实际峰时可能偏移。地点由 tz-lookup 6.1.25（CC0）映射至时区，浏览器 Intl 处理当地时间和夏令时。中国大陆统一使用北京时间。
- 光污染图层改编自 Falchi 等（2016），[Supplement to the New World Atlas of Artificial Night Sky Brightness](https://doi.org/10.5880/GFZ.1.4.2016.001)，GFZ Data Services，[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)，仅限非商业使用。scripts/atlas.py 加入自然背景亮度并重采样、量化为 SQM。东经 72–136 度、北纬 16–56 度使用 30 角秒，其余覆盖区使用 2.5 角分。图集不反映实时灯光和天气。
- 地形来自 [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)（Mapzen，[原始数据与署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)）。运行 node scripts/profiles.cjs 可重新计算预设点，需 pngjs 7。自选点由浏览器按经纬度加载地形瓦片，首次请求可向数据服务透露周边区域。备用数据为 Amante & Eakins (2009), [NOAA ETOPO1](https://doi.org/10.7289/V5C8276M)，由 scripts/relief.py 将像元配准的冰面高程压缩为 20 度图块。海平面以下按零米处理，无法分辨单体建筑和树木。
- 月球位置和相位由 Astronomy Engine 计算。KS91 散射模型以天顶作为代表方向，月球低于地平线时不添加月光。背景亮度与月光在线性亮度空间相加，经经验公式换算极限星等，再用该流星雨的种群指数和亮度范围计算可见比例。模型假定流星与恒星共用极限星等，未模拟云层、地形对月光的遮挡和全天方向差异。
- 地形轮廓仅作用于鱼眼视图。天顶每时出现率参数代表极大值，日图与周图均按距极大的实际时间衰减。

## 亮度分布

[IMO 2027 年历](https://www.imo.net/files/data/calendar/cal2027.pdf)表 5 和象限仪座专节提供参考群体指数 r。r 越小，亮流星的占比越高。质量分选的幅度和方向还受抛射条件、辐射压、P-R 阻力及相交几何影响。这里按距当年极大的小时数插值，未积分粒子轨道。

- 双子座以年历的 2.6 为基准。根据项目提供的亮度变化范围，模型在极大前 24 小时取 2.55，极大时取 2.0，之后 6 小时取 1.9，48 小时后恢复至 2.6。
- 象限仪座采用年历正文给出的极大时 2.1、其他时段 2.5。模型从极大前 12 小时开始过渡，极大至其后 3 小时取 2.1，极大后 18 小时恢复至 2.5。
- 上述时间节点为经验假设，不能用于确定某年的火流星峰时。其他流星雨暂用固定值，英仙座 2.2、宝瓶座 η 2.4、宝瓶座 δ 南 2.5、猎户座 2.5、天琴座 2.1、狮子座 2.5、小熊座 2.8、天龙座 2.6。滑块会平移曲线，关闭质量分选则全程使用滑块值。
- 群内流星以 +6.5 等为参考，星等不大于 m 的比例为 `r^(min(m,6.5)−6.5)`。≤ −4 等的火流星占比是对亮端的幂律外推，误差可能很大。全天鱼眼按可见流量选取群内或偶发流星，再从对应可见星等范围抽样。占比提高时，总流量仍可能下降。

## 运行

在仓库根目录运行 `python -m http.server`。GitHub Pages 通过 .github/workflows/pages.yml 部署。雷达工作流计划在每小时第 3 和 33 分钟检查 RMOB 逐小时数据，GitHub 调度可能延迟。网页在前台每 5 分钟检查一次，回到前台或恢复网络时也会刷新。同步时间与最新观测时段中点均按观测地时区显示。
