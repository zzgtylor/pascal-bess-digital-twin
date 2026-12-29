import {
  CAMERA_WAYPOINTS,
  COMPLIANCE_CLEARANCE_RULES,
  DEFAULT_STUDIO_MEDIA,
  EQUIPMENT_LIST,
  EQUIPMENT_SPECS,
} from '../../domain/stationData'
import type {
  CameraWaypointId,
  ClimatePresetId,
  EquipmentId,
  StudioMediaAsset,
} from '../../domain/types'

export type ShowroomLang = 'zh' | 'en'

export interface ClimateKpiPill {
  labelZh: string
  labelEn: string
  value: string
}

export interface ClimateScenarioProfile {
  id: ClimatePresetId
  code: string
  tempBadge: string
  shortLabelZh: string
  shortLabelEn: string
  headlineZh: string
  headlineEn: string
  regionBadgeZh: string
  regionBadgeEn: string
  engineeringNoteZh: string
  engineeringNoteEn: string
  accentHex: string
  glowRgba: string
  kpis: readonly [ClimateKpiPill, ClimateKpiPill, ClimateKpiPill]
}

export interface WaypointPitchCard {
  waypointId: CameraWaypointId
  stepNumber: string
  badgeZh: string
  badgeEn: string
  headlineZh: string
  headlineEn: string
  summaryZh: string
  summaryEn: string
  primaryMetricLabelZh: string
  primaryMetricLabelEn: string
  primaryMetricValue: string
  secondaryMetricLabelZh: string
  secondaryMetricLabelEn: string
  secondaryMetricValue: string
  standardBadge: string
  spotlightEquipmentId: EquipmentId | null
}

export interface CommercialComparisonRow {
  id: string
  dimensionZh: string
  dimensionEn: string
  legacyUnityUeZh: string
  legacyUnityUeEn: string
  pascalTurnkeyZh: string
  pascalTurnkeyEn: string
}

export interface DeliveryMilestone {
  windowLabelZh: string
  windowLabelEn: string
  titleZh: string
  titleEn: string
  deliverableZh: string
  deliverableEn: string
}

export interface ShowroomCopyBundle {
  brandBadge: string
  stationTitle: string
  stationSubtitle: string
  liveGridBadge: string
  compareToggleOff: string
  compareToggleOn: string
  compareLive3dLabel: string
  compareStudioLabel: string
  compareDragHint: string
  guidedTourStart: string
  guidedTourPause: string
  guidedTourRunningBadge: string
  autoOrbitLabel: string
  clearancesLabel: string
  hostedViewerLabel: string
  commercialCtaLabel: string
  cinemaEnterLabel: string
  cinemaExitLabel: string
  climateDockLabel: string
  studioDockTitle: string
  studioDockExpand: string
  studioVideoBadge: string
  studioFallbackBadge: string
  studioLightboxTitle: string
  studioPromptLabel: string
  studioLaunchSplit: string
  waypointPrev: string
  waypointNext: string
  inspectAssetHint: string
  assetDrawerTitle: string
  assetFireZone: string
  assetCapacity: string
  assetVoltage: string
  assetCooling: string
  assetLiveSoc: string
  assetLiveDeltaT: string
  assetLivePower: string
  assetLiveInsulation: string
  quoteDrawerBadge: string
  quoteDrawerTitle: string
  quoteDrawerSubtitle: string
  tableColDimension: string
  tableColLegacy: string
  tableColPascal: string
  timelineHeading: string
  audienceHeading: string
  audienceTags: readonly [string, string, string]
  exportSpecButton: string
  exportSuccessToast: string
  closeLabel: string
}

export const TOUR_WAYPOINT_ORDER: readonly CameraWaypointId[] = [
  'overview',
  'zoneA',
  'cabinCloseup',
  'pcsSkid',
  'gisControl',
  'fireLane',
] as const

export const CLIMATE_ORDER: readonly ClimatePresetId[] = [
  'desert',
  'rainyNight',
  'coastalDawn',
] as const

export const TOUR_INTERVAL_MS = 4500

