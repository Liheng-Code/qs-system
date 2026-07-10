/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// User and Role system
export type UserRole = 
  | 'QS_MANAGER' 
  | 'SENIOR_QS' 
  | 'QS' 
  | 'ESTIMATOR' 
  | 'PROJECT_MANAGER' 
  | 'PROCUREMENT_OFFICER' 
  | 'FINANCE' 
  | 'DIRECTOR' 
  | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface Company {
  id: string;
  name: string;
  country: string;
  defaultCurrency: string; // e.g. "USD"
  secondaryCurrency: string; // e.g. "KHR"
  exchangeRate: number; // e.g. 4100
  vatRate: number; // e.g. 10 (for 10%)
}

// Construction Projects
export interface Project {
  id: string;
  name: string;
  code: string;
  location: string;
  status: 'TENDER' | 'LIVE' | 'CLOSEOUT' | 'COMPLETED';
  gfa: number; // Gross Floor Area in m2
  footprint: number; // Footprint in m2
  floors: number;
  contractSum?: number;
  startDate?: string;
  endDate?: string;
  currency: string;
}

// Cost Code Library (Hierarchical WBS)
export interface CostCode {
  id: string;
  code: string; // e.g., "03-CONC-COL"
  name: string; // e.g., "Concrete in Columns"
  parentCode?: string; // e.g., "03-CONC" or "03"
  level: number; // 1, 2, 3
  description?: string; // Optional spec details
}

// Item Description Library
export interface ItemDescription {
  id: string;
  costCode: string;
  description: string;
  unit: string; // e.g., "m3", "m2", "kg", "t"
}

// Central Pricing Libraries
export interface MaterialRate {
  id: string;
  name: string;
  specification: string;
  unit: string;
  basePriceUSD: number;
  supplierId: string;
  quotationDate: string;
  validUntil: string;
  deliveryTerms: string;
}

export interface LaborRate {
  id: string;
  trade: string; // e.g., "Carpenter", "Steel Fixer", "General Laborer"
  dayRateUSD: number;
  hourlyRateUSD: number;
}

export interface ProductivityNorm {
  id: string;
  activityCode: string; // e.g. "FRM-COL"
  activityName: string; // e.g. "Formwork to Column"
  unit: string; // e.g. "m2"
  trade: string; // e.g. "Carpenter"
  outputPerDay: number; // e.g. 4.5 m2 per man-day
}

export interface EquipmentRate {
  id: string;
  name: string; // e.g., "Mobile Crane 50T", "Concrete Pump"
  rentalRateUSD: number;
  rentalUnit: 'DAY' | 'HOUR' | 'MONTH';
  supplierId: string;
}

// Unit Rate Build-Up Engine
export interface RateBuildUpComponent {
  id: string;
  rateBuildUpId: string;
  type: 'MATERIAL' | 'LABOR' | 'EQUIPMENT' | 'SUBCONTRACT' | 'OTHER';
  referenceId: string; // Matches MaterialRate.id, LaborRate.id, etc.
  name: string;
  unit: string;
  quantity: number; // Quantity per unit of output
  rateUSD: number;
  wastePercent?: number; // for materials
  productivity?: number; // output per day for labor
  totalUSD: number;
}

export interface RateBuildUp {
  id: string;
  costCode: string;
  itemName: string;
  outputUnit: string; // e.g. "m3"
  materialCostUSD: number;
  laborCostUSD: number;
  equipmentCostUSD: number;
  subcontractCostUSD: number;
  otherCostUSD: number;
  primeCostUSD: number; // material + labor + equip + sub + other
  wasteAllowanceUSD: number;
  overheadPercent: number; // e.g. 5 for 5%
  profitPercent: number; // e.g. 10 for 10%
  riskPercent: number; // e.g. 2 for 2%
  finalRateUSD: number;
  components: RateBuildUpComponent[];
}

// Supplier & Subcontractor Directory
export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  trade: string; // e.g. "Ready-mix Concrete", "Rebar", "Formwork Scaffolding"
  rating: number; // 1-5 stars
  isPreferred: boolean;
  status: 'ACTIVE' | 'BLACKLISTED' | 'PROBATION';
}

// Quantity Takeoff (Takeoff lines entered by QS)
export interface TakeoffLine {
  id: string;
  projectId: string;
  drawingRef: string;
  location: string; // e.g., "1st Floor Columns Grid A-C"
  costCode: string;
  description: string;
  formula: string; // e.g., "12 * 0.4 * 0.4 * 3.8"
  dimensions: {
    count?: number;
    length?: number;
    width?: number;
    height?: number;
  };
  quantity: number; // Result of formula or dimensions
  unit: string;
  remarks?: string;
  createdBy: string;
  createdAt: string;
}

// Bill of Quantities (BOQ)
export interface BOQLine {
  id: string;
  projectId: string;
  itemNumber: string; // e.g. "3.1"
  costCode: string;
  description: string;
  unit: string;
  quantity: number;
  rateUSD: number;
  totalUSD: number;
  remarks?: string;
  revision: number;
}

