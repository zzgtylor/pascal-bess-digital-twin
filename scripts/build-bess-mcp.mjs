import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT_DIR = path.join(ROOT, 'public', 'data')

function createMcpClient() {
  const proc = spawn('npx', ['-y', '@pascal-app/cli', 'mcp', 'connect'], {
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  let nextId = 1
  let buffer = ''
  const pending = new Map()

  proc.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf8')
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.trim()) continue
      let msg
      try {
        msg = JSON.parse(line)
      } catch {
        continue
      }
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) reject(new Error(JSON.stringify(msg.error)))
        else resolve(msg.result)
      }
    }
  })

  function request(method, params = {}) {
    const id = nextId++
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
    })
  }

  function notify(method, params = {}) {
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n')
  }

  async function callTool(name, args = {}) {
    const res = await request('tools/call', { name, arguments: args })
    const textBlock = res?.content?.find((c) => c.type === 'text')
    let parsed = res?.structuredContent ?? null
    if (!parsed && textBlock?.text) {
      try {
        parsed = JSON.parse(textBlock.text)
      } catch {
        parsed = { rawText: textBlock.text }
      }
    }
    if (res?.isError) {
      throw new Error(`MCP tool ${name} failed: ${textBlock?.text ?? JSON.stringify(res)}`)
    }
    return parsed
  }

  return {
    async init() {
      await request('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'pascal-bess-mcp-builder', version: '1.0.0' },
      })
      notify('notifications/initialized')
    },
    callTool,
    close() {
      proc.kill()
    },
  }
}