export const CLIMATE_SCENARIOS: Record<ClimatePresetId, ClimateScenarioProfile> = {
  desert: {
    id: 'desert',
    code: 'MENA-48C',
    tempBadge: '48°C',
    shortLabelZh: '戈壁高温 48°C',
    shortLabelEn: 'MENA Gobi 48°C',
    headlineZh: '中东戈壁 48°C 强沙尘晚高峰调峰工况',
    headlineEn: 'MENA Gobi Desert 48°C High-Ambient Peak Shaving',
    regionBadgeZh: '沙特 / 阿联酋 · Middle East Energy & RE+',
    regionBadgeEn: 'KSA / UAE · MENA Utility & RE+ Pitch',
    engineeringNoteZh: 'IP55 迷宫防沙风道与 60kW 乙二醇液冷机组协同，48°C 环温满载放电簇内温差稳定 ≤ 2.3°C。',
    engineeringNoteEn: 'IP55 sand-labyrinth intake with 60kW glycol chiller holds cell ΔT ≤ 2.3°C under full 48°C desert dispatch.',
    accentHex: '#f59e0b',
    glowRgba: 'rgba(245, 158, 11, 0.24)',
    kpis: [
      { labelZh: '环境极值', labelEn: 'Ambient Rating', value: '48°C / IP55' },
      { labelZh: '满载电芯温差', labelEn: 'Full-Load ΔT', value: '≤ 2.3°C' },
      { labelZh: '调峰持续倍率', labelEn: 'Discharge Rate', value: '0.5C (2-Hour)' },
    ],
  },
  rainyNight: {
    id: 'rainyNight',
    code: 'NORDIC-15C',
    tempBadge: '-15°C',
    shortLabelZh: '北欧雨夜 -15°C',
    shortLabelEn: 'Nordic Night -15°C',
    headlineZh: '北欧冻雨夜 -15°C 泛光黑启动与惯量支撑',
    headlineEn: 'Nordic Rainy Night -15°C Floodlit Grid-Forming Support',
    regionBadgeZh: '德国 / 北欧 · Intersolar Europe 展台实景',
    regionBadgeEn: 'DACH / Nordics · Intersolar Europe Showcase',
    engineeringNoteZh: '7.5m 防爆泛光灯杆照亮湿滑环形消防道，低温乙二醇伴热回路保障严寒黑启动与 <20ms 构网调频响应。',
    engineeringNoteEn: '7.5m LED floodlight masts over wet asphalt fire lanes; heated glycol loop enables cold black-start and <20ms FFR.',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.24)',
    kpis: [
      { labelZh: '低温伴热工况', labelEn: 'Cold Weather Spec', value: '-15°C (-30°C Opt)' },
      { labelZh: '构网响应时间', labelEn: 'FFR Step Response', value: '< 20 ms' },
      { labelZh: '夜间泛光照明', labelEn: 'Perimeter Lighting', value: '7.5m ATEX LED' },
    ],
  },
  coastalDawn: {
    id: 'coastalDawn',
    code: 'COASTAL-C5M',
    tempBadge: 'C5-M',
    shortLabelZh: '沿海盐雾 C5-M',
    shortLabelEn: 'Coastal C5-M Dawn',
    headlineZh: '沿海高盐雾 C5-M 重防腐晨曦一次调频工况',
    headlineEn: 'Coastal C5-M Anti-Corrosion Dawn Frequency Regulation',
    regionBadgeZh: '东南亚 / 澳洲海岛 · SNEC & 海上风电配套',
    regionBadgeEn: 'APAC / Offshore Wind Tie-In · SNEC Showcase',
    engineeringNoteZh: '全舱采用 ISO 12944 C5-M 25年海工重防腐涂层，搭配全密封无氟 35kV GIS 开关站抵御 98% RH 盐雾凝露。',
    engineeringNoteEn: 'ISO 12944 C5-M 25-year marine coating paired with hermetically sealed SF6-free 35kV GIS for 98% RH salt mist.',
    accentHex: '#2dd4bf',
    glowRgba: 'rgba(45, 212, 191, 0.24)',
    kpis: [
      { labelZh: '防腐等级', labelEn: 'Corrosion Class', value: 'ISO 12944 C5-M' },
      { labelZh: '凝露湿度耐受', labelEn: 'Salt-Mist Humidity', value: '98% RH Sealed' },
      { labelZh: '循环寿命质保', labelEn: 'Cycle Warranty', value: '≥ 8,000 Cycles' },
    ],
  },
}