export interface BOQVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  status: 'DRAFT' | 'APPROVED' | 'SUPERSEDED';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  remarks: string;
}

// Subcontractor & Supplier Quotation Comparison
export interface QuotationComparison {
  id: string;
  projectId: string;
  costCode: string;
  packageName: string; // e.g., "Concrete Supply Package"
  requiredQuantity: number;
  unit: string;
  quotes: {
    supplierId: string;
    supplierName: string;
    unitRateUSD: number;
    totalUSD: number;
    validity: string;
    remarks: string;
    isLowest: boolean;
    isTechnicalPassed: boolean;
  }[];
  selectedSupplierId?: string;
  selectionJustification?: string;
  status: 'PENDING' | 'APPROVED';
}

// Contract Budget setup (Locked baseline)
export interface BudgetLine {
  id: string;
  projectId: string;
  costCode: string;
  description: string;
  unit: string;
  contractQty: number;
  contractRateUSD: number;
  budgetQty: number; // Quantity targeted for procurement
  budgetRateUSD: number; // Internal target rate
  totalBudgetUSD: number;
  committedCostUSD: number; // Cost from issued subcontracts/POs
  actualCostUSD: number; // Paid to date
  forecastCostUSD: number; // Forecast final cost
}

// Interim Payment Claims (Site work-done tracking)
export interface InterimClaim {
  id: string;
  projectId: string;
  claimNumber: number;
  periodEnding: string;
  status: 'DRAFT' | 'SUBMITTED' | 'CERTIFIED' | 'PAID';
  totalValueUSD: number;
  previousValueUSD: number;
  thisPeriodValueUSD: number;
  retentionUSD: number; // typically 10% on work done, capped at 5% of Contract Sum
  materialsOnSiteUSD: number;
  variationValueUSD: number;
  vatUSD: number;
  netClaimUSD: number;
  certifiedValueUSD?: number;
  certifiedDate?: string;
  paymentCertificateRef?: string;
  lines: InterimClaimLine[];
}

export interface InterimClaimLine {
  id: string;
  claimId: string;
  boqLineId: string;
  itemNumber: string;
  description: string;
  unit: string;
  boqQty: number;
  rateUSD: number;
  boqTotalUSD: number;
  prevQty: number;
  prevPercent: number;
  thisPeriodQty: number;
  thisPeriodPercent: number;
  cumulativeQty: number;
  cumulativePercent: number;
  cumulativeValueUSD: number;
}

// Variation Management (VO Register)
export interface VariationOrder {
  id: string;
  projectId: string;
  voNumber: string; // e.g. "VO-001"
  title: string;
  description: string;
  status: 'IDENTIFIED' | 'INSTRUCTED' | 'MEASURED' | 'PRICED' | 'SUBMITTED' | 'NEGOTIATED' | 'APPROVED' | 'REJECTED';
  costImpactUSD: number;
  timeImpactDays: number;
  drawingRef?: string;
  instructionRef?: string;
  submittedBy: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  clientApprovalRef?: string;
}

export interface VariationLine {
  id: string;
  voId: string;
  description: string;
  unit: string;
  quantity: number;
  rateUSD: number;
  totalUSD: number;
}

// Drawing Register & Document Control
export interface Drawing {
  id: string;
  projectId: string;
  drawingNumber: string;
  title: string;
  discipline: 'STRUCTURAL' | 'ARCHITECTURAL' | 'MEP' | 'CIVIL';
  currentRevision: string;
  revisions: DrawingRevision[];
}

export interface DrawingRevision {
  id: string;
  drawingId: string;
  revisionName: string; // e.g. "A", "B", "0"
  status: 'TENDER' | 'CONSTRUCTION' | 'AS_BUILT' | 'SUPERSEDED';
  issueDate: string;
  issuedBy: string;
  fileUrl: string;
}

// RFIs / Clarification Register
export interface RFI {
  id: string;
  projectId: string;
  rfiNumber: string; // e.g., "RFI-001"
  subject: string;
  question: string;
  drawingRef?: string;
  status: 'OPEN' | 'SUBMITTED' | 'ANSWERED' | 'CLOSED';
  assignedTo: string; // e.g., "Architect", "MEP Engineer"
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
}

// Approvals & Workflows
export interface ApprovalStep {
  id: string;
  targetId: string; // e.g. InterimClaim.id or VariationOrder.id or RateBuildUp.id
  targetType: 'TENDER_PRICE' | 'BOQ_RELEASE' | 'VARIATION_ORDER' | 'PAYMENT_CLAIM' | 'PURCHASE_REC' | 'LIBRARY_CHANGE';
  stepNumber: number;
  approverRole: UserRole;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  signedBy?: string;
  signedAt?: string;
  comments?: string;
}

// System Audit Logs
export interface AuditLogEntry {
  id: string;
  projectId?: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string; // e.g. "UPDATE_RATE_BUILDUP"
  details: string; // e.g. "Concrete rate build-up updated from 110 USD to 115 USD"
  timestamp: string;
}

// Notifications
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  targetUrl?: string;
}
