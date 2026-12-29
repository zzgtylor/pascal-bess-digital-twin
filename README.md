# Pascal BESS 3D digital twin

An open-source 50 MW, 100 MWh grid-scale liquid-cooled battery energy storage digital twin built through the Model Context Protocol with `@pascal-app/cli`, Pascal AI Studio, and React Three Fiber.

Language: English | [简体中文](docs/README.zh-CN.md)

Live web digital twin: [Track A Engineering SOP](https://zzgtylor.github.io/pascal-bess-digital-twin/?track=a) | [Track B Presales Showroom](https://zzgtylor.github.io/pascal-bess-digital-twin/?track=b&lang=en) | [Track C 30s MCP Pipeline](https://zzgtylor.github.io/pascal-bess-digital-twin/?track=c&autoplay=1)

Live hosted Pascal 3D scene: [Pascal Cloud Viewer](https://editor.pascal.app/viewer/project_oQ9kVWbaKbanLXNS) | [Pascal Community Page](https://editor.pascal.app/community/p/project_oQ9kVWbaKbanLXNS)

Author & Custom 3D Twin Inquiries: X [@ZzgTylor](https://x.com/ZzgTylor) | Email [fiee973939@gmail.com](mailto:fiee973939@gmail.com) | WhatsApp / Tel [+1 (646) 801-5872](https://wa.me/16468015872)

## What this repository builds

`scripts/build-bess-mcp.mjs` spawns `npx -y @pascal-app/cli mcp connect` over standard input and output using JSON-RPC 2.0. In 39 deterministic MCP tool calls, the script constructs a 52 m by 38 m fenced substation compound, validates three parametric equipment recipes under a 2,400-triangle budget per asset, places 16 industrial units, verifies zero scene issues and zero plan collisions, and exports a 51-node Pascal scene graph to `public/data/bess-station-build.json`.

At runtime, `src/domain/pascalSceneParser.ts` evaluates the parametric expressions inside every procedural recipe and feeds the meshes into a real-time Three.js viewport paired with a deterministic IEC 61850 fault and protection simulator in `src/domain/telemetryEngine.ts`.

## System architecture

```mermaid
flowchart LR
	A["Agent script (scripts/build-bess-mcp.mjs)"] -->|"stdio JSON-RPC 2.0 (39 calls)"| B["Pascal MCP server (@pascal-app/cli v1.1.6)"]
	B -->|"validate_design + verify_scene (0 issues)"| C["Scene graph JSON (public/data/bess-station-build.json, 51 nodes)"]
	B -->|"audit log"| D["MCP manifest (public/data/bess-mcp-manifest.json)"]
	C --> E["Recipe evaluator (src/domain/pascalSceneParser.ts)"]
	F["IEC 61850 fault engine (src/domain/telemetryEngine.ts)"] --> G["React Three Fiber canvas (src/components/SceneCanvas3D.tsx)"]
	E --> G
	H["Pascal AI Studio renders (desert, rainyNight, coastalDawn)"] --> I["Portfolio views (?track=a, ?track=b, ?track=c)"]
	D --> I
	G --> I
```

## Quick start

Run these commands from the repository root. Node.js 20 or newer is required.

1. Install dependencies.

	```bash
	npm install
	```

2. Regenerate the 51-node Pascal scene graph and 39-call MCP audit manifest through `@pascal-app/cli`. This step is optional when you use the checked-in artifacts under `public/data/`.

	```bash
	npm run mcp:build
	```

3. Start the local Vite development server on `http://127.0.0.1:5173`.

	```bash
	npm run dev
	```

4. Run the unit test suite and TypeScript type check.

	```bash
	npm test
	npm run build
	```

## Portfolio views

Open `http://127.0.0.1:5173` with a query string to inspect each built-in track.

| URL query | Track purpose | Source directory | Key capabilities |
| :--- | :--- | :--- | :--- |
| `?track=a` | Engineering compliance and SCADA fault operations | `src/tracks/track-a/` | GB 51048 and NFPA 855 3D clearance rulers, IEC 61850 millisecond event replay, 30-minute holdout countdown, fault drill Markdown export, and hardware-interlocked SOP checklists |
| `?track=b` | Presales custom showroom and climate configurator | `src/tracks/track-b/` | Live 3D camera tours across six substation waypoints, 2720x1530 Studio split compare across three climates, and a custom showroom RFQ inquiry builder |
| `?track=c` | Open-source Agent-to-3D MCP pipeline and split-curtain morph | `src/tracks/track-c/` | 3-stage switcher across MCP whitebox JSON-RPC trace, draggable Studio split curtain, and 1-click `BESS-A2` thermal runaway isolation |
| `?track=c&autoplay=1` | Deterministic 30-second capture reel | `src/tracks/track-c/` | Automated 30-second sequence sweeping whitebox trace (0s to 9s), Studio split curtain (9s to 19s), and `CRIT-TR-999` trip cascade (19s to 30s) |

## Modeled substation specifications

Every coordinate in `public/data/bess-station-build.json` and `src/domain/stationData.ts` satisfies GB 51048, GB 50016, and NFPA 855 spacing thresholds.

| Parameter | Modeled value | Code threshold | Governing clause |
| :--- | :--- | :--- | :--- |
| Perimeter ring fire lane width | `4.50 m` | `>= 4.0 m` | GB 50016 Section 7.1.8 |
| Inter-cabin end-to-end clearance | `4.04 m` | `>= 4.0 m` | GB 51048 Section 5.2.3, NFPA 855 Section 9.4.2 |
| Inter-cabin lateral clearance | `4.26 m` | `>= 3.0 m` | GB 51048 Section 5.2.3, NFPA 68 |
| Zone A to Zone B fire compartment break | `9.16 m` | `>= 6.0 m` | GB 51048 Section 6.2.1 |
| Battery cabin to 35 kV oil transformer clearance | `6.07 m` | `>= 6.0 m` | GB 51048 Section 5.2.4, IEEE C57.91 |

The compound holds 14 monitored primary assets and 4 perimeter lighting masts:

* Eight twin-container liquid-cooled LFP battery blocks (`BESS-A1` through `BESS-A4` in North Fire Zone A, `BESS-B1` through `BESS-B4` in South Fire Zone B), rated at `12,500 kWh` (`12.50 MWh`) and `1,331.2 V DC` each, totaling `100.00 MWh` across two `50.00 MWh` fire compartments.
* Four integrated power conversion skids (`PCS-TX-A1`, `PCS-TX-A2`, `PCS-TX-B1`, `PCS-TX-B2`), each pairing two `6.25 MW` grid-forming inverters with a `12.5 MVA` 35 kV oil-immersed transformer.
* One `35 kV` SF6-free GIS and SCADA control building (`GIS-35KV`, `9.5 m x 10.0 m x 4.2 m`).
* One perfluorohexanone (`FK-5-1-12`) and high-pressure water-mist fire pump house (`FIRE-PUMP`, `8.0 m x 8.0 m x 3.6 m`).
* Four `7.5 m` perimeter LED floodlight and thermal CCTV masts positioned at the fire lane corners.

## Repository layout

* `scripts/build-bess-mcp.mjs` drives `@pascal-app/cli mcp connect` to author, validate, verify, and export the scene.
* `public/data/bess-station-build.json` stores the exported 51-node Pascal scene graph.
* `public/data/bess-mcp-manifest.json` records all 39 MCP tool calls, latencies, compliance clearances, and `verify_scene` outputs.
* `src/domain/pascalSceneParser.ts` parses walls, openings, fences, roofs, and parametric v1 recipes into Three.js primitives.
* `src/domain/telemetryEngine.ts` computes electrical, thermal, gas, and protection relay states across four fault scenarios.
* `src/components/SceneCanvas3D.tsx` renders whitebox, showroom, and engineering views in React Three Fiber.
* `docs/mcp-architecture.md` explains the stdio JSON-RPC 2.0 protocol flow, recipe expression grammar, and verification pipeline.
* `docs/social-launch-kit.md` contains ready-to-publish launch threads in English and Chinese.
