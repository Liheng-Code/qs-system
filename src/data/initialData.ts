import { 
  User, Company, Project, CostCode, ItemDescription, 
  MaterialRate, LaborRate, ProductivityNorm, EquipmentRate, 
  RateBuildUp, Supplier, TakeoffLine, BOQLine, 
  QuotationComparison, BudgetLine, InterimClaim, VariationOrder, 
  Drawing, RFI, AuditLogEntry, Notification 
} from '../types';

// Company Context
export const initialCompany: Company = {
  id: 'comp-01',
  name: 'CamBuild Engineering & Construction Ltd.',
  country: 'Cambodia',
  defaultCurrency: 'USD',
  secondaryCurrency: 'KHR',
  exchangeRate: 4100,
  vatRate: 10,
};

// Simulated Users & Roles (20+ simulated users, we provide 8 key active ones + directory)
export const initialUsers: User[] = [
  { id: 'user-01', name: 'Sopheap Vong', email: 'sopheap.vong@cambuild.com', role: 'QS_MANAGER', avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-02', name: 'Dararith Meas', email: 'dararith.meas@cambuild.com', role: 'SENIOR_QS', avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-03', name: 'Chanthou Sok', email: 'chanthou.sok@cambuild.com', role: 'QS', avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-04', name: 'Sokha Long', email: 'sokha.long@cambuild.com', role: 'ESTIMATOR', avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-05', name: 'Keo Roth', email: 'keo.roth@cambuild.com', role: 'PROJECT_MANAGER', avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-06', name: 'Vannak Lim', email: 'vannak.lim@cambuild.com', role: 'PROCUREMENT_OFFICER', avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-07', name: 'Bopha Chen', email: 'bopha.chen@cambuild.com', role: 'FINANCE', avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-08', name: 'Nara Phandara', email: 'nara.phan@cambuild.com', role: 'DIRECTOR', avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=100&auto=format&fit=crop&q=60' },
  { id: 'user-09', name: 'System Admin', email: 'admin@cambuild.com', role: 'ADMIN', avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60' },
];

// Master Projects (including the pilot project: 10-storey school)
export const initialProjects: Project[] = [
  {
    id: 'proj-01',
    name: '10-Storey School Pilot Project (Phnom Penh)',
    code: 'CB-SCH-10S',
    location: 'Chroy Changvar District, Phnom Penh',
    status: 'LIVE',
    gfa: 8000,
    footprint: 800,
    floors: 10,
    contractSum: 2345000,
    startDate: '2026-02-01',
    endDate: '2027-04-30',
    currency: 'USD',
  },
  {
    id: 'proj-02',
    name: 'Mekong Riverside Residential Tower (Tender)',
    code: 'CB-RIV-RES',
    location: 'Tonle Bassac, Phnom Penh',
    status: 'TENDER',
    gfa: 18500,
    footprint: 1200,
    floors: 24,
    contractSum: 5850000,
    startDate: '2026-10-01',
    endDate: '2028-08-31',
    currency: 'USD',
  },
  {
    id: 'proj-03',
    name: 'Sihanoukville Office Block & Hub',
    code: 'CB-SIH-OFF',
    location: 'Sihanoukville Town, Preah Sihanouk',
    status: 'CLOSEOUT',
    gfa: 4500,
    footprint: 900,
    floors: 5,
    contractSum: 1120000,
    startDate: '2025-01-15',
    endDate: '2026-06-30',
    currency: 'USD',
  },
];

// Master Cost Codes (Section 5)
export const initialCostCodes: CostCode[] = [
  // LEVEL 1
  { id: 'cc-l1-a', code: 'A.00', name: 'Early Work', level: 1 },
  { id: 'cc-l1-b', code: 'B.00', name: 'Sub Structure', level: 1 },
  { id: 'cc-l1-c', code: 'C.00', name: 'Architecture', level: 1 },
  { id: 'cc-l1-e', code: 'E.00', name: 'Services', level: 1 },
  { id: 'cc-l1-f', code: 'F.00', name: 'External Work', level: 1 },
  { id: 'cc-l1-z', code: 'Z.70', name: "Contractor's Preliminaries", level: 1 },

  // LEVEL 2
  { id: 'cc-l2-a1', code: 'A.01', name: 'Site Preparation & Demolition', parentCode: 'A.00', level: 2 },
  { id: 'cc-l2-a2', code: 'A.02', name: 'Earthworks & Excavations', parentCode: 'A.00', level: 2 },
  { id: 'cc-l2-b1', code: 'B.01', name: 'Piling Works', parentCode: 'B.00', level: 2 },
  { id: 'cc-l2-b2', code: 'B.02', name: 'Foundations & Bases', parentCode: 'B.00', level: 2 },
  { id: 'cc-l2-b3', code: 'B.03', name: 'Concrete Substructure', parentCode: 'B.00', level: 2 },
  { id: 'cc-l2-b4', code: 'B.04', name: 'Concrete Superstructure Frame', parentCode: 'B.00', level: 2 },
  { id: 'cc-l2-c1', code: 'C.01', name: 'Superstructure Masonry Walls', parentCode: 'C.00', level: 2 },
  { id: 'cc-l2-c9', code: 'C.09', name: 'Internal Partitions', parentCode: 'C.00', level: 2 },
  { id: 'cc-l2-e1', code: 'E.01', name: 'Electrical Works', parentCode: 'E.00', level: 2 },
  { id: 'cc-l2-e2', code: 'E.02', name: 'HVAC Services', parentCode: 'E.00', level: 2 },
  { id: 'cc-l2-f1', code: 'F.01', name: 'Perimeter Infrastructure', parentCode: 'F.00', level: 2 },
  { id: 'cc-l2-f5', code: 'F.05', name: 'Boundary & Gates', parentCode: 'F.00', level: 2 },
  { id: 'cc-l2-z1', code: 'Z.01', name: 'Site Establishment & Overheads', parentCode: 'Z.70', level: 2 },
  { id: 'cc-l2-z70', code: 'Z.70.01', name: "Contractor's Site Management", parentCode: 'Z.70', level: 2 },

  // LEVEL 3
  { id: 'cc-l3-a11', code: 'A.01.01', name: 'Site Clearing & Topsoil Removal', parentCode: 'A.01', level: 3 },
  { id: 'cc-l3-a12', code: 'A.01.02', name: 'Demolition of Existing Building Structure', parentCode: 'A.01', level: 3 },
  { id: 'cc-l3-a21', code: 'A.02.01', name: 'Bulk Excavation in Soil & Clay', parentCode: 'A.02', level: 3 },
  { id: 'cc-l3-a22', code: 'A.02.02', name: 'Backfilling and Sand Bed Compaction', parentCode: 'A.02', level: 3 },
  { id: 'cc-l3-b11', code: 'B.01.01', name: 'Bored Concrete Piling Works', parentCode: 'B.01', level: 3 },
  { id: 'cc-l3-b12', code: 'B.01.02', name: 'Temporary Sheet Piling Works', parentCode: 'B.01', level: 3 },
  { id: 'cc-l3-b21', code: 'B.02.01', name: 'Grade 30 Ready-mix Concrete Footings', parentCode: 'B.02', level: 3 },
  { id: 'cc-l3-b31', code: 'B.03.01', name: 'Concrete Foundation Bedding', parentCode: 'B.03', level: 3 },
  { id: 'cc-l3-b32', code: 'B.03.02', name: 'Foundations High-Tensile Rebar SDR400', parentCode: 'B.03', level: 3 },
  { id: 'cc-l3-b41', code: 'B.04.01', name: 'Concrete Columns Grade 35', parentCode: 'B.04', level: 3 },
  { id: 'cc-l3-b42', code: 'B.04.02', name: 'Concrete Suspended Beams Grade 30', parentCode: 'B.04', level: 3 },
  { id: 'cc-l3-b43', code: 'B.04.03', name: 'Concrete Suspended Slabs Grade 30', parentCode: 'B.04', level: 3 },
  { id: 'cc-l3-b44', code: 'B.04.04', name: 'High-Tensile Deformed Rebar Reinforcement', parentCode: 'B.04', level: 3 },
  { id: 'cc-l3-b45', code: 'B.04.05', name: 'Formwork Plywood with Scaffolding', parentCode: 'B.04', level: 3 },
  { id: 'cc-l3-c11', code: 'C.01.01', name: '200mm Clay Brickwork Superstructure', parentCode: 'C.01', level: 3 },
  { id: 'cc-l3-c91', code: 'C.09.01', name: '100mm Clay Brickwork Partitions', parentCode: 'C.09', level: 3 },
  { id: 'cc-l3-c92', code: 'C.09.02', name: 'Gypsum Board Partition Wallings', parentCode: 'C.09', level: 3 },
  { id: 'cc-l3-e11', code: 'E.01.01', name: 'PVC Electrical Conduits and Trunkings', parentCode: 'E.01', level: 3 },
  { id: 'cc-l3-e12', code: 'E.01.02', name: 'Main Power Distribution Boards', parentCode: 'E.01', level: 3 },
  { id: 'cc-l3-e21', code: 'E.02.01', name: 'Multi-split Air Conditioners Installation', parentCode: 'E.02', level: 3 },
  { id: 'cc-l3-f11', code: 'F.01.01', name: 'Asphalt Paved Access Roadways', parentCode: 'F.01', level: 3 },
  { id: 'cc-l3-f12', code: 'F.01.02', name: 'Concrete Stormwater U-Drainage Pipes', parentCode: 'F.01', level: 3 },
  { id: 'cc-l3-f51', code: 'F.05.01', name: 'Reinforced Concrete Perimeter Wall', parentCode: 'F.05', level: 3 },
  { id: 'cc-l3-z11', code: 'Z.01.01', name: "Contractor's Mobilisation to Site", parentCode: 'Z.01', level: 3 },
  { id: 'cc-l3-z12', code: 'Z.01.02', name: 'Project Comprehensive Insurances & Bonds', parentCode: 'Z.01', level: 3 },
  { id: 'cc-l3-z13', code: 'Z.01.03', name: 'Temporary Site Hoardings and Fencings', parentCode: 'Z.01', level: 3 },

  // LEVEL 4
  { id: 'cc-l4-z7011', code: 'Z.70.01.01', name: 'Site Office Temporary Facilities', parentCode: 'Z.70.01', level: 4 }
];

// Suppliers List (with ratings, trades, etc.)
export const initialSuppliers: Supplier[] = [
  { id: 'sup-01', name: 'Soma Ready-Mix Concrete Co.', contactPerson: 'Kalyan Meas', phone: '+855 12 445 566', email: 'sales@somareadymix.com.kh', trade: 'Ready-mix Concrete', rating: 4.8, isPreferred: true, status: 'ACTIVE' },
  { id: 'sup-02', name: 'Cambodia Steel Industries Ltd.', contactPerson: 'Heng Chay', phone: '+855 15 330 221', email: 'h.chay@cambodiasteel.com', trade: 'Rebar', rating: 4.5, isPreferred: true, status: 'ACTIVE' },
  { id: 'sup-03', name: 'Chip Mong Insee Cement Corporation', contactPerson: 'Vichea Chea', phone: '+855 23 881 990', email: 'vichea@chipmonginsee.com', trade: 'Cement & Masonry', rating: 4.9, isPreferred: true, status: 'ACTIVE' },
  { id: 'sup-04', name: 'Phnom Penh Brickworks', contactPerson: 'Odom Seng', phone: '+855 11 990 011', email: 'odom@ppbrickworks.com', trade: 'Brickwork & Blocks', rating: 4.2, isPreferred: false, status: 'ACTIVE' },
  { id: 'sup-05', name: 'Formwork Rental & Supply Co.', contactPerson: 'Phirun Long', phone: '+855 92 334 551', email: 'phirun@formworkrental.com', trade: 'Formwork Scaffolding', rating: 3.9, isPreferred: false, status: 'PROBATION' },
  { id: 'sup-06', name: 'Blacklisted Scaffolding Corp.', contactPerson: 'Sok Lim', phone: '+855 88 123 456', email: 'lim@badscaff.com', trade: 'Formwork Scaffolding', rating: 1.5, isPreferred: false, status: 'BLACKLISTED' },
];

// Material Rates (Section 5)
export const initialMaterialRates: MaterialRate[] = [
  { id: 'mat-01', name: 'Ready-Mix Concrete Grade 35', specification: 'G35/45, slump 120±20mm, OPC', unit: 'm3', basePriceUSD: 82.00, supplierId: 'sup-01', quotationDate: '2026-01-10', validUntil: '2026-10-31', deliveryTerms: 'Delivered to site, PP' },
  { id: 'mat-02', name: 'Ready-Mix Concrete Grade 30', specification: 'G30/37, slump 120±20mm, OPC', unit: 'm3', basePriceUSD: 76.00, supplierId: 'sup-01', quotationDate: '2026-01-10', validUntil: '2026-10-31', deliveryTerms: 'Delivered to site, PP' },
  { id: 'mat-03', name: 'High-Tensile Deformed Steel Rebar SD400', specification: 'Sizes D10 to D32, standard 12m length', unit: 't', basePriceUSD: 680.00, supplierId: 'sup-02', quotationDate: '2026-02-15', validUntil: '2026-12-31', deliveryTerms: 'FOB Factory, PP' },
  { id: 'mat-04', name: 'Solid Clay Bricks (8x8x18cm)', specification: 'First class red clay bricks, compressive strength > 7.5MPa', unit: 'thousand', basePriceUSD: 38.00, supplierId: 'sup-04', quotationDate: '2026-03-01', validUntil: '2026-09-30', deliveryTerms: 'Delivered to site, PP' },
  { id: 'mat-05', name: 'Film-Faced Plywood (18mm)', specification: 'Phenolic film-faced plywood, WBP glue, 2440x1220mm', unit: 'sheet', basePriceUSD: 16.50, supplierId: 'sup-05', quotationDate: '2026-02-20', validUntil: '2026-08-31', deliveryTerms: 'Delivered to site, PP' },
  { id: 'mat-06', name: 'Portland Cement (Camel Brand)', specification: 'OPC 42.5N, 50kg bag', unit: 'bag', basePriceUSD: 4.10, supplierId: 'sup-03', quotationDate: '2026-01-15', validUntil: '2026-12-31', deliveryTerms: 'Delivered to site, PP' },
];

// Labor Rates (Section 5)
export const initialLaborRates: LaborRate[] = [
  { id: 'lab-01', trade: 'Civil Structural Foreman', dayRateUSD: 35.00, hourlyRateUSD: 4.38 },
  { id: 'lab-02', trade: 'Formwork Carpenter (Skilled)', dayRateUSD: 22.00, hourlyRateUSD: 2.75 },
  { id: 'lab-03', trade: 'Steel Fixer (Skilled)', dayRateUSD: 21.00, hourlyRateUSD: 2.63 },
  { id: 'lab-04', trade: 'Bricklayer / Mason (Skilled)', dayRateUSD: 20.00, hourlyRateUSD: 2.50 },
  { id: 'lab-05', trade: 'General Helper / Laborer', dayRateUSD: 12.00, hourlyRateUSD: 1.50 },
];

// Productivity Norms (Section 5)
export const initialProductivityNorms: ProductivityNorm[] = [
  { id: 'prod-01', activityCode: 'FRM-COL', activityName: 'Erect & dismantle formwork to column', unit: 'm2', trade: 'Formwork Carpenter (Skilled)', outputPerDay: 4.2 },
  { id: 'prod-02', activityCode: 'FRM-BEAM', activityName: 'Erect & dismantle formwork to beams', unit: 'm2', trade: 'Formwork Carpenter (Skilled)', outputPerDay: 5.0 },
  { id: 'prod-03', activityCode: 'REBR-COL', activityName: 'Cut, bend and fix rebar in columns', unit: 't', trade: 'Steel Fixer (Skilled)', outputPerDay: 0.12 },
  { id: 'prod-04', activityCode: 'REBR-SLAB', activityName: 'Cut, bend and fix rebar in slabs', unit: 't', trade: 'Steel Fixer (Skilled)', outputPerDay: 0.20 },
  { id: 'prod-05', activityCode: 'BRK-100', activityName: 'Lay 100mm thick brickwork partition', unit: 'm2', trade: 'Bricklayer / Mason (Skilled)', outputPerDay: 8.5 },
];

// Equipment Rates (Section 5)
export const initialEquipmentRates: EquipmentRate[] = [
  { id: 'eq-01', name: 'Mobile Crane 50T (with operator)', rentalRateUSD: 380.00, rentalUnit: 'DAY', supplierId: 'sup-05' },
  { id: 'eq-02', name: 'Concrete Boom Pump (with operator)', rentalRateUSD: 450.00, rentalUnit: 'DAY', supplierId: 'sup-01' },
  { id: 'eq-03', name: 'Scaffolding Metal Pipe Frame (Set)', rentalRateUSD: 0.15, rentalUnit: 'DAY', supplierId: 'sup-05' },
];

// Unit Rate Build-Up Engine templates and active values (Section 6)
export const initialRateBuildUps: RateBuildUp[] = [
  {
    id: 'rate-01',
    costCode: 'B.04.01',
    itemName: 'Grade 35/45 Concrete in Columns',
    outputUnit: 'm3',
    materialCostUSD: 85.28, // includes concrete + wastage
    laborCostUSD: 11.36,   // foreman + helpers + pouring
    equipmentCostUSD: 6.50, // concrete pump share
    subcontractCostUSD: 0.00,
    otherCostUSD: 2.00,    // testing, curing
    primeCostUSD: 105.14,
    wasteAllowanceUSD: 3.28, // 4% waste allowance on concrete
    overheadPercent: 5.0,  // 5%
    profitPercent: 10.0,   // 10%
    riskPercent: 2.0,      // 2%
    finalRateUSD: 123.01,  // calculated total after markups
    components: [
      {
        id: 'comp-01-1',
        rateBuildUpId: 'rate-01',
        type: 'MATERIAL',
        referenceId: 'mat-01',
        name: 'Ready-Mix Concrete Grade 35',
        unit: 'm3',
        quantity: 1.04, // 4% wastage included
        rateUSD: 82.00,
        wastePercent: 4.0,
        totalUSD: 85.28,
      },
      {
        id: 'comp-01-2',
        rateBuildUpId: 'rate-01',
        type: 'LABOR',
        referenceId: 'lab-05',
        name: 'General Helper / Laborer',
        unit: 'day',
        quantity: 0.40, // 0.4 of a day per m3
        rateUSD: 12.00,
        totalUSD: 4.80,
      },
      {
        id: 'comp-01-3',
        rateBuildUpId: 'rate-01',
        type: 'LABOR',
        referenceId: 'lab-01',
        name: 'Civil Structural Foreman',
        unit: 'day',
        quantity: 0.15, // supervises
        rateUSD: 35.00,
        totalUSD: 5.25,
      },
      {
        id: 'comp-01-4',
        rateBuildUpId: 'rate-01',
        type: 'EQUIPMENT',
        referenceId: 'eq-02',
        name: 'Concrete Boom Pump (Pour share)',
        unit: 'day',
        quantity: 0.014, // Pro-rated for 70 m3 daily pour
        rateUSD: 450.00,
        totalUSD: 6.30,
      },
    ],
  },
  {
    id: 'rate-02',
    costCode: 'B.04.04',
    itemName: 'High-Tensile Deformed Rebar SD400 in Columns/Beams',
    outputUnit: 't',
    materialCostUSD: 714.00, // rebar + 5% waste
    laborCostUSD: 175.00,   // cut and bend
    equipmentCostUSD: 12.00,  // crane hoisting
    subcontractCostUSD: 0.00,
    otherCostUSD: 5.00,     // binding wire, spacers
    primeCostUSD: 906.00,
    wasteAllowanceUSD: 34.00,
    overheadPercent: 5.0,
    profitPercent: 8.0,
    riskPercent: 2.0,
    finalRateUSD: 1041.90,
    components: [
      {
        id: 'comp-02-1',
        rateBuildUpId: 'rate-02',
        type: 'MATERIAL',
        referenceId: 'mat-03',
        name: 'Deformed Steel Rebar SD400',
        unit: 't',
        quantity: 1.05, // 5% waste
        rateUSD: 680.00,
        wastePercent: 5.0,
        totalUSD: 714.00,
      },
      {
        id: 'comp-02-2',
        rateBuildUpId: 'rate-02',
        type: 'LABOR',
        referenceId: 'lab-03',
        name: 'Steel Fixer (Skilled)',
        unit: 'day',
        quantity: 8.33, // 1 ton / 0.12 ton productivity per day
        rateUSD: 21.00,
        totalUSD: 175.00,
      },
    ],
  },
  {
    id: 'rate-03',
    costCode: 'C.09.01',
    itemName: '100mm Thick Solid Clay Brickwork',
    outputUnit: 'm2',
    materialCostUSD: 4.88,
    laborCostUSD: 2.35,
    equipmentCostUSD: 0.00,
    subcontractCostUSD: 0.00,
    otherCostUSD: 0.50,
    primeCostUSD: 7.73,
    wasteAllowanceUSD: 0.38,
    overheadPercent: 5.0,
    profitPercent: 12.0,
    riskPercent: 1.0,
    finalRateUSD: 9.12,
    components: [
      {
        id: 'comp-03-1',
        rateBuildUpId: 'rate-03',
        type: 'MATERIAL',
        referenceId: 'mat-04',
        name: 'Solid Clay Bricks (8x8x18cm)',
        unit: 'thousand',
        quantity: 0.075, // 75 bricks per m2 + 5% waste
        rateUSD: 38.00,
        wastePercent: 5.0,
        totalUSD: 2.85,
      },
      {
        id: 'comp-03-2',
        rateBuildUpId: 'rate-03',
        type: 'MATERIAL',
        referenceId: 'mat-06',
        name: 'Portland Cement OPC (Mortar)',
        unit: 'bag',
        quantity: 0.25, // 12.5kg cement per m2
        rateUSD: 4.10,
        totalUSD: 1.025,
      },
      {
        id: 'comp-03-3',
        rateBuildUpId: 'rate-03',
        type: 'LABOR',
        referenceId: 'lab-04',
        name: 'Bricklayer / Mason (Skilled)',
        unit: 'day',
        quantity: 0.117, // 1 / 8.5 productivity
        rateUSD: 20.00,
        totalUSD: 2.35,
      },
    ],
  },
];

// Drawings
export const initialDrawings: Drawing[] = [
  {
    id: 'dwg-01',
    projectId: 'proj-01',
    drawingNumber: 'CB-SCH-STR-DWG-002',
    title: 'Columns Layout & Details - Ground to 3rd Floor',
    discipline: 'STRUCTURAL',
    currentRevision: 'B',
    revisions: [
      { id: 'dwgr-01-a', drawingId: 'dwg-01', revisionName: 'A', status: 'SUPERSEDED', issueDate: '2026-01-15', issuedBy: 'Dararith Meas', fileUrl: '/drawings/CB-SCH-STR-DWG-002_RevA.pdf' },
      { id: 'dwgr-01-b', drawingId: 'dwg-01', revisionName: 'B', status: 'CONSTRUCTION', issueDate: '2026-03-10', issuedBy: 'Dararith Meas', fileUrl: '/drawings/CB-SCH-STR-DWG-002_RevB.pdf' },
    ],
  },
  {
    id: 'dwg-02',
    projectId: 'proj-01',
    drawingNumber: 'CB-SCH-STR-DWG-003',
    title: 'Slabs & Beams Layout - Typical Floors',
    discipline: 'STRUCTURAL',
    currentRevision: 'A',
    revisions: [
      { id: 'dwgr-02-a', drawingId: 'dwg-02', revisionName: 'A', status: 'CONSTRUCTION', issueDate: '2026-01-15', issuedBy: 'Dararith Meas', fileUrl: '/drawings/CB-SCH-STR-DWG-003_RevA.pdf' },
    ],
  },
  {
    id: 'dwg-03',
    projectId: 'proj-01',
    drawingNumber: 'CB-SCH-ARC-DWG-101',
    title: 'Ground Floor Architecture & Block Partitioning Plan',
    discipline: 'ARCHITECTURAL',
    currentRevision: 'C',
    revisions: [
      { id: 'dwgr-03-a', drawingId: 'dwg-03', revisionName: 'A', status: 'SUPERSEDED', issueDate: '2025-11-20', issuedBy: 'Dararith Meas', fileUrl: '/drawings/CB-SCH-ARC-DWG-101_RevA.pdf' },
      { id: 'dwgr-03-b', drawingId: 'dwg-03', revisionName: 'B', status: 'SUPERSEDED', issueDate: '2026-01-05', issuedBy: 'Dararith Meas', fileUrl: '/drawings/CB-SCH-ARC-DWG-101_RevB.pdf' },
      { id: 'dwgr-03-c', drawingId: 'dwg-03', revisionName: 'C', status: 'CONSTRUCTION', issueDate: '2026-04-12', issuedBy: 'Sopheap Vong', fileUrl: '/drawings/CB-SCH-ARC-DWG-101_RevC.pdf' },
    ],
  },
];

// RFIs
export const initialRFIs: RFI[] = [
  {
    id: 'rfi-01',
    projectId: 'proj-01',
    rfiNumber: 'CB-SCH-RFI-001',
    subject: 'Column Grid C3 Structural Reinforcement mismatch',
    question: 'Drawing CB-SCH-STR-DWG-002 Rev B specifies 12xD25 vertical bars in Grid C3 columns. However, the section schedule page 4 details 16xD25 vertical bars. Please clarify which reinforcement detail is correct for fabrication and site setup.',
    drawingRef: 'CB-SCH-STR-DWG-002 Rev B',
    status: 'CLOSED',
    assignedTo: 'Lead Structural Engineer',
    answer: 'Please follow the section schedule details (16xD25 vertical bars) as correct. Page 2 columns layout will be updated in upcoming Revision C to match. There is no change in cost code SD400 rebar weight sum.',
    answeredBy: 'Seng Hour (Structural Consultant)',
    answeredAt: '2026-04-02',
  },
  {
    id: 'rfi-02',
    projectId: 'proj-01',
    rfiNumber: 'CB-SCH-RFI-002',
    subject: 'Block Partitioning specification in Wet Area Kitchens',
    question: 'Kitchen interior partitioning specifies 100mm clay brick. We request clarification if lightweight autoclaved aerated concrete (AAC) block can be substituted or if waterproofing coat is mandatory over clay brick in these wet zones.',
    drawingRef: 'CB-SCH-ARC-DWG-101',
    status: 'ANSWERED',
    assignedTo: 'Lead Architect',
    answer: 'AAC block is NOT permitted in wet areas. Standard solid red clay bricks must be used with a 2-coat brush-applied cementitious waterproofing mortar up to 1.8 meters high on all boundaries.',
    answeredBy: 'Chan Lina (Architectural Lead)',
    answeredAt: '2026-05-18',
  },
];

// Quantity Takeoffs (Section 4A - Module 3)
export const initialTakeoffs: TakeoffLine[] = [
  {
    id: 'tk-01',
    projectId: 'proj-01',
    drawingRef: 'CB-SCH-STR-DWG-002',
    location: 'Ground Floor Columns, Grids A1 to A4',
    costCode: 'B.04.01',
    description: '4 columns of size 400x400mm, height 4.2m',
    formula: '4 * 0.40 * 0.40 * 4.2',
    dimensions: { count: 4, length: 0.40, width: 0.40, height: 4.2 },
    quantity: 2.688,
    unit: 'm3',
    remarks: 'Approved by PM, poured on 2026-03-12',
    createdBy: 'Chanthou Sok',
    createdAt: '2026-03-02T10:00:00Z',
  },
  {
    id: 'tk-02',
    projectId: 'proj-01',
    drawingRef: 'CB-SCH-STR-DWG-002',
    location: 'Ground Floor Columns, Grids B1 to B4',
    costCode: 'B.04.01',
    description: '4 columns of size 500x500mm, height 4.2m',
    formula: '4 * 0.50 * 0.50 * 4.2',
    dimensions: { count: 4, length: 0.50, width: 0.50, height: 4.2 },
    quantity: 4.200,
    unit: 'm3',
    remarks: 'Poured on 2026-03-12',
    createdBy: 'Chanthou Sok',
    createdAt: '2026-03-02T10:15:00Z',
  },
  {
    id: 'tk-03',
    projectId: 'proj-01',
    drawingRef: 'CB-SCH-STR-DWG-002',
    location: 'Ground Floor Column Reinforcement Grid A-B',
    costCode: 'B.04.04',
    description: 'High tensile rebar SD400 in columns, 160kg per m3 average',
    formula: '(2.688 + 4.20) * 160 / 1000',
    dimensions: { count: 1, length: 6.888, width: 160, height: 0.001 },
    quantity: 1.102,
    unit: 't',
    remarks: 'Cut lists processed',
    createdBy: 'Dararith Meas',
    createdAt: '2026-03-05T14:30:00Z',
  },
  {
    id: 'tk-04',
    projectId: 'proj-01',
    drawingRef: 'CB-SCH-ARC-DWG-101',
    location: 'Ground Floor Classroom Division Walls',
    costCode: 'C.09.01',
    description: 'Partition walls 100mm thick: 5 runs of length 8.2m, height 3.2m with standard door deductions',
    formula: '(5 * 8.2 * 3.2) - (5 * 0.9 * 2.1)',
    dimensions: { count: 5, length: 8.2, width: 3.2, height: 0 },
    quantity: 121.75,
    unit: 'm2',
    remarks: 'Doors deducted',
    createdBy: 'Chanthou Sok',
    createdAt: '2026-04-15T09:00:00Z',
  },
];

// Bill of Quantities (BOQ Lines - Section 4A - Module 4)
export const initialBOQLines: BOQLine[] = [
  { id: 'boq-01-01', projectId: 'proj-01', itemNumber: '1.1', costCode: 'Z.70', description: 'Insurance, Performance Bond and Warranties', unit: 'item', quantity: 1, rateUSD: 15000, totalUSD: 15000, remarks: 'Fixed Price Preliminaries', revision: 1 },
  { id: 'boq-01-02', projectId: 'proj-01', itemNumber: '1.2', costCode: 'Z.70', description: 'Temporary Site Offices, Store and Utilities', unit: 'month', quantity: 15, rateUSD: 1200, totalUSD: 18000, remarks: 'Time-related Preliminaries', revision: 1 },
  { id: 'boq-02-01', projectId: 'proj-01', itemNumber: '2.1', costCode: 'B.01', description: 'Piling works - 400x400mm Precast Concrete Spun Pile driving', unit: 'm', quantity: 2400, rateUSD: 45, totalUSD: 108000, remarks: 'Depth estimated', revision: 1 },
  { id: 'boq-02-02', projectId: 'proj-01', itemNumber: '2.2', costCode: 'B.02.01', description: 'Grade 30/37 reinforced concrete in pile caps and tie-beams', unit: 'm3', quantity: 850, rateUSD: 110, totalUSD: 93500, remarks: 'Includes structural mix', revision: 1 },
  { id: 'boq-03-01', projectId: 'proj-01', itemNumber: '3.1', costCode: 'B.04.01', description: 'Grade 35/45 reinforced concrete in columns (Ground to 10th Floor)', unit: 'm3', quantity: 1200, rateUSD: 123.01, totalUSD: 147612, remarks: 'Built up rate #1', revision: 1 },
  { id: 'boq-03-02', projectId: 'proj-01', itemNumber: '3.2', costCode: 'B.04.02', description: 'Grade 30/37 concrete in suspended beams', unit: 'm3', quantity: 2100, rateUSD: 115, totalUSD: 241500, remarks: '', revision: 1 },
  { id: 'boq-03-03', projectId: 'proj-01', itemNumber: '3.3', costCode: 'B.04.03', description: 'Grade 30/37 concrete in typical floor slabs (120mm thickness)', unit: 'm3', quantity: 1800, rateUSD: 112, totalUSD: 201600, remarks: '', revision: 1 },
  { id: 'boq-03-04', projectId: 'proj-01', itemNumber: '3.4', costCode: 'B.04.04', description: 'High-tensile deformed steel rebar SD400 reinforcements (Columns, Beams & Slabs)', unit: 't', quantity: 450, rateUSD: 1041.90, totalUSD: 468855, remarks: 'Built up rate #2', revision: 1 },
  { id: 'boq-04-01', projectId: 'proj-01', itemNumber: '4.1', costCode: 'C.09.01', description: '100mm thick solid clay brick wall partitioning in rooms', unit: 'm2', quantity: 14500, rateUSD: 9.12, totalUSD: 132240, remarks: 'Built up rate #3', revision: 1 },
  { id: 'boq-04-02', projectId: 'proj-01', itemNumber: '4.2', costCode: 'C.01.01', description: '200mm thick solid clay bricks external perimeter brickwork', unit: 'm2', quantity: 6800, rateUSD: 16.50, totalUSD: 112200, remarks: '', revision: 1 },
  { id: 'boq-05-01', projectId: 'proj-01', itemNumber: '5.1', costCode: 'E.00', description: 'MEP Systems complete first fix routing (Electrical & Sanitary plumbing)', unit: 'item', quantity: 1, rateUSD: 450000, totalUSD: 450000, remarks: 'Subcontract sum allocated', revision: 1 },
  { id: 'boq-07-01', projectId: 'proj-01', itemNumber: '7.1', costCode: 'Z.70', description: 'Provisional sum for specialized Science Lab fit-out', unit: 'item', quantity: 1, rateUSD: 180000, totalUSD: 180000, remarks: 'To be re-measured', revision: 1 },
  { id: 'boq-08-01', projectId: 'proj-01', itemNumber: '8.1', costCode: 'Z.70', description: 'General client contingent allowance', unit: 'item', quantity: 1, rateUSD: 100000, totalUSD: 100000, remarks: 'Contingency', revision: 1 },
];

// Quotation Comparisons (3-quotes rule, Section 4A - Module 5)
export const initialQuotationComparisons: QuotationComparison[] = [
  {
    id: 'qc-01',
    projectId: 'proj-01',
    costCode: 'B.04.01',
    packageName: 'Ready-Mix Concrete Grade 35 - Primary Supply',
    requiredQuantity: 1200,
    unit: 'm3',
    quotes: [
      { supplierId: 'sup-01', supplierName: 'Soma Ready-Mix Concrete Co.', unitRateUSD: 82.00, totalUSD: 98400, validity: '2026-10-31', remarks: 'Lowest price, high quality, standard delivery', isLowest: true, isTechnicalPassed: true },
      { supplierId: 'sup-03', supplierName: 'Chip Mong Concrete Services', unitRateUSD: 85.00, totalUSD: 102000, validity: '2026-12-31', remarks: 'Good capacity, slightly higher price', isLowest: false, isTechnicalPassed: true },
      { supplierId: 'sup-05', supplierName: 'Standard Local Supplier Co.', unitRateUSD: 89.00, totalUSD: 106800, validity: '2026-08-15', remarks: 'Unsatisfactory response speed', isLowest: false, isTechnicalPassed: false },
    ],
    selectedSupplierId: 'sup-01',
    selectionJustification: 'Selected Soma Ready-Mix Concrete Co. as they met all technical benchmarks and offered the lowest unit rate of 82.00 USD/m3, saving 3,600 USD against nearest compliant bid.',
    status: 'APPROVED',
  },
  {
    id: 'qc-02',
    projectId: 'proj-01',
    costCode: 'B.04.04',
    packageName: 'SD400 High-Tensile Steel Rebar Package',
    requiredQuantity: 450,
    unit: 't',
    quotes: [
      { supplierId: 'sup-02', supplierName: 'Cambodia Steel Industries Ltd.', unitRateUSD: 680.00, totalUSD: 306000, validity: '2026-12-31', remarks: 'Standard size stock, immediate delivery available', isLowest: true, isTechnicalPassed: true },
      { supplierId: 'sup-03', supplierName: 'Chip Mong Rebar Trading', unitRateUSD: 695.00, totalUSD: 312750, validity: '2026-11-30', remarks: 'Premium SD400 steel, higher price', isLowest: false, isTechnicalPassed: true },
      { supplierId: 'sup-04', supplierName: 'Phnom Penh Brick & Iron', unitRateUSD: 720.00, totalUSD: 324000, validity: '2026-09-15', remarks: 'Lead time 3 weeks from factory', isLowest: false, isTechnicalPassed: true },
    ],
    selectedSupplierId: 'sup-02',
    selectionJustification: 'Cambodia Steel has SD400 stock ready with lowest unit rate of $680/t.',
    status: 'APPROVED',
  }
];

// Contract Budget Lines (Section 4B - Module 11)
export const initialBudgetLines: BudgetLine[] = [
  { id: 'bl-01', projectId: 'proj-01', costCode: 'Z.70', description: 'Preliminaries', unit: 'item', contractQty: 1, contractRateUSD: 33000, budgetQty: 1, budgetRateUSD: 28000, totalBudgetUSD: 28000, committedCostUSD: 26500, actualCostUSD: 15400, forecastCostUSD: 28000 },
  { id: 'bl-02', projectId: 'proj-01', costCode: 'B.01', description: 'Piling Works', unit: 'm', contractQty: 2400, contractRateUSD: 45.00, budgetQty: 2400, budgetRateUSD: 41.50, totalBudgetUSD: 99600, committedCostUSD: 99600, actualCostUSD: 99600, forecastCostUSD: 99600 },
  { id: 'bl-03', projectId: 'proj-01', costCode: 'B.02.01', description: 'Concrete in Pile Caps & Beams', unit: 'm3', contractQty: 850, contractRateUSD: 110.00, budgetQty: 850, budgetRateUSD: 102.00, totalBudgetUSD: 86700, committedCostUSD: 86700, actualCostUSD: 86700, forecastCostUSD: 86700 },
  { id: 'bl-04', projectId: 'proj-01', costCode: 'B.04.01', description: 'Concrete in Columns G-10F', unit: 'm3', contractQty: 1200, contractRateUSD: 123.01, budgetQty: 1200, budgetRateUSD: 116.00, totalBudgetUSD: 139200, committedCostUSD: 98400, actualCostUSD: 36500, forecastCostUSD: 139200 },
  { id: 'bl-05', projectId: 'proj-01', costCode: 'B.04.04', description: 'High-Tensile Rebar SD400', unit: 't', contractQty: 450, contractRateUSD: 1041.90, budgetQty: 450, budgetRateUSD: 980.00, totalBudgetUSD: 441000, committedCostUSD: 306000, actualCostUSD: 185000, forecastCostUSD: 441000 },
  { id: 'bl-06', projectId: 'proj-01', costCode: 'C.09.01', description: '100mm thick brick wall', unit: 'm2', contractQty: 14500, contractRateUSD: 9.12, budgetQty: 14500, budgetRateUSD: 8.40, totalBudgetUSD: 121800, committedCostUSD: 11000, actualCostUSD: 2500, forecastCostUSD: 121800 },
];

// Interim Claims (Section 4B - Module 13)
export const initialClaims: InterimClaim[] = [
  {
    id: 'clm-01',
    projectId: 'proj-01',
    claimNumber: 1,
    periodEnding: '2026-03-31',
    status: 'PAID',
    totalValueUSD: 148500,
    previousValueUSD: 0,
    thisPeriodValueUSD: 148500,
    retentionUSD: 14850, // 10%
    materialsOnSiteUSD: 25000,
    variationValueUSD: 0,
    vatUSD: 15865, // 10% on (net claim + materials)
    netClaimUSD: 158650,
    certifiedValueUSD: 158650,
    certifiedDate: '2026-04-10',
    paymentCertificateRef: 'CB-SCH-PC-001',
    lines: [],
  },
  {
    id: 'clm-02',
    projectId: 'proj-01',
    claimNumber: 2,
    periodEnding: '2026-04-30',
    status: 'CERTIFIED',
    totalValueUSD: 345600,
    previousValueUSD: 148500,
    thisPeriodValueUSD: 197100,
    retentionUSD: 19710,
    materialsOnSiteUSD: 35000,
    variationValueUSD: 4500, // Variation claim added!
    vatUSD: 21689,
    netClaimUSD: 216890,
    certifiedValueUSD: 210000, // Client deducted some materials on site
    certifiedDate: '2026-05-12',
    paymentCertificateRef: 'CB-SCH-PC-002',
    lines: [],
  },
  {
    id: 'clm-03',
    projectId: 'proj-01',
    claimNumber: 3,
    periodEnding: '2026-05-31',
    status: 'SUBMITTED',
    totalValueUSD: 512000,
    previousValueUSD: 345600,
    thisPeriodValueUSD: 166400,
    retentionUSD: 16640,
    materialsOnSiteUSD: 12000,
    variationValueUSD: 18200,
    vatUSD: 17996,
    netClaimUSD: 179960,
    lines: [
      {
        id: 'clml-01',
        claimId: 'clm-03',
        boqLineId: 'boq-02-01',
        itemNumber: '2.1',
        description: 'Piling works - Spun pile driving',
        unit: 'm',
        boqQty: 2400,
        rateUSD: 45.00,
        boqTotalUSD: 108000,
        prevQty: 2000,
        prevPercent: 83.3,
        thisPeriodQty: 400,
        thisPeriodPercent: 16.7,
        cumulativeQty: 2400,
        cumulativePercent: 100,
        cumulativeValueUSD: 108000,
      },
      {
        id: 'clml-02',
        claimId: 'clm-03',
        boqLineId: 'boq-03-01',
        itemNumber: '3.1',
        description: 'Grade 35/45 reinforced concrete in columns',
        unit: 'm3',
        boqQty: 1200,
        rateUSD: 123.01,
        boqTotalUSD: 147612,
        prevQty: 300,
        prevPercent: 25.0,
        thisPeriodQty: 150,
        thisPeriodPercent: 12.5,
        cumulativeQty: 450,
        cumulativePercent: 37.5,
        cumulativeValueUSD: 55354.5,
      }
    ],
  },
];

// Variation Orders (Section 4B - Module 15)
export const initialVariations: VariationOrder[] = [
  {
    id: 'vo-01',
    projectId: 'proj-01',
    voNumber: 'VO-001',
    title: 'Waterproofing upgrade in Ground Floor Wet Zones',
    description: 'Add cementitious waterproofing coats and corner backing tape up to 1.8m height in all ground floor kitchens and science prep rooms to prevent moisture migration.',
    status: 'APPROVED',
    costImpactUSD: 4500.00,
    timeImpactDays: 2,
    drawingRef: 'CB-SCH-ARC-DWG-101 Rev C',
    instructionRef: 'EI-SCH-004',
    submittedBy: 'Sopheap Vong',
    submittedAt: '2026-04-12',
    approvedBy: 'Nara Phandara',
    approvedAt: '2026-04-18',
    clientApprovalRef: 'CA-VO-001',
  },
  {
    id: 'vo-02',
    projectId: 'proj-01',
    voNumber: 'VO-002',
    title: 'Reinforced Concrete Foundation Grade Class Upgrade',
    description: 'Instructed by client consultant to upgrade foundation structural concrete mix from Grade 30/37 to Grade 35/45 for Chroy Changvar soil salinity precautions.',
    status: 'SUBMITTED',
    costImpactUSD: 18200.00,
    timeImpactDays: 0,
    drawingRef: 'CB-SCH-STR-DWG-002 Rev B',
    instructionRef: 'EI-SCH-009',
    submittedBy: 'Dararith Meas',
    submittedAt: '2026-05-14',
  },
  {
    id: 'vo-03',
    projectId: 'proj-01',
    voNumber: 'VO-003',
    title: 'Exterior brick partition alterations for Fire Hose cabinets',
    description: 'Identified recess framing changes on Floor 2-5 grids. High-tension steel reinforcement lintels needed around openings.',
    status: 'PRICED',
    costImpactUSD: 2450.00,
    timeImpactDays: 1,
    submittedBy: 'Chanthou Sok',
    submittedAt: '2026-06-01',
  }
];

// Audit Logs (Section 7)
export const initialAuditLogs: AuditLogEntry[] = [
  { id: 'al-01', projectId: 'proj-01', userId: 'user-04', userName: 'Sokha Long', userRole: 'ESTIMATOR', action: 'CREATE_RATE_BUILDUP', details: 'Created rate build-up for Grade 35 Concrete Columns ($123.01)', timestamp: '2026-02-15T09:12:00Z' },
  { id: 'al-02', projectId: 'proj-01', userId: 'user-01', userName: 'Sopheap Vong', userRole: 'QS_MANAGER', action: 'APPROVE_BOQ', details: 'Released and locked Contract BOQ Version 1.0 for School Pilot project', timestamp: '2026-02-28T16:45:00Z' },
  { id: 'al-03', projectId: 'proj-01', userId: 'user-03', userName: 'Chanthou Sok', userRole: 'QS', action: 'SUBMIT_CLAIM', details: 'Submitted Interim Payment Claim #3 for Month Ending May ($179,960 Net)', timestamp: '2026-06-02T11:20:00Z' },
  { id: 'al-04', projectId: 'proj-01', userId: 'user-01', userName: 'Sopheap Vong', userRole: 'QS_MANAGER', action: 'UPDATE_LIBRARY', details: 'Approved material supplier change: Chip Mong cement price adjusted from $4.00 to $4.10 per bag', timestamp: '2026-06-10T14:05:00Z' },
];

// Notifications
export const initialNotifications: Notification[] = [
  { id: 'nt-01', userId: 'user-01', title: 'Pending Tender Price Sign-Off', message: 'Estimator Sokha Long submitted Riverside Tower tender rate build-ups for your review.', isRead: false, createdAt: '2026-07-08T18:30:00Z' },
  { id: 'nt-02', userId: 'user-05', title: 'New Variation Submitted', message: 'QS Dararith Meas submitted VO-002 (Foundation Grade Upgrade, $18,200) for PM review.', isRead: false, createdAt: '2026-07-08T19:15:00Z' },
  { id: 'nt-03', userId: 'user-07', title: 'Payment Claim Submitted', message: 'School Project Interim Payment Claim #3 is submitted and awaits certified certificate capture.', isRead: true, createdAt: '2026-07-07T10:00:00Z' },
];