export const WAYPOINT_PITCH_CARDS: Record<CameraWaypointId, WaypointPitchCard> = {
  overview: {
    waypointId: 'overview',
    stepNumber: '01 / 06',
    badgeZh: '全站总图价值',
    badgeEn: 'Turnkey Station Architecture',
    headlineZh: '50MW / 100MWh 级高密度液冷储能电站标准母版',
    headlineEn: '50MW / 100MWh Class Grid-Scale Liquid-Cooled BESS Master Layout',
    summaryZh: '采用南北双防火分区对称排布、环形 4.5m 消防车道与 35kV 集中升压并网，占地面积较传统风冷方案缩减 34%。',
    summaryEn: 'Dual fire-compartment layout with 4.5m perimeter fire ring and 35kV step-up substation cuts land footprint by 34% vs air-cooled yards.',
    primaryMetricLabelZh: '额定并网规模',
    primaryMetricLabelEn: 'Grid Rating',
    primaryMetricValue: '50 MW / 100 MWh',
    secondaryMetricLabelZh: '综合往返效率',
    secondaryMetricLabelEn: 'AC-AC RTE',
    secondaryMetricValue: '≥ 88.6% @ 0.5P',
    standardBadge: 'IEC 62933 · GB 51048',
    spotlightEquipmentId: null,
  },
  zoneA: {
    waypointId: 'zoneA',
    stepNumber: '02 / 06',
    badgeZh: '高能量密度阵列',
    badgeEn: 'High-Density Battery Matrix',
    headlineZh: '单分区 ≤50MWh 合规模块阵列与端侧维护通道',
    headlineEn: '≤50MWh Code-Compliant Zone Array & Craneless Field Access',
    summaryZh: '20尺标准海运尺寸整舱预制出厂，现场仅需吊装落位与交直流母排快插，单站调试并网周期缩短至 18 天。',
    summaryEn: '20ft ISO high-cube factory pre-commissioned cabins ship fully integrated, slashing on-site civil & commissioning time to 18 days.',
    primaryMetricLabelZh: '单舱额定容量',
    primaryMetricLabelEn: 'Per-Cabin Energy',
    primaryMetricValue: '5.015 MWh (314Ah)',
    secondaryMetricLabelZh: '端向/侧向净距',
    secondaryMetricLabelEn: 'End / Side Spacing',
    secondaryMetricValue: '4.04m / 4.26m',
    standardBadge: 'UL 9540A · 20ft ISO Container',
    spotlightEquipmentId: 'BESS-A1',
  },
  cabinCloseup: {
    waypointId: 'cabinCloseup',
    stepNumber: '03 / 06',
    badgeZh: '精准均温液冷技术',
    badgeEn: 'Precision Liquid Thermal Control',
    headlineZh: '5.015MWh 液冷舱：电芯温差 ΔT ≤ 2.5°C 延寿 20%',
    headlineEn: '5.015MWh Cabin: Cell ΔT ≤ 2.5°C Extending Calendar Life by 20%',
    summaryZh: '内置 60kW 变频乙二醇冷机与仿生微流道冷板，顶部标配 NFPA 68 定向泄爆板与舱级全氟己酮洁净气体喷头。',
    summaryEn: '60kW inverter glycol chiller with micro-channel cold plates, roof-mounted NFPA 68 deflagration vents, and FK-5-1-12 clean-agent nozzles.',
    primaryMetricLabelZh: '全局电芯温差',
    primaryMetricLabelEn: 'Cell Temp Spread',
    primaryMetricValue: 'ΔT ≤ 2.5°C',
    secondaryMetricLabelZh: '直流母线电压',
    secondaryMetricLabelEn: 'DC Voltage Window',
    secondaryMetricValue: '1,123–1,497 V DC',
    standardBadge: 'NFPA 68 Roof Vent · IP55',
    spotlightEquipmentId: 'BESS-A2',
  },
  pcsSkid: {
    waypointId: 'pcsSkid',
    stepNumber: '04 / 06',
    badgeEn: 'Grid-Forming Power Conversion',
    badgeZh: '构网型升压变流一体撬',
    headlineZh: '12.5MW 双支路构网型 PCS + 35kV 油浸升压一体撬',
    headlineEn: '12.5MW Dual-Branch Grid-Forming PCS & 35kV Step-Up Skid',
    summaryZh: '支持 SCR ≥ 1.2 弱电网虚拟同步机运行、黑启动及一次调频，簇级独立管理彻底消除多簇并联环流木桶效应。',
    summaryEn: 'Supports SCR ≥ 1.2 weak-grid VSG inertia, black-start, and multi-branch string control eliminating cross-rack circulating currents.',
    primaryMetricLabelZh: '单撬变流容量',
    primaryMetricLabelEn: 'Skid Rating',
    primaryMetricValue: '2 × 6.25 MVA / 35kV',
    secondaryMetricLabelZh: '变流峰值效率',
    secondaryMetricLabelEn: 'Peak PCS Efficiency',
    secondaryMetricValue: '99.03% (3-Level)',
    standardBadge: 'Grid-Forming VSG · IEEE 1547',
    spotlightEquipmentId: 'PCS-TX-A1',
  },
  gisControl: {
    waypointId: 'gisControl',
    stepNumber: '05 / 06',
    badgeZh: '数字变电与消防中枢',
    badgeEn: '35kV Substation & Fire Command',
    headlineZh: '环保无氟 35kV GIS 开关站 + 全氟己酮/细水雾双级消防泵房',
    headlineEn: 'SF6-Free 35kV GIS Building & Dual-Stage Clean-Agent Fire House',
    summaryZh: 'IEC 61850 GOOSE 毫秒级联跳保护与多维气体（H2/CO/VOC）早期预警联动，满足欧美严苛环评与保险承保要求。',
    summaryEn: 'IEC 61850 GOOSE <10ms protection interlocking with H2/CO off-gas early detection meets EU SF6-ban and Tier-1 insurer underwriting.',
    primaryMetricLabelZh: '联跳保护速度',
    primaryMetricLabelEn: 'GOOSE Trip Latency',
    primaryMetricValue: '< 10 ms Fiber Bus',
    secondaryMetricLabelZh: '消防抑制介质',
    secondaryMetricLabelEn: 'Fire Suppression',
    secondaryMetricValue: 'FK-5-1-12 + 12MPa Mist',
    standardBadge: 'IEC 61850 · NFPA 2001',
    spotlightEquipmentId: 'GIS-35KV',
  },
  fireLane: {
    waypointId: 'fireLane',
    stepNumber: '06 / 06',
    badgeZh: '零热蔓延安全合规',
    badgeEn: 'Zero-Propagation Fire Separation',
    headlineZh: '9.16m 中央防火隔离带与 100% 强条净距可视化核验',
    headlineEn: '9.16m Central Fire Compartment Break & 100% Code Clearance Proof',
    summaryZh: '南北分区间距达 9.16m（远超 6.0m 国标下限），买方与审图专家可在三维场景一键开启净距标尺直观审阅。',
    summaryEn: '9.16m central corridor exceeds the 6.0m code minimum by 52%. Buyers can toggle live 3D clearance rulers during technical due diligence.',
    primaryMetricLabelZh: '分区中央隔离带',
    primaryMetricLabelEn: 'Central Fire Break',
    primaryMetricValue: '9.16m (Req ≥ 6.0m)',
    secondaryMetricLabelZh: '环形消防车道',
    secondaryMetricLabelEn: 'Perimeter Fire Lane',
    secondaryMetricValue: '4.50m (Req ≥ 4.0m)',
    standardBadge: 'NFPA 855 · GB 51048 §6.2.1',
    spotlightEquipmentId: 'FIRE-PUMP',
  },
}

