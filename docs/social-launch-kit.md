# Social launch kit

Ready-to-publish launch copy for X, GitHub Discussions, and Xiaohongshu. Every metric matches `public/data/bess-mcp-manifest.json`, `public/data/bess-station-build.json`, and `src/domain/telemetryEngine.ts`.

## Video capture instructions (1080p, 30 seconds)

1. Run `npm run dev` and open `http://127.0.0.1:5173/?track=c&autoplay=1` in a `1920x1080` browser viewport.
2. Record 30 seconds. The deterministic state machine (`src/tracks/track-c/trackCPipelineMachine.ts`) runs three acts automatically:
	* `00:00` to `00:09`: Whitebox Pascal scene graph with the live JSON-RPC trace ticking to `39/39 calls · 0 issues` while the camera moves from aerial overview to North Fire Zone A.
	* `00:09` to `00:19`: Before and after split curtain sweeping `15%` to `85%` across the 48°C Gobi Desert render and `85%` back to `15%` across the Nordic Rainy Night floodlit render.
	* `00:19` to `00:30`: IEC 61850 engineering twin zooming onto `BESS-A2` and firing `CRIT-TR-999` thermal runaway at `00:21` (`138.6°C`, `H2 340 ppm`, `18 ms` HVDC trip, `82 ms` 35 kV `QF01` lockout, `650 ms` `FK-5-1-12` clean-agent release).

## English X thread (5 posts)

### Post 1

We wired a coding agent straight to `@pascal-app/cli` over MCP and built a 50 MW, 100 MWh liquid-cooled battery substation in 39 JSON-RPC tool calls.

Zero manual modeling. Zero `.glb` imports. One scene graph that goes straight into AI photoreal plates and a live IEC 61850 fault simulator.

30-second capture and full open-source repo below.

[Attach 30s 1080p capture of `?track=c&autoplay=1`]

### Post 2

Most 3D industrial demos break the moment an engineer asks about fire clearances.

`scripts/build-bess-mcp.mjs` spawns `npx @pascal-app/cli mcp connect` over stdio JSON-RPC 2.0 and enforces GB 51048 and NFPA 855 spacing in code:

* 9.16 m fire break between Zone A and Zone B
* 6.07 m battery-to-35kV-transformer separation
* 4.50 m perimeter ring fire lane
* `verify_scene`: 0 issues, 0 AABB collisions across 51 graph nodes

### Post 3

Instead of black-box meshes, each industrial unit is a Pascal v1 parametric JSON recipe validated under a 2,400-triangle budget via `validate_design`:

* 8x 12.50 MWh twin liquid-cooled LFP blocks (`100.00 MWh` total across two `50.00 MWh` fire zones, 60 kW glycol chiller, 12 rack doors, 4 NFPA 68 roof vents, status beacon)
* 4x 12.5 MW dual-PCS + 35 kV step-up transformer skids
* 35 kV GIS building, FK-5-1-12 fire pump room, and 4x 7.5 m thermal CCTV masts

### Post 4

Because `src/domain/pascalSceneParser.ts` evaluates those recipes directly in React Three Fiber, every mesh part stays addressable at runtime.

Triggering a Level-3 thermal runaway on `BESS-A2` (`138.6°C`, `H2 340 ppm`) pulses the cabin's beacon dome, trips all 12 HVDC contactors at `t+18 ms`, locks out 35 kV feeder `QF01` at `t+82 ms`, and discharges `FK-5-1-12` clean agent at `t+650 ms`.

### Post 5

Clone it, rerun the 39-call MCP generator locally, or fork the pattern for data centers, EV supercharger hubs, and microgrids:

`npm install && npm run mcp:build && npm run dev`

Three built-in modes in one repo:
* `?track=a` Engineering compliance, IEC 61850 replay, and locked SOPs
* `?track=b&lang=en` Multi-climate presales showroom and custom RFQ builder
* `?track=c&autoplay=1` Agent-to-3D MCP pipeline and 30s reel

Live web twin: https://zzgtylor.github.io/pascal-bess-digital-twin/?track=c&autoplay=1
GitHub repo: https://github.com/zzgtylor/pascal-bess-digital-twin
Live Pascal 3D scene: https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS
Author & custom BESS twin inquiries: https://x.com/ZzgTylor | fiee973939@gmail.com | WhatsApp +1 (448) 442-6128 (https://wa.me/14484426128)

## 中文发布文案（X / 小红书技术向）

### 标题

39 次 MCP 调用，让 Coding Agent 从零建一座 50MW 液冷储能电站 3D 孪生

### 正文

把工业级 3D 数字孪生做成可复现的代码管线，而不是手工堆模型：

我们用 Node 脚本直连 `npx @pascal-app/cli mcp connect`（stdio JSON-RPC 2.0），通过 39 次 MCP 工具调用，直接生成了一座符合 GB 51048 与 NFPA 855 防火间距规范的 50 MW / 100 MWh 电网级液冷储能电站。

整套开源仓库用同一份 51 节点 Pascal 场景图跑通了三个阶段：

1. Agent 调用 Pascal MCP 白模建站：自动划分南北两个 50.00 MWh 防火分区（中央隔离带 9.16 m、舱变间距 6.07 m、环形消防车道 4.50 m），通过 `validate_design` 校验 8 组 12.50 MWh 双舱液冷电池单元、12.5 MW 升压变流一体撬与 7.5 m 监控灯杆的参数化几何配方（单资产不超过 2,400 三角面），`verify_scene` 零告警、零碰撞导出。
2. Pascal Max Studio 实景对比帘：同一视角下拖拽对比实时 WebGL 场景与戈壁 48°C 高温黄昏、北欧雨夜泛光巡检渲染图。
3. IEC 61850 毫秒级故障数字孪生：一键注入 `BESS-A2` 电芯热失控（138.6°C / H2 340 ppm），实时复现 `18 ms` 高压直流接触器分断、`82 ms` 35 kV 进线 `QF01` 联跳隔离、`650 ms` 全氟己酮（FK-5-1-12）喷放全过程。

本地四条命令完整复现：

`npm install`
`npm run mcp:build`
`npm run dev`
`npm test`

打开 https://zzgtylor.github.io/pascal-bess-digital-twin/?track=c&autoplay=1 即可在线自动播放完整 30 秒三阶段对比演示。开源仓库地址见 https://github.com/zzgtylor/pascal-bess-digital-twin 。

欢迎做 AI Agent、MCP 工具链、储能 EMS 与工业数字孪生的朋友交流合作：
* X (Twitter): https://x.com/ZzgTylor
* 邮箱: fiee973939@gmail.com
* WhatsApp / 电话: +1 (448) 442-6128 (https://wa.me/14484426128)