const bessCabinDesign = {
  version: 1,
  name: '12.50MWh Twin Liquid-Cooled LFP Battery Block',
  description: 'Twin-container 12.50MWh LFP battery energy storage block with dual 60kW liquid cooling chillers, 12 rack doors, explosion relief panels, and status beacon.',
  classification: {
    category: 'storage',
    functionTags: ['cabinet'],
    tags: ['industrial', 'bess', 'outdoor'],
  },
  parameters: [
    { id: 'length', label: 'Cabin Length', default: 6.06, min: 5.5, max: 6.5, step: 0.02, unit: 'm', axis: 'x' },
    { id: 'depth', label: 'Cabin Depth', default: 2.44, min: 2.2, max: 2.8, step: 0.02, unit: 'm', axis: 'z' },
    { id: 'height', label: 'Cabin Height', default: 2.9, min: 2.6, max: 3.2, step: 0.05, unit: 'm', axis: 'y' },
  ],
  slots: [
    { id: 'plinth', label: 'Concrete Plinth', color: '#64748b' },
    { id: 'hull', label: 'Container Hull', color: '#e2e8f0', finish: 'metal' },
    { id: 'frame', label: 'Corner Frame', color: '#1e293b', finish: 'metal' },
    { id: 'chiller', label: 'Liquid Chiller', color: '#334155', finish: 'metal' },
    { id: 'accent', label: 'Safety Stripe', color: '#0ea5e9', finish: 'metal' },
    { id: 'beacon', label: 'Status Beacon', color: '#10b981', finish: 'glass' },
  ],
  parts: [
    {
      id: 'foundation',
      label: 'Concrete Plinth',
      count: 1,
      shapes: [
        {
          id: 'pad',
          primitive: 'box',
          slot: 'plinth',
          size: [{ op: 'add', args: ['length', 0.24] }, 0.22, { op: 'add', args: ['depth', 0.24] }],
          position: [0, 0.11, 0],
        },
      ],
    },
    {
      id: 'container_body',
      label: '20ft HC Enclosure',
      count: 1,
      shapes: [
        {
          id: 'main_hull',
          primitive: 'roundedBox',
          slot: 'hull',
          radius: 0.03,
          size: [{ op: 'sub', args: ['length', 0.7] }, { op: 'sub', args: ['height', 0.22] }, 'depth'],
          position: [0.35, { op: 'add', args: [0.22, { op: 'div', args: [{ op: 'sub', args: ['height', 0.22] }, 2] }] }, 0],
          support: true,
        },
        {
          id: 'stripe_bar',
          primitive: 'box',
          slot: 'accent',
          size: [{ op: 'sub', args: ['length', 0.66] }, 0.12, { op: 'add', args: ['depth', 0.03] }],
          position: [0.35, { op: 'sub', args: ['height', 0.28] }, 0],
        },
      ],
    },
    {
      id: 'liquid_chiller',
      label: '60kW Liquid Cooling HVAC Skid',
      count: 1,
      shapes: [
        {
          id: 'hvac_housing',
          primitive: 'roundedBox',
          slot: 'chiller',
          radius: 0.03,
          size: [0.68, { op: 'sub', args: ['height', 0.34] }, { op: 'sub', args: ['depth', 0.16] }],
          position: [{ op: 'sub', args: [0.02, { op: 'div', args: ['length', 2] }] }, { op: 'add', args: [0.22, { op: 'div', args: [{ op: 'sub', args: ['height', 0.34] }, 2] }] }, 0],
        },
        {
          id: 'fan_upper',
          primitive: 'cylinder',
          slot: 'frame',
          size: [0.58, 0.08, 0.58],
          rotation: [0, 0, 1.5708],
          position: [{ op: 'sub', args: [-0.32, { op: 'div', args: ['length', 2] }] }, 2.05, -0.48],
        },
        {
          id: 'fan_lower',
          primitive: 'cylinder',
          slot: 'frame',
          size: [0.58, 0.08, 0.58],
          rotation: [0, 0, 1.5708],
          position: [{ op: 'sub', args: [-0.32, { op: 'div', args: ['length', 2] }] }, 2.05, 0.48],
        },
      ],
    },
    {
      id: 'rack_doors',
      label: 'Battery Cluster Compartment Doors',
      count: 6,
      shapes: [
        {
          id: 'door_front',
          primitive: 'box',
          slot: 'frame',
          size: [0.76, 2.15, 0.04],
          position: [
            { op: 'add', args: [-1.75, { op: 'mul', args: ['index', 0.84] }] },
            1.42,
            { op: 'add', args: [{ op: 'div', args: ['depth', 2] }, 0.015] },
          ],
        },
        {
          id: 'door_back',
          primitive: 'box',
          slot: 'frame',
          size: [0.76, 2.15, 0.04],
          position: [
            { op: 'add', args: [-1.75, { op: 'mul', args: ['index', 0.84] }] },
            1.42,
            { op: 'sub', args: [0, { op: 'add', args: [{ op: 'div', args: ['depth', 2] }, 0.015] }] },
          ],
        },
      ],
    },
    {
      id: 'deflagration_vents',
      label: 'NFPA 68 Roof Deflagration Panels',
      count: 4,
      shapes: [
        {
          id: 'vent_hatch',
          primitive: 'box',
          slot: 'frame',
          size: [0.92, 0.06, 1.15],
          position: [
            { op: 'add', args: [-1.3, { op: 'mul', args: ['index', 1.12] }] },
            { op: 'add', args: ['height', 0.03] },
            0,
          ],
        },
      ],
    },
    {
      id: 'status_beacon',
      label: 'Multi-State Safety Beacon',
      count: 1,
      shapes: [
        {
          id: 'stalk',
          primitive: 'cylinder',
          slot: 'frame',
          size: [0.08, 0.18, 0.08],
          position: [{ op: 'sub', args: [{ op: 'div', args: ['length', 2] }, 0.18] }, { op: 'add', args: ['height', 0.09] }, { op: 'sub', args: [{ op: 'div', args: ['depth', 2] }, 0.18] }],
        },
        {
          id: 'dome',
          primitive: 'ellipsoid',
          slot: 'beacon',
          size: [0.16, 0.18, 0.16],
          position: [{ op: 'sub', args: [{ op: 'div', args: ['length', 2] }, 0.18] }, { op: 'add', args: ['height', 0.24] }, { op: 'sub', args: [{ op: 'div', args: ['depth', 2] }, 0.18] }],
        },
      ],
    },
  ],
  constraints: [],
}

