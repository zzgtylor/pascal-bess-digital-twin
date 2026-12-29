# Pascal BESS 3D Digital Twin — 项目 A & 项目 B 交接简报（Devin Handoff）

## 1. 项目初衷与双线定位（Why We Built This）

本项目基于 **Pascal Max**（开源 Web 3D 建筑/空间编辑器、`@pascal-app/cli` v1.1.6 官方 MCP 服务与 Pascal AI Studio 实景渲染），围绕同一座符合 **GB 51048 / NFPA 855** 规范的 **50MW / 100MWh 电网级液冷磷酸铁锂储能电站（BESS）** 三维场景底座，并行构建了两套面向不同商业目标的高投入产出比工程作品集：

### 项目 A：敲门拿 Offer — 硬核工程参数与应急 SOP 数字孪生（`?track=a`）
- **目标受众**：储能/新能源企业技术主管、海外项目交付与运维负责人、工业数字化团队。
- **核心目标**：越过常规简历初筛门槛直接拿到技术面试，证明作者属于“既懂储能现场电气与消防安全规程，又能用 AI Agent + MCP 快速造出工业工具”的稀缺实干派。
- **精力分配与一票否决项**：
  - **60% 行业参数与故障 SOP 闭环**：南北两个 50MWh 防火分区（中央隔离带 `9.16m >= 6.0m`、电池舱至 35kV 油浸变压器间距 `6.07m >= 6.0m`、环形消防车道 `4.50m >= 4.0m`、舱间端距 `4.04m` / 侧距 `4.26m`）；35kV 一次主接线辐射拓扑物理自洽；关键遥测（SOC、SOH、电芯温差 `ΔT`、直流绝缘阻抗 `kΩ` 与 `Ω/V`、液冷压差 `ΔP`、`H2 / CO` ppm）准确；告警触发后的毫秒级 IEC 61850 GOOSE 联跳与防误合闸应急 SOP 形成硬件死锁闭环。
  - **25% 看板交互稳定性**：支持 1Hz 仿真时钟暂停/单步推进、故障注入与现场排风消缺复归闭环测试。
  - **15% 干净的技术 3D 视图**：支持潮流拓扑连线、GB 51048 三维防火间距标尺与近景防遮挡设备铭牌。

### 项目 B：卖定制服务 — 免登录中英双语售前 3D 展厅（`?track=b&lang=en`）
- **目标受众**：中小储能集成商售前/市场总监、海外参展商（Intersolar Europe / RE+ / SNEC）、工商业微电网方案商。
- **核心目标**：促成客户私信询价定制。传统 Unity / UE 外包开发一套电站展厅报价往往数万至十数万元、周期 6–8 周且需重客户端；本方案主打 **“48 小时极速交付照片级多气候大片 + 手机/平板/电脑点开即逛的免登录中英双语 3D 网页展厅”**。
- **精力分配与一票否决项**：
  - **60% Studio 多气候实景大片与视觉冲击力**：一键切换中东戈壁 `48°C`、北欧雨夜 `-15°C`、沿海高盐雾 `C5-M` 三套气候工况，实时 3D 光影与 Pascal Max AI Studio 渲染的 2720×1530 无人机级实景大图、5 秒 `h3-max` 航拍视频同步联动，并支持 **Live 3D ↔ Studio 8K 实景分屏拉帘对比**。
  - **30% 免登录全屏双语体验**：`中文 / EN` 一键全界面（含顶栏）零残留切换、6 机位自动巡礼导览、Cinema 纯净全屏模式。
  - **10% 核心售前铭牌与提案转化**：内置“48 小时交钥匙定制 vs 传统 Unity/UE 外包”商业对比抽屉，支持客户端一键导出 `.md` 投标技术规格书。

---

## 2. 项目整体完成度总结（Overall Completion Status：本地工程与云端三维资产 100% 完成）

| 模块 | 完成度 | 已验证交付事实 |
| :--- | :--- | :--- |
| **1. Pascal MCP 自动建站底座** | **100%** | `scripts/build-bess-mcp.mjs` 直连 `npx @pascal-app/cli mcp connect`（stdio JSON-RPC 2.0），通过 39 次幂等调用生成 51 节点场景图 `public/data/bess-station-build.json`；`verify_scene` 0 告警，12 台参数化设备平面 AABB 0 碰撞。 |
| **2. Pascal Max 云端发布与 Studio 资产** | **100%** | 已发布免登录公开云端 3D 预览页：`https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS`（云端工程：`https://editor.pascal.app/editor/project_oQ9kVWbaKbanLXNS`）；已导出 3.5MB Baked GLB（`public/models/bess-station.glb`）及沙漠/雨夜/沿海 3 张 2720×1530 Studio 实景渲染与 5s 航拍视频。 |
| **3. 项目 A（工程参数与故障 SOP 看板）** | **100%** | 位于 `src/tracks/track-a/` 与 `src/domain/telemetryEngine.ts`。覆盖正常 46.8MW 调峰、液冷低压差温差超限 50% 自动降额、直流接地绝缘 68kΩ 接触器闭锁、BESS-A2 电芯热失控（138.6°C / H2 340ppm）毫秒级联跳（`QF01` 86 闭锁隔离整个北区 50MWh 馈线至 `0.00 MW`，南区 `QF02` 维持 `23.41 MW`，全氟己酮喷放）及 ATEX 排风消缺解锁闭环。 |
| **4. 项目 B（双语免登录售前 3D 展厅）** | **100%** | 位于 `src/tracks/track-b/`。支持中英双语全量联动（`?track=b&lang=en` 零中文残留）、三气候切换、Live 3D 与 Studio 8K 实景分屏拉帘、6 机位自动巡航、48h 商业提案对比抽屉、`.md` 投标技术规格书下载，以及 15 秒 1080p 巡航视频。 |
| **5. 自动化测试、UI 精修与构建校验** | **100%** | 4 套测试共 **18/18 项 Vitest 单测通过**；`tsc --noEmit && vite build` 零错误；3D `<Html>` 悬浮铭牌已做 `[0.76, 1.04]` 距离缩放钳制（近景最大高度 `23px`）与 `isolate overflow-hidden` 层叠裁剪；Playwright 回归脚本 `scripts/repro-review-bugs.mjs` 四项 UI 与拓扑检查全绿。 |
| **6. 剩余外部上线动作（可由 Devin 接力）** | **待执行** | 1) 将构建产物部署至公网静态托管（Vercel / Cloudflare Pages / Netlify）生成可直接发给面试官与海外客户的 HTTPS 演示网址；2) 推送至 GitHub 仓库并配置 CI 或按客户品牌替换 Logo / 参数。 |

---

## 3. 快速运行与验证命令

解压源码包后在根目录执行（需 Node.js >= 20）：

```bash
npm install
npm test          # 运行全部 18 项 Vitest 领域与 A/B/C 轨道单测
npm run build     # TypeScript 严格类型检查 + Vite 生产打包
npm run dev       # 启动本地服务 http://127.0.0.1:5173
```

- 访问项目 A（工程 SOP 看板）：`http://127.0.0.1:5173/?track=a`
- 访问项目 B（英文售前 3D 展厅）：`http://127.0.0.1:5173/?track=b&lang=en`
- 免安装在线查看云端 Pascal 3D 场站：`https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS`
