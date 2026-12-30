# Pascal 电网级液冷储能 3D 数字孪生

基于 `@pascal-app/cli` Model Context Protocol (MCP)、Pascal AI Studio 与 React Three Fiber 构建的 50 MW / 100 MWh 电网级液冷磷酸铁锂储能电站开源 3D 数字孪生工程。

语言: [English](../README.md) | 简体中文

在线交互演示: [方向 A 工程故障 SOP 看板](https://zzgtylor.github.io/pascal-bess-digital-twin/?track=a) | [方向 B 双语售前 3D 展厅](https://zzgtylor.github.io/pascal-bess-digital-twin/?track=b&lang=en) | [方向 C 30 秒 MCP 对比管线](https://zzgtylor.github.io/pascal-bess-digital-twin/?track=c&autoplay=1)

云端 Pascal 3D 场景: [Pascal Cloud Viewer](https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS) | [Pascal Community Page](https://editor.pascal.app/community/p/project_oQ9kVWbaKbanLXNS)

作者与定制合作联系: X [@ZzgTylor](https://x.com/ZzgTylor) | 邮箱 [fiee973939@gmail.com](mailto:fiee973939@gmail.com) | WhatsApp / 电话 [+1 (448) 442-6128](https://wa.me/14484426128)

## 项目概览

`scripts/build-bess-mcp.mjs` 通过标准输入输出启动 `npx -y @pascal-app/cli mcp connect` JSON-RPC 2.0 会话，执行 39 次确定性 MCP 工具调用，从零构建 52 m x 38 m 储能站区围栏、35 kV GIS 中控楼与全氟己酮消防泵房，校验 3 类参数化工业设备配方（单资产三角面预算不超过 2,400），布置 16 台户外设备，通过 `verify_scene` 零告警与 `check_collisions` 零碰撞校验，并导出包含 51 个节点的场景图 `public/data/bess-station-build.json`。

前端通过 `src/domain/pascalSceneParser.ts` 实时求值参数化几何表达式，并与 `src/domain/telemetryEngine.ts` 中的 IEC 61850 保护联跳状态机联动，在同一套场景图上切换白模、AI 实景渲染对比帘与毫秒级热失控故障仿真。

## 快速复现

在仓库根目录执行以下命令（需 Node.js 20 及以上版本）：

1. 安装依赖。

	```bash
	npm install
	```

2. 通过本地 Pascal MCP 重新生成 51 节点场景图与 39 次调用审计清单（若直接使用 `public/data/` 下已提交产物可跳过此步）。

	```bash
	npm run mcp:build
	```

3. 启动开发服务器并访问 `http://127.0.0.1:5173`。

	```bash
	npm run dev
	```

4. 运行单元测试与 TypeScript 类型检查。

	```bash
	npm test
	npm run build
	```

## 内置三视图路由

通过 URL 查询参数切换三种业务视图：

| URL 参数 | 目标场景 | 源码目录 | 核心能力 |
| :--- | :--- | :--- | :--- |
| `?track=a` | 工程合规校核与 SCADA 故障演练 | `src/tracks/track-a/` | GB 51048 与 NFPA 855 三维间距标尺、IEC 61850 毫秒级事件单步回放、30 分钟静置观察倒计时、演练报告导出与硬件防误闭锁 SOP |
| `?track=b` | 售前定制展厅与多气候工况切换 | `src/tracks/track-b/` | 6 机位漫游、三气候 2720x1530 Studio 实景分屏对比帘、定制询价单生成器与 `.md` 投标技术规格书导出 |
| `?track=c` | 开源 Agent-to-3D MCP 管线与对比帘 | `src/tracks/track-c/` | 三阶段切换（MCP 白模终端流、Studio 前后拖拽对比帘、一键触发 `BESS-A2` 热失控联跳） |
| `?track=c&autoplay=1` | 30 秒确定性录屏演示模式 | `src/tracks/track-c/` | 自动按 0 至 9 秒白模建站、9 至 19 秒双工况对比帘、19 至 30 秒 `CRIT-TR-999` 毫秒级跳闸推进 |

## 防火间距与工程校核指标

全部坐标均按 GB 51048、GB 50016 与 NFPA 855 规范建模并写入 `public/data/bess-mcp-manifest.json`：

* 环形消防车道净宽：`4.50 m`（规范下限 `4.0 m`）
* 电池舱端对端间距：`4.04 m`（规范下限 `4.0 m`）
* 电池舱侧向泄爆与维护间距：`4.26 m`（规范下限 `3.0 m`）
* 南北 50 MWh 防火分区隔离带：`9.16 m`（规范下限 `6.0 m`）
* 电池舱至 35 kV 油浸变压器间距：`6.07 m`（规范下限 `6.0 m`）

详细 MCP 协议流与几何配方解析机制见 [docs/mcp-architecture.md](mcp-architecture.md)。社交媒体发布文案见 [docs/social-launch-kit.md](social-launch-kit.md)。