const pcsTransformerSkidDesign = {
  version: 1,
  name: '12.5MW Dual-PCS and 35kV Transformer Skid',
  description: 'Integrated medium-voltage power conversion skid combining two 6.25MW outdoor PCS inverters with a 35kV oil-immersed step-up transformer and oil containment bund.',
  classification: {
    category: 'appliance',
    functionTags: ['utility'],
    tags: ['industrial', 'pcs', 'transformer'],
  },
  parameters: [
    { id: 'length', label: 'Skid Length', default: 6.2, min: 5.6, max: 6.8, step: 0.1, unit: 'm', axis: 'x' },
    { id: 'depth', label: 'Skid Depth', default: 2.6, min: 2.3, max: 3.0, step: 0.1, unit: 'm', axis: 'z' },
  ],
  slots: [
    { id: 'bund', label: 'Oil Containment Bund', color: '#475569' },
    { id: 'skid', label: 'Steel Skid Frame', color: '#0f172a', finish: 'metal' },
    { id: 'pcs', label: 'PCS Inverter Cabinet', color: '#cbd5e1', finish: 'metal' },
    { id: 'tx_tank', label: '35kV Transformer Tank', color: '#334155', finish: 'metal' },
    { id: 'bushing', label: 'HV Porcelain Bushing', color: '#92400e' },
    { id: 'accent', label: 'HV Warning Trim', color: '#f59e0b', finish: 'metal' },
  ],
  parts: [
    {
      id: 'base_skid',
      label: 'Containment Plinth and Skid',
      count: 1,
      shapes: [
        {
          id: 'oil_bund',
          primitive: 'box',
          slot: 'bund',
          size: [{ op: 'add', args: ['length', 0.3] }, 0.25, { op: 'add', args: ['depth', 0.3] }],
          position: [0, 0.125, 0],
        },
        {
          id: 'steel_frame',
          primitive: 'box',
          slot: 'skid',
          size: ['length', 0.16, 'depth'],
          position: [0, 0.33, 0],
          support: true,
        },
      ],
    },
    {
      id: 'pcs_cabinets',
      label: 'Dual 6.25MW Outdoor PCS Units',
      count: 2,
      shapes: [
        {
          id: 'inverter_box',
          primitive: 'roundedBox',
          slot: 'pcs',
          radius: 0.03,
          size: [1.45, 2.28, { op: 'sub', args: ['depth', 0.24] }],
          position: [{ op: 'add', args: [-2.15, { op: 'mul', args: ['index', 1.58] }] }, 1.55, 0],
        },
        {
          id: 'hv_stripe',
          primitive: 'box',
          slot: 'accent',
          size: [1.35, 0.08, { op: 'sub', args: ['depth', 0.2] }],
          position: [{ op: 'add', args: [-2.15, { op: 'mul', args: ['index', 1.58] }] }, 2.42, 0],
        },
      ],
    },
    {
      id: 'transformer_core',
      label: '35kV Oil-Immersed Transformer',
      count: 1,
      shapes: [
        {
          id: 'tank',
          primitive: 'box',
          slot: 'tx_tank',
          size: [1.75, 2.1, 1.55],
          position: [1.45, 1.46, 0],
        },
        {
          id: 'conservator',
          primitive: 'cylinder',
          slot: 'pcs',
          size: [0.52, 1.45, 0.52],
          rotation: [0, 0, 1.5708],
          position: [1.45, 2.82, -0.35],
        },
        {
          id: 'rmu_cabinet',
          primitive: 'roundedBox',
          slot: 'skid',
          radius: 0.02,
          size: [0.68, 1.95, 1.4],
          position: [2.68, 1.38, 0],
        },
      ],
    },
    {
      id: 'radiator_fins',
      label: 'Transformer Radiator Fin Banks',
      count: 7,
      shapes: [
        {
          id: 'fin_front',
          primitive: 'box',
          slot: 'tx_tank',
          size: [0.06, 1.65, 0.34],
          position: [{ op: 'add', args: [0.78, { op: 'mul', args: ['index', 0.22] }] }, 1.45, 0.96],
        },
        {
          id: 'fin_back',
          primitive: 'box',
          slot: 'tx_tank',
          size: [0.06, 1.65, 0.34],
          position: [{ op: 'add', args: [0.78, { op: 'mul', args: ['index', 0.22] }] }, 1.45, -0.96],
        },
      ],
    },
    {
      id: 'hv_bushings',
      label: '35kV Porcelain Bushings',
      count: 3,
      shapes: [
        {
          id: 'insulator',
          primitive: 'cylinder',
          slot: 'bushing',
          topScale: 0.65,
          size: [0.18, 0.62, 0.18],
          position: [{ op: 'add', args: [1.05, { op: 'mul', args: ['index', 0.4] }] }, 2.82, 0.32],
        },
      ],
    },
  ],
  constraints: [],
}