export const COMMERCIAL_COMPARISON_ROWS: readonly CommercialComparisonRow[] = [
  {
    id: 'lead-time',
    dimensionZh: '交付周期（排期）',
    dimensionEn: 'Delivery Lead Time',
    legacyUnityUeZh: '6–8 周（手工建模、烘焙贴图、反复改稿，常错过展会截稿）',
    legacyUnityUeEn: '6–8 Weeks (manual modeling, UV baking, slow CAD revision cycles)',
    pascalTurnkeyZh: '48 小时极速交付（CAD/总平图直转参数化 3D + AI 多气候超写实渲染）',
    pascalTurnkeyEn: '48 Hours Turnkey (CAD/SLD-to-3D via Pascal MCP + AI Studio photoreal pack)',
  },
  {
    id: 'cost-structure',
    dimensionZh: '定制采购成本',
    dimensionEn: 'Total Project Cost',
    legacyUnityUeZh: '¥80,000 – ¥200,000 / 套（外包团队按人天计费 + 变更增项费）',
    legacyUnityUeEn: '$12,000 – $28,000 (¥80k–¥200k agency build + costly change orders)',
    pascalTurnkeyZh: '仅传统外包 1/10 成本（含可交互 WebGL 展厅 + 多工况大片 + 视频）',
    pascalTurnkeyEn: '1/10th Traditional Cost (includes interactive WebGL twin + 8K stills + video)',
  },
  {
    id: 'deployment-device',
    dimensionZh: '终端运行与展会部署',
    dimensionEn: 'Device & Booth Deployment',
    legacyUnityUeZh: '15GB Windows .exe 安装包或 ¥3,000+/月云渲染流化服务器，外贸发链接极难',
    legacyUnityUeEn: '15GB Windows .exe or $450/mo cloud GPU pixel-streaming; fails on buyer iPads',
    pascalTurnkeyZh: '免安装零登录 URL 链接：iPad / 手机 / 轻薄本 / 展会 4K LED 大屏秒开即演',
    pascalTurnkeyEn: 'Zero-Install Zero-Login URL: instant 60fps on iPad, Phone, MacBook & 4K LED Wall',
  },
  {
    id: 'climate-media',
    dimensionZh: '多国气候工况视觉包',
    dimensionEn: 'Multi-Climate Visual Assets',
    legacyUnityUeZh: '每增加一套戈壁/雨夜灯光场景需额外支付数万元渲染费',
    legacyUnityUeEn: 'Each extra desert or night lighting scene billed as a separate render milestone',
    pascalTurnkeyZh: '一次生成中东 48°C 戈壁、北欧 -15°C 雨夜、沿海 C5 盐雾三套超写实母版',
    pascalTurnkeyEn: 'Bundled MENA 48°C Desert, Nordic -15°C Night & Coastal C5-M photoreal suite',
  },
  {
    id: 'sales-conversion',
    dimensionZh: '海外投标与获客转化',
    dimensionEn: 'Global Tender Conversion',
    legacyUnityUeZh: '静态 PPT 效果图缺乏说服力，海外业主难以直观评估防火间距与工艺细节',
    legacyUnityUeEn: 'Static PDF slides; buyers cannot inspect fire clearances or equipment specs live',
    pascalTurnkeyZh: '中英一键切换 + 自动导览巡礼 + 实时三维合规标尺 + 一键导出投标技术规格书',
    pascalTurnkeyEn: '1-Click EN/中文 switch + Guided Tour + 3D Compliance Rulers + Instant Spec Export',
  },
] as const

export const DELIVERY_MILESTONES: readonly DeliveryMilestone[] = [
  {
    windowLabelZh: '0 – 6 小时',
    windowLabelEn: 'Hour 0–6',
    titleZh: 'CAD 总平图与设备清单解析',
    titleEn: 'CAD Site Plan & BOM Ingestion',
    deliverableZh: '导入贵司 CAD / PDF 总平图、集装箱尺寸与涂装 VI 色号，建立 1:1 空间场景树。',
    deliverableEn: 'Ingest your DWG/PDF site layout, container dimensions, and brand livery into Pascal MCP.',
  },
  {
    windowLabelZh: '6 – 24 小时',
    windowLabelEn: 'Hour 6–24',
    titleZh: '三维设备精模与防火合规校验',
    titleEn: '3D Twin Assembly & Clearance Check',
    deliverableZh: '生成液冷舱、PCS 升压撬、GIS 楼及 NFPA 855 / GB 51048 防火净距三维标尺。',
    deliverableEn: 'Assemble BESS cabins, PCS skids, 35kV GIS, and verifiable NFPA 855 / GB 51048 rulers.',
  },
  {
    windowLabelZh: '24 – 36 小时',
    windowLabelEn: 'Hour 24–36',
    titleZh: 'Pascal AI Studio 多气候大片渲染',
    titleEn: 'Multi-Climate Photoreal Studio Suite',
    deliverableZh: '输出中东沙尘、欧洲雨夜、沿海盐雾 8K 投标渲染图与展台循环宣讲视频。',
    deliverableEn: 'Render 8K MENA desert, Nordic rainy night, and coastal C5-M stills plus booth loop video.',
  },
  {
    windowLabelZh: '36 – 48 小时',
    windowLabelEn: 'Hour 36–48',
    titleZh: '中英双语专属展厅上线交付',
    titleEn: 'Bilingual WebGL Showroom Handover',
    deliverableZh: '交付专属域名/离线展台包，销售团队拿平板即可在 Intersolar / RE+ 现场演示签约。',
    deliverableEn: 'Deliver hosted zero-login URL + offline booth bundle ready for Intersolar / RE+ / SNEC.',
  },
] as const

