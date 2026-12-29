# Pascal MCP architecture and scene pipeline

This document explains how `scripts/build-bess-mcp.mjs` drives `@pascal-app/cli` over JSON-RPC 2.0, how procedural v1 recipes stay deterministic, and how `src/domain/pascalSceneParser.ts` turns the exported Pascal graph into interactive React Three Fiber meshes.

## Why build the substation through MCP

Hand-authored 3D industrial scenes drift from engineering specifications when clearances or cabin counts change. Driving `@pascal-app/cli mcp connect` from an idempotent Node.js generator solves three problems at once:

1. Every structural element passes Pascal's server-side geometry and topology gates (`validate_design`, `verify_scene`, and `check_collisions`) before export.
2. Equipment geometry lives in parametric JSON recipes rather than opaque binary `.glb` blobs, so browser clients inspect and bind live telemetry to specific sub-parts such as status beacons.
3. Rerunning `npm run mcp:build` regenerates both `public/data/bess-station-build.json` and the 39-call audit log in `public/data/bess-mcp-manifest.json` from a single source of truth.

## JSON-RPC 2.0 transport over stdio

`createMcpClient()` in `scripts/build-bess-mcp.mjs` spawns the Pascal CLI as a child process with piped standard streams:

```js
const proc = spawn('npx', ['-y', '@pascal-app/cli', 'mcp', 'connect'], {
	stdio: ['pipe', 'pipe', 'pipe'],
})
```

The client frames newline-delimited JSON-RPC 2.0 messages on `proc.stdin` and demultiplexes responses by numeric `id` on `proc.stdout`. Session initialization sends `initialize` with `protocolVersion: "2024-11-05"` followed by `notifications/initialized`. Every subsequent action calls `tools/call` and extracts structured JSON from `result.structuredContent` or the first text content block.

## The 39-call construction sequence

`scripts/build-bess-mcp.mjs` executes 39 sequential tool calls across six logical stages.

```mermaid
sequenceDiagram
	participant Script as scripts/build-bess-mcp.mjs
	participant MCP as @pascal-app/cli mcp connect
	participant Disk as public/data/*.json

	Script->>MCP: 1..5 create_project, clear_scene, list_levels, get_scene, apply_patch
	Script->>MCP: 6 design_brief (source: "open", 9 axes, 8 dressing layers)
	Script->>MCP: 7..9 validate_design x3 (Cabin, PCS+35kV Skid, 7.5m Mast)
	MCP-->>Script: valid: true (<= 2,400 triangles per recipe)
	Script->>MCP: 10..18 add_fence, create_room x3, create_roof, paint, set_zone_intent x3
	Script->>MCP: 19..34 place_design x16 (8 cabins, 4 PCS skids, 4 masts)
	Script->>MCP: 35..39 verify_scene, check_collisions, export_json, list_scenes, save_scene
	MCP-->>Script: issueCount: 0, collisions: [], 51-node graph
	Script->>Disk: Write bess-station-build.json and bess-mcp-manifest.json
```

### Call breakdown

