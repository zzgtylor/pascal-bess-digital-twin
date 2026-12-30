# Pascal BESS 3D Digital Twin 项目 A 与项目 B 交接简报

## 1. 项目初衷与双线定位

本项目基于 Pascal Max、`@pascal-app/cli` v1.1.6 官方 MCP 服务与 Pascal AI Studio 实景渲染，围绕同一座符合 GB 51048 与 NFPA 855 规范的 50MW / 100MWh 电网级液冷磷酸铁锂储能电站三维场景底座，并行构建了两套面向不同商业目标的工程作品集。

### 项目 A 敲门拿 Offer（`?track=a`）
- **目标受众**：储能与新能源企业技术主管、海外项目交付与运维负责人、工业数字化团队。
- **核心目标**：越过常规简历初筛门槛直接进入技术面试，证明作者既懂储能现场电气一次拓扑与消防安全规程，又能用 AI Agent 加 MCP 造出工业级工具。
- **精力分配与核心校核项**：
  - **60% 行业参数与故障 SOP 闭环**：南北两个 `50.00MWh` 防火分区共 `8 × 12.50MWh = 100.00MWh` 双舱液冷单元（`46.8MW` 满载可持续放电 `2.14h`）；中央防火隔离带 `9.16m >= 6.0m`、电池舱至 35kV 油浸变压器间距 `6.07m >= 6.0m`、环形消防车道 `4.50m >= 4.0m`、舱间端距 `4.04m`、侧距 `4.26m`；35kV 一次主接线辐射拓扑物理自洽；支持 IEC 61850 毫秒级事件单步回放、1,800 秒（30 分钟）静置观察倒计时与仿真快进校验、硬件防误合闸闭锁 SOP 以及 `.md` 故障演练报告导出。
  - **25% 看板交互稳定性**：支持 1Hz 仿真时钟暂停、单步推进、故障注入与 ATEX 排风消缺复归闭环测试。
  - **15% 干净的技术 3D 视图**：支持潮流拓扑连线、含场景几何坐标溯源的 GB 51048 三维防火间距标尺与近景防遮挡设备铭牌。

### 项目 B 卖定制服务（`?track=b&lang=en`）
- **目标受众**：中小储能集成商售前与市场总监、海外参展商（Intersolar Europe、RE+、SNEC）、工商业微电网方案商。
- **核心目标**：促成客户询价定制。传统 Unity 或 UE 外包开发一套电站展厅周期通常需要 6 至 8 周且需重客户端，本方案提供 48 小时交付多气候实景渲染图加免登录中英双语 3D 网页展厅。
- **精力分配与核心校核项**：
  - **60% Studio 多气候实景与视觉对比**：一键切换中东戈壁 `48°C`、北欧雨夜 `-15°C`、沿海高盐雾 `C5-M` 三套气候工况，实时 3D 光影与 Pascal Max AI Studio 渲染的 `2720×1530 QHD+` 实景大图、5 秒 `h3-max` 航拍视频同步联动，并支持 Live 3D 与 Studio 实景对齐分屏拉帘对比（`splitPct: 36%` 对齐场站主体构图）。
  - **30% 免登录全屏双语体验**：`中文 / EN` 一键全界面（含顶栏）零残留切换、6 机位自动巡礼导览、Cinema 纯净全屏模式。
  - **10% 核心售前铭牌与询价转化**：内置 48 小时交钥匙定制对比抽屉、定制询价单生成器（支持品牌预览、一键复制、邮件、WhatsApp 与 `.md` 询价单下载）及投标技术规格书导出。

---

## 2. 项目整体完成度总结（本地工程、云端资产与公网 HTTPS 部署均已完成）

| 模块 | 完成度 | 已验证交付事实 |
| :--- | :--- | :--- |
| **1. Pascal MCP 自动建站底座** | **100%** | `scripts/build-bess-mcp.mjs` 直连 `npx @pascal-app/cli mcp connect`（stdio JSON-RPC 2.0），通过 39 次幂等调用生成 51 节点场景图 `public/data/bess-station-build.json`；`verify_scene` 0 告警，12 台参数化设备平面 AABB 0 碰撞。 |
| **2. Pascal Max 云端发布与 Studio 资产** | **100%** | 已发布免登录公开云端 3D 预览页 https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS ；已导出 3.5MB Baked GLB（`public/models/bess-station.glb`）及沙漠、雨夜、沿海 3 张 `2720×1530` Studio 实景渲染与 5s 航拍视频。 |
| **3. 项目 A（工程参数与故障 SOP 看板）** | **100%** | 位于 `src/tracks/track-a/` 与 `src/domain/telemetryEngine.ts`。覆盖 `8 × 12.50MWh = 100.00MWh` 容量对齐、毫秒级 IEC 61850 事件单步回放、1,800 秒静置观察倒计时与仿真快进、北区 `QF01` 86 闭锁全馈线失压物理闭环及 `.md` 故障演练报告导出。 |
| **4. 项目 B（双语免登录售前 3D 展厅）** | **100%** | 位于 `src/tracks/track-b/`。支持中英双语全量联动、`2720×1530 QHD+` 实景标注、对齐场站主体的分屏对比帘、定制询价单弹窗（品牌预览、复制、邮件、WhatsApp、`.md` 下载）与投标规格书导出。 |
| **5. 自动化测试、代码分包与回归校验** | **100%** | 4 套测试共 **22/22 项 Vitest 单测通过**；`src/` 零代码注释；Rollup 独立拆包后主入口 `index` 仅 `247.85 kB`（gzip `70.33 kB`）；Playwright 回归脚本 `scripts/repro-review-bugs.mjs` 四项检查全绿。 |
| **6. 公网 HTTPS 正式部署与开源仓库** | **100%** | GitHub 仓库 https://github.com/zzgtylor/pascal-bess-digital-twin 已通过 GitHub Actions 自动部署至 https://zzgtylor.github.io/pascal-bess-digital-twin/ ，全部 JSON、PNG、MP4、GLB 静态资源实测返回 `HTTP/2 200`。 |

---

## 3. 公网在线链接与本地复现命令

- 公网方向 A（发给技术面试官）：https://zzgtylor.github.io/pascal-bess-digital-twin/?track=a
- 公网方向 B（发给海外售前客户）：https://zzgtylor.github.io/pascal-bess-digital-twin/?track=b&lang=en
- 公网方向 C（社媒传播与 30 秒自动演示）：https://zzgtylor.github.io/pascal-bess-digital-twin/?track=c&autoplay=1
- 云端 Pascal 3D 场站查看器：https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS
- 作者与商务直连：X https://x.com/ZzgTylor | 邮箱 fiee973939@gmail.com | WhatsApp / 电话 +1 (448) 442-6128 (https://wa.me/14484426128)

本地运行命令（需 Node.js >= 20）：

```bash
npm install
npm test
npm run build
npm run dev
```