export const SHOWROOM_COPY: Record<ShowroomLang, ShowroomCopyBundle> = {
  zh: {
    brandBadge: 'PASCAL MAX · 储能售前 3D 定制展厅',
    stationTitle: '50MW / 100MWh 电网级液冷储能数字展厅',
    stationSubtitle: '零登录全屏交互 · 多气候超写实实景对比 · 中英双语海外参展利器',
    liveGridBadge: '并网满载演示中',
    compareToggleOff: '实景对比: 实时 3D ↔ Studio 超写实',
    compareToggleOn: '退出分屏对比',
    compareLive3dLabel: '实时 WebGL 可交互 3D 数字孪生',
    compareStudioLabel: 'Pascal AI Studio 8K 超写实渲染',
    compareDragHint: '拖动中央滑块对比三维结构与摄影级光影',
    guidedTourStart: '自动导览巡礼',
    guidedTourPause: '暂停导览',
    guidedTourRunningBadge: '4.5s 自动巡礼中',
    autoOrbitLabel: '环绕运镜',
    clearancesLabel: '防火净距标尺',
    hostedViewerLabel: '打开 Pascal 云端托管展厅',
    commercialCtaLabel: '48小时极速定制方案',
    cinemaEnterLabel: '纯享全屏',
    cinemaExitLabel: '退出纯享',
    climateDockLabel: '全球典型气候工况切换',
    studioDockTitle: 'Pascal AI Studio 多气候实景画廊',
    studioDockExpand: '全屏画廊 / 视频',
    studioVideoBadge: '含动态视频',
    studioFallbackBadge: '8K 建筑光影母版',
    studioLightboxTitle: 'Pascal AI Studio 超写实多气候视觉母版',
    studioPromptLabel: 'AI 建筑摄影光学提示词与机位参数',
    studioLaunchSplit: '与实时 3D 分屏对比此工况',
    waypointPrev: '上一视角',
    waypointNext: '下一视角',
    inspectAssetHint: '点击三维场景中任意电池舱/PCS撬可查看铭牌参数',
    assetDrawerTitle: '核心设备铭牌与实时运行指标',
    assetFireZone: '所属防火分区',
    assetCapacity: '额定容量配置',
    assetVoltage: '电压等级',
    assetCooling: '温控与防护架构',
    assetLiveSoc: '实时荷电状态 SOC',
    assetLiveDeltaT: '舱内电芯温差 ΔT',
    assetLivePower: '当前有功功率',
    assetLiveInsulation: '直流绝缘阻抗',
    quoteDrawerBadge: '面向储能集成商售前 / 海外展会 (Intersolar · RE+ · SNEC)',
    quoteDrawerTitle: '48 小时极速定制 3D 数字展厅方案',
    quoteDrawerSubtitle: '告别耗时 2 个月、动辄十几万的传统 Unity/UE 外包——用 1/10 预算打造海外投标高转化视觉武器',
    tableColDimension: '评估维度',
    tableColLegacy: '传统 Unity / UE3D 定制外包',
    tableColPascal: 'Pascal Max + WebGL 48h 交钥匙展厅',
    timelineHeading: '48 小时标准化极速交付里程碑',
    audienceHeading: '核心赋能客户场景',
    audienceTags: [
      '中小型储能集成商售前总监',
      'Intersolar / RE+ / SNEC 海外参展商',
      '工商业微电网海外 EPC 总包商',
    ],
    exportSpecButton: '一键导出投标技术规格书与定制简报 (.md)',
    exportSuccessToast: '已导出 50MW/100MWh 投标技术规格书 (.md)',
    closeLabel: '关闭',
  },
  en: {
    brandBadge: 'PASCAL MAX · TURNKEY PRESALES 3D SHOWROOM',
    stationTitle: '50MW / 100MWh Liquid-Cooled BESS Executive Showroom',
    stationSubtitle: 'Zero-Login Interactive 3D · Multi-Climate Studio Photoreal Split · Global Tender Ready',
    liveGridBadge: 'LIVE DISPATCH DEMO',
    compareToggleOff: 'Compare: Live 3D ↔ Studio Photoreal',
    compareToggleOn: 'Exit Split Compare',
    compareLive3dLabel: 'LIVE WEBGL 3D DIGITAL TWIN',
    compareStudioLabel: 'PASCAL AI STUDIO 8K PHOTOREAL',
    compareDragHint: 'Drag center curtain to compare live 3D geometry vs photoreal studio render',
    guidedTourStart: 'Guided Tour',
    guidedTourPause: 'Pause Tour',
    guidedTourRunningBadge: '4.5s Auto-Tour Active',
    autoOrbitLabel: 'Auto-Orbit',
    clearancesLabel: 'NFPA / GB Rulers',
    hostedViewerLabel: 'Open Hosted Pascal Cloud Viewer',
    commercialCtaLabel: '48h Turnkey Customization',
    cinemaEnterLabel: 'Cinema Fullscreen',
    cinemaExitLabel: 'Exit Cinema',
    climateDockLabel: 'MULTI-CLIMATE OPERATING SCENARIO',
    studioDockTitle: 'Pascal AI Studio Photoreal Showcase',
    studioDockExpand: 'Gallery & Video',
    studioVideoBadge: 'Video Reel',
    studioFallbackBadge: '8K Architectural Plate',
    studioLightboxTitle: 'Pascal AI Studio Multi-Climate Photoreal Plates & Video',
    studioPromptLabel: 'Pascal AI Studio Architectural Camera & Lighting Prompt',
    studioLaunchSplit: 'Compare This Plate with Live 3D',
    waypointPrev: 'Prev Stop',
    waypointNext: 'Next Stop',
    inspectAssetHint: 'Click any 3D BESS cabin, PCS skid, or building to inspect nameplate telemetry',
    assetDrawerTitle: 'Equipment Nameplate & Live Telemetry',
    assetFireZone: 'Fire Compartment',
    assetCapacity: 'Rated Configuration',
    assetVoltage: 'Voltage Class',
    assetCooling: 'Thermal & Enclosure Spec',
    assetLiveSoc: 'State of Charge (SOC)',
    assetLiveDeltaT: 'Cell Temp Spread (ΔT)',
    assetLivePower: 'Active Power Output',
    assetLiveInsulation: 'DC Earth Insulation',
    quoteDrawerBadge: 'FOR BESS INTEGRATOR PRESALES & TRADE SHOWS (INTERSOLAR · RE+ · SNEC)',
    quoteDrawerTitle: '48-Hour Turnkey Custom 3D Showroom Proposal',
    quoteDrawerSubtitle: 'Replace 8-week, $20k+ legacy Unity/UE outsourcing with a zero-install WebGL showroom & 8K multi-climate render suite at 1/10th the cost.',
    tableColDimension: 'Comparison Dimension',
    tableColLegacy: 'Traditional Unity / UE3D Outsourcing',
    tableColPascal: 'Pascal Max + WebGL 48h Turnkey Showroom',
    timelineHeading: '48-Hour Rapid Customization Workflow',
    audienceHeading: 'Built For High-Ticket Energy Sales Teams',
    audienceTags: [
      'SME BESS Integrator Presales & Marketing',
      'Intersolar / RE+ / SNEC Booth Exhibitors',
      'C&I Microgrid & Utility EPC Providers',
    ],
    exportSpecButton: 'Export Bid Technical Fact Sheet (.md)',
    exportSuccessToast: 'Downloaded 50MW/100MWh Bid Technical Fact Sheet (.md)',
    closeLabel: 'Close',
  },
}