| Call range | Tool name | Count | Engineering role |
| :--- | :--- | :--- | :--- |
| `01..05` | `create_project`, `clear_scene`, `list_levels`, `get_scene`, `apply_patch` | `5` | Binds the project, resets to a clean ground story, and expands the site polygon to `[-30, -23]..[30, 23]` (`60 m x 46 m`). |
| `06` | `design_brief` | `1` | Declares `source: "open"` across 9 design axes and 8 `beyond` layers, unlocking `place_design` for custom industrial equipment. |
| `07..09` | `validate_design` | `3` | Sweeps parameter bounds, datum contact, floating parts, and the 2,400-triangle budget for `bessCabinDesign`, `pcsTransformerSkidDesign`, and `floodlightMastDesign`. |
| `10` | `add_fence` | `1` | Wraps the `52 m x 38 m` compound in a `2.4 m` closed slat security fence (4 fence nodes). |
| `11..13` | `create_room` | `3` | Authors the outdoor `49 m x 35 m` fire-lane yard pad, the `9.5 m x 10.0 m` 35 kV GIS building, and the `8.0 m x 8.0 m` FK-5-1-12 fire pump house with doors and windows. |
| `14..18` | `create_roof`, `paint`, `set_zone_intent` | `5` | Adds flat parapet roof segments on the roof level and applies precast fire-rated concrete and anti-static epoxy finishes. |
| `19..34` | `place_design` | `16` | Seats `BESS-A1..B4`, `BESS-B1..B4`, `PCS-TX-A1..B2`, and 4 perimeter `7.5 m` floodlight and CCTV masts onto `groundLevelId`. |
| `35..39` | `verify_scene`, `check_collisions`, `export_json`, `list_scenes`, `save_scene` | `5` | Confirms `issueCount: 0` and zero 2D AABB collisions (`rotation-aware-plan-aabb`), exports the 51-node JSON graph, and saves a `checkpoint` revision. |

## Parametric v1 recipe grammar

Pascal procedural designs use declarative JSON rather than imperative mesh scripts. Each recipe defines bounded numeric `parameters`, named material `slots`, and `parts` with an integer `count` and an array of `shapes` (`box`, `roundedBox`, `cylinder`, or `ellipsoid`).

Dimensions and local offsets use prefix arithmetic objects so dependent parts resize together without floating gaps:

```json
{
	"id": "door_front",
	"primitive": "box",
	"slot": "frame",
	"size": [0.76, 2.15, 0.04],
	"position": [
		{ "op": "add", "args": [-1.75, { "op": "mul", "args": ["index", 0.84] }] },
		1.42,
		{ "op": "add", "args": [{ "op": "div", "args": ["depth", 2] }, 0.015] }
	]
}
```

In `bessCabinDesign`, a single recipe generates the concrete plinth, the `6.06 m x 2.44 m x 2.90 m` container hull, the `60 kW` glycol chiller housing and twin axial fans, 12 rack compartment doors (`count: 6`, front and back), 4 NFPA 68 roof deflagration panels, and the corner multi-state safety beacon (`slot: "beacon"`).

## Client-side graph parsing and telemetry binding

`parsePascalScene()` in `src/domain/pascalSceneParser.ts` transforms `public/data/bess-station-build.json` into a typed `ParsedPascalScene` in three passes:

1. **Wall opening indexing.** The parser scans `door` and `window` nodes first and groups them by `wallId` so `WallSegment` in `src/components/SceneCanvas3D.tsx` renders openings in wall-local coordinates.
2. **Architectural node extraction.** It collects `site`, `wall`, `fence`, `zone`, and `roof-segment` nodes, resolving material colors from `root.materials` via `scene:` slot references.
3. **Recipe evaluation and equipment ID matching.** For each `procedural-item` node, `evaluateRecipe()` evaluates `add`, `sub`, `mul`, `div`, `mod`, `floor`, `min`, and `max` expression trees across `0..count - 1` part instances. Shapes using `slot: "beacon"` or `part.id === "status_beacon"` set `isBeacon: true`. `matchEquipmentId()` matches the node name prefix against the 14 `EquipmentId` keys (`BESS-A1` through `FIRE-PUMP`).

During rendering, `SceneCanvas3D.tsx` joins each `ParsedProceduralItem.equipmentId` with `StationSnapshot.telemetryById` from `src/domain/telemetryEngine.ts`. When `THERMAL_RUNAWAY` fires on `BESS-A2`, the cabin's `isBeacon` ellipsoid switches to `#ef4444` with a 9 rad/s emissive pulse, a point light illuminates the surrounding fire lane, and `PowerFlowOverlay` turns the `BESS-A2 -> PCS-TX-A1 -> GIS-35KV` feeder lines red and dashed to show `QF01` breaker isolation.