const floodlightMastDesign = {
  version: 1,
  name: 'Station Perimeter LED Floodlight & CCTV Mast',
  description: '8m galvanized steel lighting and thermal imaging camera mast for BESS yard perimeter surveillance.',
  classification: {
    category: 'lighting',
    functionTags: ['floor-lamp'],
    tags: ['industrial', 'lighting', 'security'],
  },
  parameters: [
    { id: 'mast_height', label: 'Mast Height', default: 7.5, min: 5.0, max: 10.0, step: 0.5, unit: 'm', axis: 'y' },
  ],
  slots: [
    { id: 'pole', label: 'Galvanized Mast', color: '#94a3b8', finish: 'metal' },
    { id: 'base', label: 'Concrete Pier', color: '#475569' },
    { id: 'lamp', label: 'LED Luminaire', color: '#f8fafc', finish: 'glass' },
  ],
  parts: [
    {
      id: 'mast_structure',
      label: 'Mast Pole and Base',
      count: 1,
      shapes: [
        { id: 'pier', primitive: 'box', slot: 'base', size: [0.65, 0.4, 0.65], position: [0, 0.2, 0] },
        {
          id: 'column',
          primitive: 'cylinder',
          slot: 'pole',
          topScale: 0.55,
          size: [0.22, { op: 'sub', args: ['mast_height', 0.4] }, 0.22],
          position: [0, { op: 'add', args: [0.4, { op: 'div', args: [{ op: 'sub', args: ['mast_height', 0.4] }, 2] }] }, 0],
        },
        {
          id: 'crossbar',
          primitive: 'box',
          slot: 'pole',
          size: [1.2, 0.08, 0.12],
          position: [0, 'mast_height', 0],
        },
      ],
    },
    {
      id: 'luminaires',
      label: 'Dual LED Floodlights',
      count: 2,
      shapes: [
        {
          id: 'head',
          primitive: 'box',
          slot: 'lamp',
          size: [0.36, 0.14, 0.26],
          rotation: [0.35, 0, 0],
          position: [{ op: 'add', args: [-0.38, { op: 'mul', args: ['index', 0.76] }] }, { op: 'add', args: ['mast_height', 0.08] }, 0.12],
        },
      ],
    },
  ],
  constraints: [],
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const mcp = createMcpClient()
  const toolCalls = []

  async function run(name, args = {}) {
    const started = Date.now()
    const result = await mcp.callTool(name, args)
    toolCalls.push({ tool: name, durationMs: Date.now() - started })
    return result
  }

  try {
    await mcp.init()
    console.log('[MCP] Connected to local Pascal MCP server')

    const proj = await run('create_project', { name: '50MW / 100MWh Grid-Scale BESS Digital Twin' }).catch(() => null)
    await run('clear_scene', { reason: 'Build clean 50MW / 100MWh grid-scale liquid-cooled BESS station from scratch' })

    const levelsInfo = await run('list_levels')
    const groundLevelId = levelsInfo?.levels?.[0]?.id
    if (!groundLevelId) throw new Error(`No ground level found: ${JSON.stringify(levelsInfo)}`)
    console.log('[MCP] Ground level:', groundLevelId)

    const initialScene = await run('get_scene')
    const siteNode = Object.values(initialScene?.nodes ?? {}).find((n) => n?.type === 'site')
    if (siteNode?.id) {
      await run('apply_patch', {
        patches: [
          {
            op: 'update',
            id: siteNode.id,
            data: {
              polygon: {
                type: 'polygon',
                points: [
                  [-30, -23],
                  [30, -23],
                  [30, 23],
                  [-30, 23],
                ],
              },
            },
          },
        ],
      })
    }

    await run('design_brief', {
      source: 'open',
      axes: {
        action: { kind: 'open', design: 'Construct a 50MW / 100MWh grid-scale liquid-cooled LFP battery energy storage station compound' },
        size: { kind: 'open', design: '52m by 38m fenced industrial compound with two 50MWh fire compartments and 4.5m perimeter fire lane' },
        form: {
          kind: 'open',
          design: 'Modular containerized yard paired with flat-roofed reinforced concrete GIS and fire pump buildings',
          massing: { plan: 'detached', volumes: 2, heights: 'several' },
        },
        facade: {
          kind: 'open',
          design: 'Corrugated steel containers in light slate with cyan HV stripes and concrete utility control rooms',
          treatment: { cladding: ['metal', 'stone'], bands: ['base', 'cornice'], elements: ['entrance'], rhythm: 'regular' },
        },
        pieces: { kind: 'open', design: 'Eight 12.50MWh twin battery blocks, four 12.5MW PCS step-up transformer skids, and four floodlight masts' },
        openings: { kind: 'open', design: 'Double steel equipment doors and blast-resistant SCADA observation windows overlooking the yard' },
        style: { kind: 'open', design: 'Utilitarian modern grid-scale renewable energy infrastructure compliant with NFPA 855 and GB 51048' },
        materials: { kind: 'open', design: 'Powder-coated steel, cast concrete plinths, galvanized security fencing, and porcelain HV bushings' },
        dressing: { kind: 'open', design: 'Perimeter LED floodlight masts, multi-state safety beacons, deflagration panels, and radiator banks' },
      },
      vision: 'Grid-scale 50MW / 100MWh liquid-cooled LFP battery energy storage station engineered to GB 51048 and NFPA 855 fire compartment spacing with 35kV GIS control house, clean-agent fire pump room, 8 battery cabins, and 4 PCS step-up transformer skids.',
      beyond: {
        textiles: { none: 'Industrial utility substation and outdoor battery compound with anti-static dielectric surfaces' },
        light: ['Four 7.5m perimeter LED floodlight and thermal CCTV masts around the fire lane corners', 'Multi-state safety beacon domes on every BESS cabin'],
        windows: ['Double-glazed blast-resistant SCADA observation windows overlooking battery yard'],
        walls: ['High-voltage 35kV hazard stripes and fire zone numbering plaques'],
        floor: ['4.5m perimeter asphalt fire lane and dielectric crushed gravel yard pads'],
        plants: { none: 'Vegetation-free gravel firebreak required by NFPA 855 around battery enclosures' },
        objects: ['Eight 12.50MWh twin liquid-cooled LFP blocks', 'Four 12.5MW Dual-PCS and 35kV step-up transformer skids'],
        smallFurniture: ['SCADA engineering operator console and protection relay panels inside GIS building'],
      },
      rooms: [
        {
          name: '35kV GIS & SCADA Control Building',
          use: 'office',
          distinct: 'High-voltage gas-insulated switchgear hall and SCADA monitoring control room overlooking the battery yard',
          finishes: { floor: 'Anti-static epoxy concrete slab', walls: 'Fire-rated precast concrete panels', tiled: false, skirting: true },
          pieces: ['35kV GIS switchgear bays', 'SCADA dual-monitor operator desk', 'IEC 61850 protection relay cabinet'],
        },
        {
          name: 'Perfluorohexanone & Fire Water Mist Pump House',
          use: 'other',
          distinct: 'Dedicated clean-agent cylinder bank and high-pressure water mist pump room serving Fire Zones A and B',
          finishes: { floor: 'Sealed industrial concrete', walls: '2-hour fire-rated concrete block', tiled: false, skirting: false },
          pieces: ['Perfluorohexanone cylinder manifold', 'High-pressure mist pump skid', 'Fire alarm control panel'],
        },
      ],
    })

    console.log('[MCP] Validating procedural industrial equipment designs...')
    const valCabin = await run('validate_design', { design: bessCabinDesign })
    const valSkid = await run('validate_design', { design: pcsTransformerSkidDesign })
    const valMast = await run('validate_design', { design: floodlightMastDesign })

    if (!valCabin?.valid || !valSkid?.valid || !valMast?.valid) {
      throw new Error(
        `Design validation failed:\nCabin=${JSON.stringify(valCabin)}\nSkid=${JSON.stringify(valSkid)}\nMast=${JSON.stringify(valMast)}`
      )
    }
    console.log(
      `[MCP] Designs valid! Triangles -> Cabin: ${valCabin?.measurements?.triangles?.budget ?? 'ok'}, Skid: ${valSkid?.measurements?.triangles?.budget ?? 'ok'}`
    )

    const fenceRes = await run('add_fence', {
      levelId: groundLevelId,
      style: 'slat',
      height: 2.4,
      closed: true,
      points: [
        [-26, -19],
        [26, -19],
        [26, 19],
        [-26, 19],
      ],
    })

    const yardPad = await run('create_room', {
      levelId: groundLevelId,
      name: '4.5m Ring Fire Lane & Dielectric Gravel Yard',
      outdoor: true,
      color: '#334155',
      polygon: [
        [-24.5, -17.5],
        [24.5, -17.5],
        [24.5, 17.5],
        [-24.5, 17.5],
      ],
    })

    const controlRoom = await run('create_room', {
      levelId: groundLevelId,
      name: '35kV GIS & SCADA Control Building',
      color: '#0284c7',
      wallHeight: 4.2,
      wallThickness: 0.28,
      polygon: [
        [-22.5, -14.5],
        [-13.0, -14.5],
        [-13.0, -4.5],
        [-22.5, -4.5],
      ],
      doors: [
        { wallIndex: 1, t: 0.3 },
        { wallIndex: 2, t: 0.5 },
      ],
      windows: [
        { wallIndex: 1, t: 0.72 },
        { wallIndex: 0, t: 0.5 },
      ],
    })

    const fireRoom = await run('create_room', {
      levelId: groundLevelId,
      name: 'Perfluorohexanone & Fire Water Mist Pump House',
      color: '#dc2626',
      wallHeight: 3.6,
      wallThickness: 0.25,
      polygon: [
        [-22.5, 5.5],
        [-14.5, 5.5],
        [-14.5, 13.5],
        [-22.5, 13.5],
      ],
      doors: [{ wallIndex: 1, t: 0.5 }],
      windows: [{ wallIndex: 2, t: 0.5 }],
    })

    await run('create_roof', {
      levelId: groundLevelId,
      roofType: 'flat',
      pitch: 0,
      overhang: 0.25,
      fasciaHeight: 0.35,
      name: 'Station Utility Buildings Parapet Roof',
    })

    const allWallIds = [
      ...(controlRoom?.wallIds ?? []),
      ...(fireRoom?.wallIds ?? []),
    ].filter(Boolean)
    if (allWallIds.length > 0) {
      await run('paint', {
        targets: allWallIds,
        materialName: 'Precast Fire-Rated Concrete Wall',
        material: {
          preset: 'concrete',
          properties: { color: '#cbd5e1', roughness: 0.72, metalness: 0.06 },
        },
      })
    }
    const floorTargets = [
      { id: yardPad?.zoneId, name: 'Asphalt & Dielectric Gravel Yard', color: '#334155', roughness: 0.88 },
      { id: controlRoom?.zoneId, name: 'Anti-Static Epoxy Control Floor', color: '#475569', roughness: 0.38 },
      { id: fireRoom?.zoneId, name: 'Sealed Industrial Pump Room Slab', color: '#64748b', roughness: 0.65 },
    ]
    for (const ft of floorTargets) {
      if (!ft.id) continue
      await run('set_zone_intent', {
        zoneId: ft.id,
        patch: {
          floor: {
            finish: {
              preset: 'concrete',
              properties: { color: ft.color, roughness: ft.roughness, metalness: 0.04 },
            },
          },
        },
      })
    }

    const cabinPlacements = [
      { code: 'BESS-A1', name: 'BESS-A1 (Zone A · Cluster 1-24 · 12.50MWh)', zone: 'Fire Zone A (North 50MWh)', pos: [-4.5, 0, -12.5], rot: 0 },
      { code: 'BESS-A2', name: 'BESS-A2 (Zone A · Cluster 25-48 · 12.50MWh)', zone: 'Fire Zone A (North 50MWh)', pos: [5.6, 0, -12.5], rot: 0 },
      { code: 'BESS-A3', name: 'BESS-A3 (Zone A · Cluster 49-72 · 12.50MWh)', zone: 'Fire Zone A (North 50MWh)', pos: [-4.5, 0, -5.8], rot: 0 },
      { code: 'BESS-A4', name: 'BESS-A4 (Zone A · Cluster 73-96 · 12.50MWh)', zone: 'Fire Zone A (North 50MWh)', pos: [5.6, 0, -5.8], rot: 0 },
      { code: 'BESS-B1', name: 'BESS-B1 (Zone B · Cluster 97-120 · 12.50MWh)', zone: 'Fire Zone B (South 50MWh)', pos: [-4.5, 0, 5.8], rot: 0 },
      { code: 'BESS-B2', name: 'BESS-B2 (Zone B · Cluster 121-144 · 12.50MWh)', zone: 'Fire Zone B (South 50MWh)', pos: [5.6, 0, 5.8], rot: 0 },
      { code: 'BESS-B3', name: 'BESS-B3 (Zone B · Cluster 145-168 · 12.50MWh)', zone: 'Fire Zone B (South 50MWh)', pos: [-4.5, 0, 12.5], rot: 0 },
      { code: 'BESS-B4', name: 'BESS-B4 (Zone B · Cluster 169-192 · 12.50MWh)', zone: 'Fire Zone B (South 50MWh)', pos: [5.6, 0, 12.5], rot: 0 },
    ]

    const placedEquipment = []

    for (const c of cabinPlacements) {
      const res = await run('place_design', {
        design: bessCabinDesign,
        hostId: groundLevelId,
        position: c.pos,
        rotation: c.rot,
        name: c.name,
      })
      placedEquipment.push({
        code: c.code,
        kind: 'bess_cabin',
        nodeId: res?.nodeId ?? res?.id ?? null,
        name: c.name,
        fireZone: c.zone,
        position: c.pos,
        dimensions: [6.06, 2.9, 2.44],
      })
    }

    const skidPlacements = [
      { code: 'PCS-TX-A1', name: 'PCS-TX-A1 (12.5MW Dual-PCS + 35kV Step-Up)', zone: 'Fire Zone A (North 50MWh)', pos: [17.8, 0, -12.5] },
      { code: 'PCS-TX-A2', name: 'PCS-TX-A2 (12.5MW Dual-PCS + 35kV Step-Up)', zone: 'Fire Zone A (North 50MWh)', pos: [17.8, 0, -5.8] },
      { code: 'PCS-TX-B1', name: 'PCS-TX-B1 (12.5MW Dual-PCS + 35kV Step-Up)', zone: 'Fire Zone B (South 50MWh)', pos: [17.8, 0, 5.8] },
      { code: 'PCS-TX-B2', name: 'PCS-TX-B2 (12.5MW Dual-PCS + 35kV Step-Up)', zone: 'Fire Zone B (South 50MWh)', pos: [17.8, 0, 12.5] },
    ]

    for (const s of skidPlacements) {
      const res = await run('place_design', {
        design: pcsTransformerSkidDesign,
        hostId: groundLevelId,
        position: s.pos,
        rotation: 0,
        name: s.name,
      })
      placedEquipment.push({
        code: s.code,
        kind: 'pcs_skid',
        nodeId: res?.nodeId ?? res?.id ?? null,
        name: s.name,
        fireZone: s.zone,
        position: s.pos,
        dimensions: [6.2, 3.13, 2.6],
      })
    }

    placedEquipment.push(
      {
        code: 'GIS-35KV',
        kind: 'gis_building',
        nodeId: controlRoom?.zoneId ?? null,
        name: '35kV GIS & SCADA Control Building',
        fireZone: 'MV Substation & Control Zone',
        position: [-17.75, 0, -9.5],
        dimensions: [9.5, 4.2, 10.0],
      },
      {
        code: 'FIRE-PUMP',
        kind: 'fire_station',
        nodeId: fireRoom?.zoneId ?? null,
        name: 'Perfluorohexanone & Fire Water Mist Pump House',
        fireZone: 'Safety & Fire Protection Zone',
        position: [-18.5, 0, 9.5],
        dimensions: [8.0, 3.6, 8.0],
      }
    )

    const mastCorners = [
      [-23.5, 0, -16.5],
      [23.5, 0, -16.5],
      [23.5, 0, 16.5],
      [-23.5, 0, 16.5],
    ]
    for (let i = 0; i < mastCorners.length; i++) {
      await run('place_design', {
        design: floodlightMastDesign,
        hostId: groundLevelId,
        position: mastCorners[i],
        rotation: i < 2 ? 0 : Math.PI,
        name: `Perimeter Floodlight & Thermal CCTV Mast #${i + 1}`,
      })
    }

    const verification = await run('verify_scene')
    const collisions = await run('check_collisions').catch(() => null)
    const exported = await run('export_json', { pretty: true })
    const existingScenes = await run('list_scenes').catch(() => ({ scenes: [] }))
    const targetId = 'bess-50mw-100mwh-twin'
    const existing = existingScenes?.scenes?.find((s) => s.id === targetId)
    const saved = await run('save_scene', {
      id: targetId,
      name: '50MW / 100MWh Grid-Scale BESS Digital Twin',
      saveMode: 'checkpoint',
      replace: true,
      ...(existing?.version ? { expectedVersion: existing.version } : {}),
    })
    const status = await run('get_project_status').catch(() => null)

    const sceneJsonStr = typeof exported === 'string' ? exported : exported?.json ?? JSON.stringify(exported, null, 2)
    const buildPath = path.join(OUT_DIR, 'bess-station-build.json')
    fs.writeFileSync(buildPath, sceneJsonStr)

    const exportedObj = typeof exported === 'string' ? JSON.parse(exported) : JSON.parse(exported?.json ?? '{}')
    const graphNodes = Object.values(exportedObj?.nodes ?? {})
    for (const eq of placedEquipment) {
      if (!eq.nodeId) {
        const match = graphNodes.find((n) => n?.name === eq.name)
        if (match?.id) eq.nodeId = match.id
      }
    }

    const proceduralBoxes = placedEquipment
      .filter((e) => e.kind === 'bess_cabin' || e.kind === 'pcs_skid')
      .map((e) => ({
        code: e.code,
        minX: e.position[0] - e.dimensions[0] / 2,
        maxX: e.position[0] + e.dimensions[0] / 2,
        minZ: e.position[2] - e.dimensions[2] / 2,
        maxZ: e.position[2] + e.dimensions[2] / 2,
      }))
    const proceduralOverlaps = []
    for (let i = 0; i < proceduralBoxes.length; i++) {
      for (let j = i + 1; j < proceduralBoxes.length; j++) {
        const a = proceduralBoxes[i]
        const b = proceduralBoxes[j]
        if (a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ) {
          proceduralOverlaps.push([a.code, b.code])
        }
      }
    }

    const manifest = {
      generatedAt: new Date().toISOString(),
      generator: 'scripts/build-bess-mcp.mjs',
      mcpTransport: 'npx @pascal-app/cli mcp connect (stdio JSON-RPC 2.0)',
      pascalVersion: '1.1.6',
      project: { ...(proj ?? saved), exportedNodeCount: graphNodes.length },
      projectStatus: status,
      toolCallCount: toolCalls.length,
      toolCalls,
      compliance: {
        standard: 'GB 51048-2014 (Rev) / NFPA 855 Grid-Scale Li-ion BESS Layout',
        siteLotAreaSqM: 60 * 46,
        fencedCompoundAreaSqM: 52 * 38,
        ringFireLaneWidthM: 4.5,
        interCabinEndToEndClearanceM: +(5.6 - -4.5 - 6.06).toFixed(2),
        interCabinSideToSideClearanceM: +(12.5 - 5.8 - 2.44).toFixed(2),
        interZoneFireBreakM: +(5.8 - -5.8 - 2.44).toFixed(2),
        cabinToTransformerClearanceM: +(17.8 - 5.6 - 6.06 / 2 - 6.2 / 2).toFixed(2),
        proceduralItemAabbChecked: proceduralBoxes.length,
        proceduralItemAabbOverlaps: proceduralOverlaps.length,
      },
      verification,
      collisions,
      fenceId: fenceRes?.fenceIds ?? null,
      yardZoneId: yardPad?.zoneId ?? null,
      equipment: placedEquipment,
    }

    const manifestPath = path.join(OUT_DIR, 'bess-mcp-manifest.json')
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
    console.log('[MCP] Wrote Pascal build JSON ->', buildPath)
    console.log('[MCP] Wrote MCP manifest ->', manifestPath)
    console.log('[MCP] Clearances (m):', manifest.compliance)
    console.log('[MCP] Total MCP calls:', toolCalls.length)
  } finally {
    mcp.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