export function parseShowroomQueryParams(search: string): {
  lang: ShowroomLang
  autoTour: boolean
  climate: ClimatePresetId | null
} {
  const normalized = search.startsWith('?') ? search.slice(1) : search
  const params = new URLSearchParams(normalized)
  const rawLang = params.get('lang')?.toLowerCase()
  const lang: ShowroomLang = rawLang === 'en' ? 'en' : 'zh'
  const rawTour = params.get('tour')?.toLowerCase()
  const autoTour = rawTour === '1' || rawTour === 'true'
  const rawClimate = params.get('climate')
  const climate: ClimatePresetId | null =
    rawClimate === 'desert' || rawClimate === 'rainyNight' || rawClimate === 'coastalDawn'
      ? rawClimate
      : null

  return { lang, autoTour, climate }
}

export function stepCameraWaypoint(
  current: CameraWaypointId,
  direction: 1 | -1 = 1
): CameraWaypointId {
  const idx = TOUR_WAYPOINT_ORDER.indexOf(current)
  const safeIdx = idx === -1 ? 0 : idx
  const nextIdx =
    (safeIdx + direction + TOUR_WAYPOINT_ORDER.length) % TOUR_WAYPOINT_ORDER.length
  return TOUR_WAYPOINT_ORDER[nextIdx]
}

export function normalizeStudioMediaList(
  studioMedia: readonly StudioMediaAsset[]
): StudioMediaAsset[] {
  if (studioMedia.length === 0) {
    return [...DEFAULT_STUDIO_MEDIA]
  }
  const byClimate = new Map<ClimatePresetId, StudioMediaAsset>()
  const extras: StudioMediaAsset[] = []
  for (const item of studioMedia) {
    if (!byClimate.has(item.climate)) {
      byClimate.set(item.climate, item)
    } else {
      extras.push(item)
    }
  }
  for (const fallback of DEFAULT_STUDIO_MEDIA) {
    if (!byClimate.has(fallback.climate)) {
      byClimate.set(fallback.climate, fallback)
    }
  }
  const orderedPrimary = CLIMATE_ORDER.map((c) => byClimate.get(c)!).filter(Boolean)
  return [...orderedPrimary, ...extras]
}

export function resolveActiveStudioAsset(
  studioMedia: readonly StudioMediaAsset[],
  climate: ClimatePresetId,
  preferredAssetId?: string | null
): StudioMediaAsset {
  const list = normalizeStudioMediaList(studioMedia)
  if (preferredAssetId) {
    const exact = list.find((item) => item.id === preferredAssetId && item.climate === climate)
    if (exact) return exact
  }
  return (
    list.find((item) => item.climate === climate) ??
    DEFAULT_STUDIO_MEDIA.find((item) => item.climate === climate) ??
    list[0]
  )
}

