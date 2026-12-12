# MetroWhisper — 流星雨实际可见数量科学模拟器

基于国际流星组织（IMO）流星雨参数、耶鲁亮星表（Yale Bright Star Catalog）恒星计数模型与 Krisciunas & Schaefer (1991) 月光大气散射模型构建的交互式科学观测模拟器。

## 核心算法
1. **光污染 → 可见星空模拟**：由 Bortle 1–9 级或 SQM（mag/arcsec²）换算天空亮度（nanoLamberts）与极限星等（NELM），计算单半球可见恒星数 $N_\star$ 与留存比例 $R_{\star,\text{lp}}$。
2. **星空比例倒推可见流星比例**：由 $R_\star$ 反演有效星等损失，结合各流星雨种群指数 $r$ 与典型亮度区间（$-4$ 至 $+6.5$ 等）积分计算可见流星留存率 $K_{\text{lp}}$。
3. **辐射点高度几何模拟**：计算平行流星体束以仰角 $h_R$ 斜射入 100 km 大气烧蚀层的有效通量投影 $K_{\text{geo}} = \sin^\gamma(h_R)$，并支持按观测纬度生成整夜 12 小时预测曲线。
4. **月光散射对星空与流星的二次缩减**：采用 Krisciunas & Schaefer (1991) 模型计算月相角 $\alpha$、月球高度 $h_M$ 与角距 $\rho$ 带来的散射增亮 $\Delta B_{\text{moon}}$，在线性亮度空间叠加后逆推月光衰减因子 $K_{\text{moon}}$。

## 部署到 GitHub Pages (`lzq1206/MetroWhisper`)
```bash
git init
git add .
git commit -m "Deploy MetroWhisper scientific meteor shower simulator"
git branch -M main
git remote add origin https://github.com/lzq1206/MetroWhisper.git
git push -u origin main
```
随后在仓库 **Settings → Pages** 中选择 `Deploy from a branch` → `main` / `/ (root)` 保存，等待 1–2 分钟即可通过 `https://lzq1206.github.io/MetroWhisper/` 访问。