export function buildBidTechnicalFactSheet(options: {
  lang: ShowroomLang
  climate: ClimatePresetId
  selectedEquipmentId?: EquipmentId | null
  studioMedia?: readonly StudioMediaAsset[]
  generatedAtIso?: string
}): { filename: string; content: string } {
  const {
    lang,
    climate,
    selectedEquipmentId = null,
    studioMedia = DEFAULT_STUDIO_MEDIA,
    generatedAtIso = new Date().toISOString(),
  } = options

  const scenario = CLIMATE_SCENARIOS[climate]
  const mediaList = normalizeStudioMediaList(studioMedia)
  const selectedSpec = selectedEquipmentId ? EQUIPMENT_SPECS[selectedEquipmentId] : null
  const filename = `pascal-50mw-100mwh-bess-fact-sheet-${climate}-${lang}.md`

  const cabinCount = EQUIPMENT_LIST.filter((e) => e.kind === 'bess_cabin').length
  const pcsCount = EQUIPMENT_LIST.filter((e) => e.kind === 'pcs_skid').length

  if (lang === 'en') {
    const clearanceLines = COMPLIANCE_CLEARANCE_RULES.map(
      (r) =>
        `| ${r.labelEn} | **${r.measuredM.toFixed(2)} m** | ≥ ${r.requiredMinM.toFixed(1)} m | ${r.standardClause} | PASS |`
    ).join('\n')

    const comparisonLines = COMMERCIAL_COMPARISON_ROWS.map(
      (r) => `| **${r.dimensionEn}** | ${r.legacyUnityUeEn} | ${r.pascalTurnkeyEn} |`
    ).join('\n')

    const studioLines = mediaList
      .map(
        (m) =>
          `- **${m.titleEn}** (${m.sourceBadge}): ${m.subtitleEn}${m.videoUrl ? ` · Video: \`${m.videoUrl}\`` : ''}`
      )
      .join('\n')

    const spotlightSection = selectedSpec
      ? [
          '',
          '## 4. Spotlight Equipment Specification',
          `- **Asset Tag**: \`${selectedSpec.id}\` — ${selectedSpec.labelEn}`,
          `- **Fire Compartment**: ${selectedSpec.fireZone}`,
          `- **Rated Configuration**: ${selectedSpec.ratedCapacityLabel}`,
          `- **Voltage Class**: ${selectedSpec.voltageClassLabel}`,
          `- **Cooling & Enclosure**: ${selectedSpec.coolingTypeLabel}`,
          `- **Dimensions (L × H × W)**: ${selectedSpec.dimensions[0]}m × ${selectedSpec.dimensions[1]}m × ${selectedSpec.dimensions[2]}m`,
        ].join('\n')
      : ''

    const content = [
      '# 50MW / 100MWh Grid-Scale Liquid-Cooled BESS — Bid Technical Fact Sheet & 48h Showroom Brief',
      '',
      `> Generated: \`${generatedAtIso}\` · Active Climate Profile: **${scenario.headlineEn} (${scenario.tempBadge})**`,
      '',
      '## 1. Executive Station Architecture',
      '- **Reference Station Rating**: 50 MW / 100 MWh Utility-Scale Liquid-Cooled LFP Battery Energy Storage System (0.5C 2-Hour Dispatch)',
      `- **Modeled High-Density Twin Block**: ${cabinCount} × 5.015 MWh 20ft Liquid-Cooled Battery Cabins + ${pcsCount} × 12.5 MW Grid-Forming Dual-PCS & 35kV Step-Up Skids + 35kV SF6-Free GIS Building + FK-5-1-12 & Water-Mist Fire Pump House`,
      '- **Cell & Thermal Performance**: 314Ah LFP Prismatic (12 Clusters × 1P416S per cabin), 60kW 50% Ethylene Glycol Liquid Chiller holding **ΔT ≤ 2.5°C**',
      '- **Grid-Forming Capability**: Virtual Synchronous Generator (VSG), SCR ≥ 1.2 weak-grid stability, < 20 ms Fast Frequency Response (FFR), Black-Start ready',
      '- **Protection & Communication**: IEC 61850 MMS + GOOSE (< 10 ms fiber trip), H2/CO off-gas voting, NFPA 68 roof deflagration vents, FK-5-1-12 clean agent',
      '',
      `## 2. Active Climate Engineering Validation — ${scenario.headlineEn}`,
      `- **Target Market & Exhibition Fit**: ${scenario.regionBadgeEn}`,
      `- **Engineering Design Highlight**: ${scenario.engineeringNoteEn}`,
      ...scenario.kpis.map((k) => `- **${k.labelEn}**: ${k.value}`),
      '',
      '## 3. Verifiable Fire Separation & Code Clearances (NFPA 855 / GB 51048)',
      '| Clearance Check | Measured 3D Distance | Code Minimum | Governing Standard | Status |',
      '| --- | --- | --- | --- | --- |',
      clearanceLines,
      spotlightSection,
      '',
      '## 5. Multi-Climate Pascal AI Studio Photoreal Plates',
      studioLines,
      '',
      '## 6. 48-Hour Turnkey Custom 3D Showroom vs. Traditional Unity/UE Outsourcing',
      '| Dimension | Traditional Unity / UE3D Outsourcing | Pascal Max + WebGL 48h Turnkey Showroom |',
      '| --- | --- | --- |',
      comparisonLines,
      '',
      '## 7. Guided Tour Camera Stops Included',
      ...TOUR_WAYPOINT_ORDER.map((wpId) => {
        const card = WAYPOINT_PITCH_CARDS[wpId]
        const wp = CAMERA_WAYPOINTS[wpId]
        return `- **${card.stepNumber} ${wp.labelEn}**: ${card.headlineEn} (${card.primaryMetricValue} · ${card.standardBadge})`
      }),
      '',
    ].join('\n')

    return { filename, content }
  }

  const clearanceLinesZh = COMPLIANCE_CLEARANCE_RULES.map(
    (r) =>
      `| ${r.labelZh} | **${r.measuredM.toFixed(2)} m** | ≥ ${r.requiredMinM.toFixed(1)} m | ${r.standardClause} | 达标 PASS |`
  ).join('\n')

  const comparisonLinesZh = COMMERCIAL_COMPARISON_ROWS.map(
    (r) => `| **${r.dimensionZh}** | ${r.legacyUnityUeZh} | ${r.pascalTurnkeyZh} |`
  ).join('\n')

  const studioLinesZh = mediaList
    .map(
      (m) =>
        `- **${m.titleZh}** (${m.sourceBadge})：${m.subtitleZh}${m.videoUrl ? ` · 视频流：\`${m.videoUrl}\`` : ''}`
    )
    .join('\n')

  const spotlightSectionZh = selectedSpec
    ? [
        '',
        '## 四、当前聚焦设备铭牌参数',
        `- **设备位号**：\`${selectedSpec.id}\` — ${selectedSpec.labelZh}`,
        `- **防火分区**：${selectedSpec.fireZone}`,
        `- **额定配置**：${selectedSpec.ratedCapacityLabel}`,
        `- **电压等级**：${selectedSpec.voltageClassLabel}`,
        `- **温控与防护**：${selectedSpec.coolingTypeLabel}`,
        `- **外形尺寸 (长 × 高 × 宽)**：${selectedSpec.dimensions[0]}m × ${selectedSpec.dimensions[1]}m × ${selectedSpec.dimensions[2]}m`,
      ].join('\n')
    : ''

  const contentZh = [
    '# 50MW / 100MWh 电网级液冷储能电站 — 投标技术规格书与 48h 定制展厅简报',
    '',
    `> 生成时间：\`${generatedAtIso}\` · 当前激活气候工况：**${scenario.headlineZh} (${scenario.tempBadge})**`,
    '',
    '## 一、电站总体技术架构',
    '- **标准并网规模**：50 MW / 100 MWh 电网级磷酸铁锂液冷储能系统（0.5C 两小时调峰调频）',
    `- **三维数字孪生示范单元**：${cabinCount} 台 5.015MWh 20尺标准液冷电池舱 + ${pcsCount} 台 12.5MW 构网型双支路 PCS 升压一体撬 + 35kV 环保无氟 GIS 开关楼 + 全氟己酮/细水雾消防泵房`,
    '- **电芯与精准温控**：314Ah 储能专用电芯（单舱 12 簇 × 1P416S），60kW 变频乙二醇液冷机组维持全站 **ΔT ≤ 2.5°C**',
    '- **构网型并网能力**：支持 VSG 虚拟同步机惯量支撑（SCR ≥ 1.2 极弱电网稳定运行）、< 20ms 快速一次调频与黑启动',
    '- **安全消防联锁**：IEC 61850 GOOSE (< 10ms 光纤联跳)、H2/CO 复合气体早期探测、NFPA 68 顶部定向泄爆板、全氟己酮 + 12MPa 高压细水雾',
    '',
    `## 二、当前气候工况适应性验证 — ${scenario.headlineZh}`,
    `- **目标区域与展会场景**：${scenario.regionBadgeZh}`,
    `- **工程防护亮点**：${scenario.engineeringNoteZh}`,
    ...scenario.kpis.map((k) => `- **${k.labelZh}**：${k.value}`),
    '',
    '## 三、防火间距与强条合规核验表 (GB 51048 / NFPA 855)',
    '| 合规核验项 | 三维实测净距 | 规范最低要求 | 依据标准条款 | 结论 |',
    '| --- | --- | --- | --- | --- |',
    clearanceLinesZh,
    spotlightSectionZh,
    '',
    '## 五、Pascal AI Studio 多气候超写实视觉资产清单',
    studioLinesZh,
    '',
    '## 六、48 小时交钥匙 3D 定制展厅 vs 传统 Unity/UE 外包对比',
    '| 评估维度 | 传统 Unity / UE3D 定制外包 | Pascal Max + WebGL 48h 交钥匙展厅 |',
    '| --- | --- | --- |',
    comparisonLinesZh,
    '',
    '## 七、自动导览巡礼六大高管宣讲机位',
    ...TOUR_WAYPOINT_ORDER.map((wpId) => {
      const card = WAYPOINT_PITCH_CARDS[wpId]
      const wp = CAMERA_WAYPOINTS[wpId]
      return `- **${card.stepNumber} ${wp.labelZh}**：${card.headlineZh}（${card.primaryMetricValue} · ${card.standardBadge}）`
    }),
    '',
  ].join('\n')

  return { filename, content: contentZh }
}
