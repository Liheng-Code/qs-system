import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

// Load initial data for first-time setup
import { 
  initialCompany, initialUsers, initialProjects, 
  initialCostCodes, initialSuppliers, initialMaterialRates, 
  initialLaborRates, initialProductivityNorms, initialEquipmentRates, 
  initialRateBuildUps, initialDrawings, initialRFIs, 
  initialTakeoffs, initialBOQLines, initialQuotationComparisons, 
  initialBudgetLines, initialClaims, initialVariations, 
  initialAuditLogs, initialNotifications 
} from './src/data/initialData.js';

import { 
  User, Project, CostCode, Supplier, MaterialRate, 
  LaborRate, ProductivityNorm, EquipmentRate, RateBuildUp, 
  Drawing, RFI, TakeoffLine, BOQLine, QuotationComparison, 
  BudgetLine, InterimClaim, VariationOrder, AuditLogEntry, 
  Notification 
} from './src/types';

const DB_FILE = path.join(process.cwd(), 'qs_db.json');
const DB_FILE_HYPHEN = path.join(process.cwd(), 'qs-db.json');
const SHEETS_CONFIG_FILE = path.join(process.cwd(), 'qs_sheets_config.json');

// Global OAuth Token and Google Sheets Config
let activeAccessToken: string | null = null;

interface SheetsConfig {
  spreadsheetId: string | null;
  spreadsheetName: string | null;
  spreadsheetUrl: string | null;
  linkedEmail: string | null;
  lastSyncedAt: string | null;
  lastSyncError?: string | null;
}

let sheetsConfig: SheetsConfig = {
  spreadsheetId: null,
  spreadsheetName: null,
  spreadsheetUrl: null,
  linkedEmail: null,
  lastSyncedAt: null,
};

function loadSheetsConfig() {
  try {
    if (fs.existsSync(SHEETS_CONFIG_FILE)) {
      const data = fs.readFileSync(SHEETS_CONFIG_FILE, 'utf-8');
      sheetsConfig = JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load Google Sheets config.', e);
  }
}

function saveSheetsConfig() {
  try {
    fs.writeFileSync(SHEETS_CONFIG_FILE, JSON.stringify(sheetsConfig, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save Google Sheets config.', e);
  }
}

const SHEET_TABS = [
  'company', 'users', 'projects', 'costCodes', 'suppliers',
  'materials', 'laborRates', 'productivityNorms', 'equipmentRates', 'rateBuildUps',
  'drawings', 'rfis', 'takeoffs', 'boqLines', 'quotations',
  'budgetLines', 'claims', 'variations', 'auditLogs', 'notifications'
];

function objectsToSheetValues(arr: any[]): any[][] {
  if (!arr || arr.length === 0) return [["_empty"]];
  const keys = Array.from(new Set(arr.flatMap(obj => Object.keys(obj))));
  const rows: any[][] = [keys];
  for (const obj of arr) {
    const row = keys.map(key => {
      const val = obj[key];
      if (val === undefined || val === null) return "";
      if (typeof val === 'object') return JSON.stringify(val);
      return val;
    });
    rows.push(row);
  }
  return rows;
}

function sheetValuesToObjects(rows: any[][]): any[] {
  if (!rows || rows.length < 2) return [];
  const keys = rows[0];
  if (keys.length === 1 && keys[0] === "_empty") return [];
  const arr: any[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const obj: any = {};
    for (let j = 0; j < keys.length; j++) {
      const key = keys[j];
      const val = row[j];
      if (val === undefined || val === null || val === "") {
        continue;
      }
      
      if (val === "true" || val === true) {
        obj[key] = true;
        continue;
      }
      if (val === "false" || val === false) {
        obj[key] = false;
        continue;
      }
      
      // Parse numbers
      if (typeof val === 'string' && !isNaN(Number(val)) && val.trim() !== '') {
        obj[key] = Number(val);
        continue;
      }
      
      // Parse JSON
      if (typeof val === 'string' && (val.startsWith("[") || val.startsWith("{"))) {
        try {
          obj[key] = JSON.parse(val);
          continue;
        } catch (e) {
          // ignore and keep as string
        }
      }
      
      obj[key] = val;
    }
    arr.push(obj);
  }
  return arr;
}

async function pushToGoogleSheets(accessToken: string, spreadsheetId: string) {
  const data: any[] = [];
  
  for (const tab of SHEET_TABS) {
    let arr = (db as any)[tab];
    if (tab === 'company') {
      arr = [db.company];
    }
    if (!arr) arr = [];
    
    const values = objectsToSheetValues(arr);
    data.push({
      range: `${tab}!A1`,
      values
    });
  }
  
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data
    })
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Sheets batchUpdate failed: ${response.statusText} (${errorText})`);
  }
  
  return await response.json();
}

async function pullFromGoogleSheets(accessToken: string, spreadsheetId: string) {
  const rangesQuery = SHEET_TABS.map(tab => `ranges=${tab}!A:Z`).join('&');
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Sheets batchGet failed: ${response.statusText} (${errorText})`);
  }
  
  const result = await response.json();
  const valueRanges = result.valueRanges || [];
  
  const newDb: any = {};
  
  for (let i = 0; i < SHEET_TABS.length; i++) {
    const tab = SHEET_TABS[i];
    const vr = valueRanges.find((item: any) => item.range && item.range.startsWith(tab)) || valueRanges[i];
    const rows = vr ? vr.values : null;
    const objects = sheetValuesToObjects(rows);
    
    if (tab === 'company') {
      newDb.company = objects[0] || db.company;
    } else {
      newDb[tab] = objects;
    }
  }
  
  db = {
    ...db,
    ...newDb
  };
  
  // Save locally
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    fs.writeFileSync(DB_FILE_HYPHEN, JSON.stringify(db, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save database files during pull.', e);
  }
}

// Interface for full database state
interface DBState {
  company: any;
  users: User[];
  projects: Project[];
  costCodes: CostCode[];
  suppliers: Supplier[];
  materials: MaterialRate[];
  laborRates: LaborRate[];
  productivityNorms: ProductivityNorm[];
  equipmentRates: EquipmentRate[];
  rateBuildUps: RateBuildUp[];
  drawings: Drawing[];
  rfis: RFI[];
  takeoffs: TakeoffLine[];
  boqLines: BOQLine[];
  quotations: QuotationComparison[];
  budgetLines: BudgetLine[];
  claims: InterimClaim[];
  variations: VariationOrder[];
  auditLogs: AuditLogEntry[];
  notifications: Notification[];
}

// Global active in-memory database
let db: DBState = {
  company: initialCompany,
  users: initialUsers,
  projects: initialProjects,
  costCodes: initialCostCodes,
  suppliers: initialSuppliers,
  materials: initialMaterialRates,
  laborRates: initialLaborRates,
  productivityNorms: initialProductivityNorms,
  equipmentRates: initialEquipmentRates,
  rateBuildUps: initialRateBuildUps,
  drawings: initialDrawings,
  rfis: initialRFIs,
  takeoffs: initialTakeoffs,
  boqLines: initialBOQLines,
  quotations: initialQuotationComparisons,
  budgetLines: initialBudgetLines,
  claims: initialClaims,
  variations: initialVariations,
  auditLogs: initialAuditLogs,
  notifications: initialNotifications,
};

// Safe math formula parser for quantity takeoff calculations
function evaluateMathExpression(expr: string): number {
  try {
    // Sanitize to only allow numbers, operators: +, -, *, /, (, ), decimals, and spaces
    const cleanExpr = expr.replace(/[^0-9+\-*/().\s]/g, '');
    if (!cleanExpr || cleanExpr.trim() === '') return 0;
    
    // Use Function to evaluate the mathematical expression safely in sandbox
    const result = new Function(`return (${cleanExpr})`)();
    return typeof result === 'number' && !isNaN(result) && isFinite(result) ? Number(result.toFixed(3)) : 0;
  } catch (e) {
    console.error('Error evaluating formula:', expr, e);
    return 0;
  }
}

// Persistent Storage Management
function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      db = JSON.parse(data);
      console.log('Database loaded successfully with', db.projects.length, 'projects.');
    } else if (fs.existsSync(DB_FILE_HYPHEN)) {
      const data = fs.readFileSync(DB_FILE_HYPHEN, 'utf-8');
      db = JSON.parse(data);
      console.log('Database loaded successfully from hyphen file.');
    } else {
      saveDatabase();
      console.log('Database initialized from seed data.');
    }
  } catch (e) {
    console.error('Failed to load database. Using memory fallback.', e);
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    fs.writeFileSync(DB_FILE_HYPHEN, JSON.stringify(db, null, 2), 'utf-8');
    
    // Auto-sync modifications in real-time to Google Sheets
    if (sheetsConfig && sheetsConfig.spreadsheetId && activeAccessToken) {
      console.log('Auto-syncing database changes to Google Sheets...');
      pushToGoogleSheets(activeAccessToken, sheetsConfig.spreadsheetId)
        .then(() => {
          sheetsConfig.lastSyncedAt = new Date().toISOString();
          sheetsConfig.lastSyncError = null;
          saveSheetsConfig();
          console.log('Google Sheets auto-save completed.');
        })
        .catch(err => {
          console.error('Failed to auto-sync to Google Sheets:', err);
          sheetsConfig.lastSyncError = err.message || String(err);
          saveSheetsConfig();
        });
    } else if (sheetsConfig && sheetsConfig.spreadsheetId && !activeAccessToken) {
      console.warn('Auto-sync skipped: No active access token captured on the server.');
      sheetsConfig.lastSyncError = 'No active access token on server. Please open the Google Sheets DB page to re-authenticate.';
      saveSheetsConfig();
    }
  } catch (e) {
    console.error('Failed to save database.', e);
  }
}

// Log a system audit entry
function addAuditLog(userId: string, action: string, details: string, projectId?: string) {
  const user = db.users.find(u => u.id === userId) || db.users[0];
  const newLog: AuditLogEntry = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    projectId,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    action,
    details,
    timestamp: new Date().toISOString(),
  };
  db.auditLogs.unshift(newLog);
  // Keep logs to max 100 entries to prevent file bloating
  if (db.auditLogs.length > 100) {
    db.auditLogs = db.auditLogs.slice(0, 100);
  }
  
  // Also push a notification for managers if it's an important action
  if (action.includes('SUBMIT') || action.includes('APPROVE') || action.includes('REJECT') || action.includes('UPDATE_RATE')) {
    const managers = db.users.filter(u => u.role === 'QS_MANAGER' || u.role === 'DIRECTOR' || u.role === 'PROJECT_MANAGER');
    managers.forEach(m => {
      if (m.id !== userId) {
        db.notifications.unshift({
          id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          userId: m.id,
          title: `Activity Alert: ${action.replace('_', ' ')}`,
          message: `${user.name} (${user.role}) performed: ${details}`,
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    });
  }
  saveDatabase();
}

// Helper to recalculate rate build-ups when component rates change
function recalculateAllRateBuildUps() {
  let updatedCount = 0;
  db.rateBuildUps = db.rateBuildUps.map(rb => {
    let primeCost = 0;
    let wasteAllowance = 0;
    
    const updatedComponents = rb.components.map(comp => {
      let currentRate = comp.rateUSD;
      
      if (comp.type === 'MATERIAL') {
        const mat = db.materials.find(m => m.id === comp.referenceId);
        if (mat) {
          currentRate = mat.basePriceUSD;
        }
      } else if (comp.type === 'LABOR') {
        const lab = db.laborRates.find(l => l.id === comp.referenceId);
        if (lab) {
          currentRate = lab.dayRateUSD;
        }
      } else if (comp.type === 'EQUIPMENT') {
        const eq = db.equipmentRates.find(e => e.id === comp.referenceId);
        if (eq) {
          currentRate = eq.rentalRateUSD;
        }
      }
      
      const wasteFactor = 1 + (comp.wastePercent || 0) / 100;
      const compTotal = comp.quantity * currentRate * wasteFactor;
      
      if (comp.type === 'MATERIAL') {
        wasteAllowance += comp.quantity * currentRate * (comp.wastePercent || 0) / 100;
      }
      
      primeCost += compTotal;
      
      return {
        ...comp,
        rateUSD: currentRate,
        totalUSD: Number(compTotal.toFixed(3)),
      };
    });
    
    // Group components back by type
    const materialsSum = updatedComponents.filter(c => c.type === 'MATERIAL').reduce((sum, c) => sum + c.totalUSD, 0);
    const laborSum = updatedComponents.filter(c => c.type === 'LABOR').reduce((sum, c) => sum + c.totalUSD, 0);
    const equipSum = updatedComponents.filter(c => c.type === 'EQUIPMENT').reduce((sum, c) => sum + c.totalUSD, 0);
    const subSum = updatedComponents.filter(c => c.type === 'SUBCONTRACT').reduce((sum, c) => sum + c.totalUSD, 0);
    const otherSum = updatedComponents.filter(c => c.type === 'OTHER').reduce((sum, c) => sum + c.totalUSD, 0);
    
    const computedPrimeCost = materialsSum + laborSum + equipSum + subSum + otherSum;
    
    // Add markups: overhead %, profit %, risk %
    const markupFactor = 1 + (rb.overheadPercent + rb.profitPercent + rb.riskPercent) / 100;
    const finalRate = Number((computedPrimeCost * markupFactor).toFixed(2));
    
    if (finalRate !== rb.finalRateUSD) {
      updatedCount++;
    }
    
    return {
      ...rb,
      materialCostUSD: Number(materialsSum.toFixed(2)),
      laborCostUSD: Number(laborSum.toFixed(2)),
      equipmentCostUSD: Number(equipSum.toFixed(2)),
      subcontractCostUSD: Number(subSum.toFixed(2)),
      otherCostUSD: Number(otherSum.toFixed(2)),
      primeCostUSD: Number(computedPrimeCost.toFixed(2)),
      wasteAllowanceUSD: Number(wasteAllowance.toFixed(2)),
      finalRateUSD: finalRate,
      components: updatedComponents,
    };
  });
  
  if (updatedCount > 0) {
    console.log(`Recalculated Rate Library. Updated ${updatedCount} unit rate models in real-time.`);
    saveDatabase();
  }
}

// Real-time calculation: Re-measure Takeoffs and Sync to BOQ Quantities
function syncTakeoffsToBOQ(projectId: string) {
  // Aggregate takeoff quantities by Cost Code
  const takeoffSumsByCode: Record<string, { quantity: number; unit: string }> = {};
  
  db.takeoffs
    .filter(tk => tk.projectId === projectId)
    .forEach(tk => {
      if (!takeoffSumsByCode[tk.costCode]) {
        takeoffSumsByCode[tk.costCode] = { quantity: 0, unit: tk.unit };
      }
      takeoffSumsByCode[tk.costCode].quantity += tk.quantity;
    });
    
  // Update BOQ lines matching these cost codes
  let syncedCount = 0;
  db.boqLines = db.boqLines.map(line => {
    if (line.projectId === projectId && takeoffSumsByCode[line.costCode]) {
      const takeSum = takeoffSumsByCode[line.costCode].quantity;
      const roundedTakeSum = Number(takeSum.toFixed(2));
      
      if (line.quantity !== roundedTakeSum) {
        syncedCount++;
        return {
          ...line,
          quantity: roundedTakeSum,
          totalUSD: Number((roundedTakeSum * line.rateUSD).toFixed(2)),
        };
      }
    }
    return line;
  });
  
  // Recalculate contract budget baselines and committed forecast costs accordingly
  recalculateBudgets(projectId);
  
  if (syncedCount > 0) {
    console.log(`Synced takeoffs to BOQ for project ${projectId}. Recalculated ${syncedCount} item lines.`);
    saveDatabase();
  }
}

// Recalculate Contract Budget forecast & actual metrics (Budget vs Committed vs Actual vs Forecast)
function recalculateBudgets(projectId: string) {
  db.budgetLines = db.budgetLines.map(budget => {
    if (budget.projectId !== projectId) return budget;
    
    // Find matching BOQ line sum
    const boqLine = db.boqLines.find(l => l.projectId === projectId && l.costCode === budget.costCode);
    const contractVal = boqLine ? boqLine.totalUSD : budget.contractQty * budget.contractRateUSD;
    
    // Find variations that are approved
    const approvedVOs = db.variations.filter(v => v.projectId === projectId && v.status === 'APPROVED');
    // Sum variations for this cost code (simulated share)
    let voImpactSum = 0;
    if (budget.costCode === '03-CONC-COL') {
      voImpactSum = approvedVOs.reduce((sum, v) => v.title.includes('Columns') || v.title.includes('Upgrade') ? sum + v.costImpactUSD : sum, 0);
    } else if (budget.costCode === '04-WALL-100') {
      voImpactSum = approvedVOs.reduce((sum, v) => v.title.includes('brick') || v.title.includes('Waterproofing') ? sum + v.costImpactUSD : sum, 0);
    }
    
    // Forecast cost = Committed + Remaining Budget + VOs
    const committed = budget.committedCostUSD;
    const actual = budget.actualCostUSD;
    const forecast = Number((committed + Math.max(0, budget.totalBudgetUSD - committed) + voImpactSum).toFixed(2));
    
    return {
      ...budget,
      contractQty: boqLine ? boqLine.quantity : budget.contractQty,
      contractRateUSD: boqLine ? boqLine.rateUSD : budget.contractRateUSD,
      actualCostUSD: actual,
      forecastCostUSD: forecast,
    };
  });
}

// Start the Express Server
async function startServer() {
  loadDatabase();
  loadSheetsConfig();
  
  const app = express();
  app.use(express.json());

  // Capture user authorization token for Google Sheets sync
  app.use((req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeAccessToken = authHeader.split(' ')[1];
    }
    next();
  });
  const PORT = 3000;

  // 1. HEALTH AND STATUS ENDPOINT
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
  });

  // 2. BACKEND STATE ACCESS
  app.get('/api/state', (req, res) => {
    res.json(db);
  });

  // Serve formatted database JSON directly for browser review (supports both underscore and hyphen filenames)
  app.get(['/qs_db.json', '/qs-db.json', '/api/db'], (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(db, null, 2));
  });

  // Serve database file as downloadable attachment
  app.get('/api/db/download', (req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="qs_db.json"');
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(db, null, 2));
  });

  // Reset database state to seed values
  app.post('/api/state/reset', (req, res) => {
    const { userId } = req.body;
    db = {
      company: initialCompany,
      users: initialUsers,
      projects: initialProjects,
      costCodes: initialCostCodes,
      suppliers: initialSuppliers,
      materials: initialMaterialRates,
      laborRates: initialLaborRates,
      productivityNorms: initialProductivityNorms,
      equipmentRates: initialEquipmentRates,
      rateBuildUps: initialRateBuildUps,
      drawings: initialDrawings,
      rfis: initialRFIs,
      takeoffs: initialTakeoffs,
      boqLines: initialBOQLines,
      quotations: initialQuotationComparisons,
      budgetLines: initialBudgetLines,
      claims: initialClaims,
      variations: initialVariations,
      auditLogs: initialAuditLogs,
      notifications: initialNotifications,
    };
    saveDatabase();
    addAuditLog(userId || 'user-09', 'RESET_SYSTEM', 'Database reset to original pilot school project seed baseline');
    res.json({ status: 'success', message: 'System state reset.' });
  });

  // 3. MASTER PROJECTS
  app.get('/api/projects', (req, res) => {
    res.json(db.projects);
  });

  app.post('/api/projects', (req, res) => {
    const { project, userId } = req.body;
    const newProj: Project = {
      ...project,
      id: `proj-${Date.now()}`,
      status: project.status || 'TENDER',
    };
    db.projects.push(newProj);
    
    // Automatically seed basic BOQ lines for new tenders to save user typing
    if (newProj.status === 'TENDER') {
      db.boqLines.push(
        { id: `boq-${Date.now()}-1`, projectId: newProj.id, itemNumber: '1.1', costCode: '01', description: 'Preliminaries Site Office & Signboard', unit: 'month', quantity: 6, rateUSD: 1000, totalUSD: 6000, revision: 1 },
        { id: `boq-${Date.now()}-2`, projectId: newProj.id, itemNumber: '2.1', costCode: '02-FND-CONC', description: 'Excavation and Soil leveling backfill', unit: 'm3', quantity: 300, rateUSD: 12, totalUSD: 3600, revision: 1 },
        { id: `boq-${Date.now()}-3`, projectId: newProj.id, itemNumber: '3.1', costCode: '03-CONC-COL', description: 'Grade 35 Concrete columns structure', unit: 'm3', quantity: 250, rateUSD: 123.01, totalUSD: 30752.5, revision: 1 }
      );
    }
    
    saveDatabase();
    addAuditLog(userId, 'CREATE_PROJECT', `Created new construction project model: ${newProj.name} (${newProj.code})`, newProj.id);
    res.json(newProj);
  });

  // 4. PRICING LIBRARIES (CRUD with real-time dependency updates)
  app.get('/api/libraries/materials', (req, res) => {
    res.json(db.materials);
  });

  app.put('/api/libraries/materials/:id', (req, res) => {
    const { id } = req.params;
    const { basePriceUSD, supplierId, validUntil, userId } = req.body;
    
    const matIndex = db.materials.findIndex(m => m.id === id);
    if (matIndex !== -1) {
      const oldVal = db.materials[matIndex].basePriceUSD;
      db.materials[matIndex] = {
        ...db.materials[matIndex],
        basePriceUSD: Number(basePriceUSD),
        supplierId: supplierId || db.materials[matIndex].supplierId,
        validUntil: validUntil || db.materials[matIndex].validUntil,
        quotationDate: new Date().toISOString().split('T')[0],
      };
      
      const matName = db.materials[matIndex].name;
      addAuditLog(userId, 'UPDATE_MATERIAL_PRICE', `Updated price of ${matName} from $${oldVal} to $${basePriceUSD} per ${db.materials[matIndex].unit}`);
      
      // Real-time: Recalculate any rate build-ups that reference this material
      recalculateAllRateBuildUps();
      
      res.json(db.materials[matIndex]);
    } else {
      res.status(404).json({ error: 'Material item not found' });
    }
  });

  app.get('/api/libraries/labor', (req, res) => {
    res.json(db.laborRates);
  });

  app.put('/api/libraries/labor/:id', (req, res) => {
    const { id } = req.params;
    const { dayRateUSD, userId } = req.body;
    
    const idx = db.laborRates.findIndex(l => l.id === id);
    if (idx !== -1) {
      const oldVal = db.laborRates[idx].dayRateUSD;
      db.laborRates[idx] = {
        ...db.laborRates[idx],
        dayRateUSD: Number(dayRateUSD),
        hourlyRateUSD: Number((dayRateUSD / 8).toFixed(2)),
      };
      
      addAuditLog(userId, 'UPDATE_LABOR_RATE', `Updated trade labor rate of ${db.laborRates[idx].trade} from $${oldVal}/day to $${dayRateUSD}/day`);
      recalculateAllRateBuildUps();
      res.json(db.laborRates[idx]);
    } else {
      res.status(404).json({ error: 'Labor record not found' });
    }
  });

  app.get('/api/libraries/equipment', (req, res) => {
    res.json(db.equipmentRates);
  });

  app.get('/api/libraries/suppliers', (req, res) => {
    res.json(db.suppliers);
  });

  app.post('/api/libraries/suppliers', (req, res) => {
    const { supplier, userId } = req.body;
    const newSup: Supplier = {
      ...supplier,
      id: `sup-${Date.now()}`,
      rating: supplier.rating || 5.0,
      isPreferred: supplier.isPreferred || false,
      status: supplier.status || 'ACTIVE',
    };
    db.suppliers.push(newSup);
    saveDatabase();
    addAuditLog(userId, 'CREATE_SUPPLIER', `Registered new material/subcontractor supplier: ${newSup.name}`);
    res.json(newSup);
  });

  // 5. UNIT RATE BUILD-UPS
  app.get('/api/rate-buildups', (req, res) => {
    res.json(db.rateBuildUps);
  });

  app.post('/api/rate-buildups', (req, res) => {
    const { rateBuildUp, userId } = req.body;
    const newRb: RateBuildUp = {
      ...rateBuildUp,
      id: `rate-${Date.now()}`,
    };
    db.rateBuildUps.push(newRb);
    saveDatabase();
    recalculateAllRateBuildUps();
    addAuditLog(userId, 'CREATE_RATE_BUILDUP', `Created custom unit rate analysis: ${newRb.itemName} ($${newRb.finalRateUSD}/${newRb.outputUnit})`);
    res.json(newRb);
  });

  // 6. QUANTITY TAKEOFF (Section 4A - Module 3)
  app.get('/api/projects/:projectId/takeoff', (req, res) => {
    const { projectId } = req.params;
    res.json(db.takeoffs.filter(t => t.projectId === projectId));
  });

  app.post('/api/projects/:projectId/takeoff', (req, res) => {
    const { projectId } = req.params;
    const { takeoff, userId } = req.body;
    
    // Evaluate formula safely to compute final quantity
    const quantity = evaluateMathExpression(takeoff.formula);
    
    const newTakeoff: TakeoffLine = {
      id: `tk-${Date.now()}`,
      projectId,
      drawingRef: takeoff.drawingRef,
      location: takeoff.location,
      costCode: takeoff.costCode,
      description: takeoff.description,
      formula: takeoff.formula,
      dimensions: takeoff.dimensions || {},
      quantity: quantity,
      unit: takeoff.unit,
      remarks: takeoff.remarks,
      createdBy: db.users.find(u => u.id === userId)?.name || 'Surveyor',
      createdAt: new Date().toISOString(),
    };
    
    db.takeoffs.push(newTakeoff);
    saveDatabase();
    
    // Real-time recalculation: sync newly accumulated takeoff quantites to live BOQ sums!
    syncTakeoffsToBOQ(projectId);
    
    addAuditLog(userId, 'ADD_TAKEOFF_RECORD', `Entered quantity takeoff measurement at ${newTakeoff.location}: ${quantity} ${newTakeoff.unit}`, projectId);
    res.json(newTakeoff);
  });

  app.delete('/api/projects/:projectId/takeoff/:id', (req, res) => {
    const { projectId, id } = req.params;
    const { userId } = req.query;
    
    const originalLength = db.takeoffs.length;
    db.takeoffs = db.takeoffs.filter(t => t.id !== id);
    
    if (db.takeoffs.length < originalLength) {
      saveDatabase();
      syncTakeoffsToBOQ(projectId);
      addAuditLog(String(userId), 'DELETE_TAKEOFF_RECORD', `Removed takeoff measurement entry #${id}`, projectId);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Takeoff entry not found' });
    }
  });

  // 7. BILL OF QUANTITIES (BOQ)
  app.get('/api/projects/:projectId/boq', (req, res) => {
    const { projectId } = req.params;
    res.json(db.boqLines.filter(l => l.projectId === projectId));
  });

  app.put('/api/projects/:projectId/boq/:lineId', (req, res) => {
    const { projectId, lineId } = req.params;
    const { rateUSD, quantity, userId } = req.body;
    
    const idx = db.boqLines.findIndex(l => l.id === lineId && l.projectId === projectId);
    if (idx !== -1) {
      const oldRate = db.boqLines[idx].rateUSD;
      db.boqLines[idx] = {
        ...db.boqLines[idx],
        rateUSD: Number(rateUSD),
        quantity: quantity !== undefined ? Number(quantity) : db.boqLines[idx].quantity,
        totalUSD: Number(((quantity !== undefined ? Number(quantity) : db.boqLines[idx].quantity) * Number(rateUSD)).toFixed(2)),
        revision: db.boqLines[idx].revision + 1,
      };
      
      saveDatabase();
      recalculateBudgets(projectId);
      addAuditLog(userId, 'UPDATE_BOQ_RATE', `Adjusted BOQ item ${db.boqLines[idx].itemNumber} rate from $${oldRate} to $${rateUSD}`, projectId);
      res.json(db.boqLines[idx]);
    } else {
      res.status(404).json({ error: 'BOQ line item not found' });
    }
  });

  // 8. INTERIM PAYMENT CLAIMS (Section 4B - Module 13)
  app.get('/api/projects/:projectId/claims', (req, res) => {
    const { projectId } = req.params;
    res.json(db.claims.filter(c => c.projectId === projectId));
  });

  app.post('/api/projects/:projectId/claims', (req, res) => {
    const { projectId } = req.params;
    const { claim, userId } = req.body;
    
    const projectClaims = db.claims.filter(c => c.projectId === projectId);
    const nextClaimNum = projectClaims.length + 1;
    
    // Auto calculate cumulative values from lines or request payload
    const totalValue = Number(claim.totalValueUSD || 0);
    const previousClaim = projectClaims.find(c => c.claimNumber === nextClaimNum - 1);
    const previousValue = previousClaim ? previousClaim.totalValueUSD : 0;
    const thisPeriodValue = Number((totalValue - previousValue).toFixed(2));
    
    // Retention calculations: 10% on work done, capped at 5% of Contract Sum
    const project = db.projects.find(p => p.id === projectId);
    const contractSum = project?.contractSum || 1000000;
    const maxRetention = contractSum * 0.05;
    
    // Work done retention
    const rawRetention = thisPeriodValue * 0.10;
    const existingRetention = projectClaims.reduce((sum, c) => sum + c.retentionUSD, 0);
    const retention = Number(Math.min(rawRetention, Math.max(0, maxRetention - existingRetention)).toFixed(2));
    
    const materialsOnSite = Number(claim.materialsOnSiteUSD || 0);
    const variationValue = Number(claim.variationValueUSD || 0);
    
    const vat = Number(((thisPeriodValue + materialsOnSite + variationValue - retention) * (db.company.vatRate / 100)).toFixed(2));
    const netClaim = Number((thisPeriodValue + materialsOnSite + variationValue - retention + vat).toFixed(2));
    
    // Build claim lines from BOQ if not provided
    const boq = db.boqLines.filter(l => l.projectId === projectId);
    const lines = claim.lines || boq.map((item, index) => {
      // Fetch matching line from previous claim to establish past quantities
      let prevQty = 0;
      if (previousClaim) {
        const prevLine = previousClaim.lines?.find(l => l.boqLineId === item.id);
        if (prevLine) prevQty = prevLine.cumulativeQty;
      }
      
      const thisPeriodPercent = index < 4 ? 15 : 0; // Simulate some progress on initial items
      const thisPeriodQty = Number((item.quantity * thisPeriodPercent / 100).toFixed(2));
      const cumulativeQty = Number((prevQty + thisPeriodQty).toFixed(2));
      const cumulativePercent = Number((cumulativeQty / item.quantity * 100).toFixed(1));
      
      return {
        id: `clml-${Date.now()}-${index}`,
        claimId: `clm-${Date.now()}`,
        boqLineId: item.id,
        itemNumber: item.itemNumber,
        description: item.description,
        unit: item.unit,
        boqQty: item.quantity,
        rateUSD: item.rateUSD,
        boqTotalUSD: item.totalUSD,
        prevQty,
        prevPercent: Number((prevQty / item.quantity * 100).toFixed(1)),
        thisPeriodQty,
        thisPeriodPercent,
        cumulativeQty,
        cumulativePercent,
        cumulativeValueUSD: Number((cumulativeQty * item.rateUSD).toFixed(2)),
      };
    });
    
    // Total value based on generated lines if zero
    const finalTotalValue = totalValue || lines.reduce((sum: number, l: any) => sum + l.cumulativeValueUSD, 0);
    const finalThisPeriodVal = totalValue ? thisPeriodValue : Number((finalTotalValue - previousValue).toFixed(2));
    const finalRetention = totalValue ? retention : Number((finalThisPeriodVal * 0.10).toFixed(2));
    const finalVat = Number(((finalThisPeriodVal + materialsOnSite + variationValue - finalRetention) * (db.company.vatRate / 100)).toFixed(2));
    const finalNetClaim = Number((finalThisPeriodVal + materialsOnSite + variationValue - finalRetention + finalVat).toFixed(2));

    const newClaim: InterimClaim = {
      id: `clm-${Date.now()}`,
      projectId,
      claimNumber: nextClaimNum,
      periodEnding: claim.periodEnding || new Date().toISOString().split('T')[0],
      status: 'DRAFT',
      totalValueUSD: Number(finalTotalValue.toFixed(2)),
      previousValueUSD: Number(previousValue.toFixed(2)),
      thisPeriodValueUSD: Number(finalThisPeriodVal.toFixed(2)),
      retentionUSD: Number(finalRetention.toFixed(2)),
      materialsOnSiteUSD: Number(materialsOnSite.toFixed(2)),
      variationValueUSD: Number(variationValue.toFixed(2)),
      vatUSD: Number(finalVat.toFixed(2)),
      netClaimUSD: Number(finalNetClaim.toFixed(2)),
      lines,
    };
    
    db.claims.push(newClaim);
    saveDatabase();
    addAuditLog(userId, 'SUBMIT_CLAIM_DRAFT', `Drafted Interim Payment Claim #${nextClaimNum} for period ending ${newClaim.periodEnding}`, projectId);
    res.json(newClaim);
  });

  // 9. VARIATION ORDERS (Section 4B - Module 15)
  app.get('/api/projects/:projectId/variations', (req, res) => {
    const { projectId } = req.params;
    res.json(db.variations.filter(v => v.projectId === projectId));
  });

  app.post('/api/projects/:projectId/variations', (req, res) => {
    const { projectId } = req.params;
    const { variation, userId } = req.body;
    
    const nextVoNum = `VO-${String(db.variations.filter(v => v.projectId === projectId).length + 1).padStart(3, '0')}`;
    
    const newVo: VariationOrder = {
      id: `vo-${Date.now()}`,
      projectId,
      voNumber: nextVoNum,
      title: variation.title,
      description: variation.description,
      status: variation.status || 'IDENTIFIED',
      costImpactUSD: Number(variation.costImpactUSD || 0),
      timeImpactDays: Number(variation.timeImpactDays || 0),
      drawingRef: variation.drawingRef,
      instructionRef: variation.instructionRef,
      submittedBy: db.users.find(u => u.id === userId)?.name || 'Surveyor',
      submittedAt: new Date().toISOString().split('T')[0],
    };
    
    db.variations.push(newVo);
    saveDatabase();
    addAuditLog(userId, 'CREATE_VARIATION_RECORD', `Registered Variation Order request: ${newVo.voNumber} - ${newVo.title} ($${newVo.costImpactUSD})`, projectId);
    res.json(newVo);
  });

  // 10. DRAWINGS, RFIS, BUDGETS
  app.get('/api/projects/:projectId/drawings', (req, res) => {
    const { projectId } = req.params;
    res.json(db.drawings.filter(d => d.projectId === projectId));
  });

  app.get('/api/projects/:projectId/rfis', (req, res) => {
    const { projectId } = req.params;
    res.json(db.rfis.filter(r => r.projectId === projectId));
  });

  app.post('/api/projects/:projectId/rfis', (req, res) => {
    const { projectId } = req.params;
    const { rfi, userId } = req.body;
    
    const projectRfis = db.rfis.filter(r => r.projectId === projectId);
    const nextRfiNum = `RFI-${String(projectRfis.length + 1).padStart(3, '0')}`;
    
    const newRfi = {
      id: `rfi-${Date.now()}`,
      projectId,
      rfiNumber: nextRfiNum,
      subject: rfi.subject,
      question: rfi.question,
      drawingRef: rfi.drawingRef || '',
      status: rfi.status || 'OPEN',
      assignedTo: rfi.assignedTo || 'Architect',
    };
    
    db.rfis.push(newRfi);
    saveDatabase();
    addAuditLog(userId, 'CREATE_RFI_RECORD', `Submitted clarification request: ${newRfi.rfiNumber} - ${newRfi.subject}`, projectId);
    res.json(newRfi);
  });

  app.get('/api/projects/:projectId/budgets', (req, res) => {
    const { projectId } = req.params;
    res.json(db.budgetLines.filter(b => b.projectId === projectId));
  });

  // 11. APPROVALS WORKFLOW ACTIONS (Section 8)
  app.post('/api/approvals', (req, res) => {
    const { targetId, targetType, comments, isApprove, userId } = req.body;
    const user = db.users.find(u => u.id === userId);
    
    if (!user) {
      return res.status(403).json({ error: 'Unauthorized role check failed.' });
    }
    
    // Find target and update status
    let targetName = '';
    let projectId = '';
    
    if (targetType === 'VARIATION_ORDER') {
      const voIdx = db.variations.findIndex(v => v.id === targetId);
      if (voIdx !== -1) {
        projectId = db.variations[voIdx].projectId;
        targetName = db.variations[voIdx].voNumber;
        db.variations[voIdx].status = isApprove ? 'APPROVED' : 'REJECTED';
        db.variations[voIdx].approvedBy = user.name;
        db.variations[voIdx].approvedAt = new Date().toISOString().split('T')[0];
        
        // If approved, trigger budget recalculations because variation changes forecast!
        recalculateBudgets(projectId);
      }
    } else if (targetType === 'PAYMENT_CLAIM') {
      const clIdx = db.claims.findIndex(c => c.id === targetId);
      if (clIdx !== -1) {
        projectId = db.claims[clIdx].projectId;
        targetName = `Claim #${db.claims[clIdx].claimNumber}`;
        db.claims[clIdx].status = isApprove ? 'CERTIFIED' : 'DRAFT';
        db.claims[clIdx].certifiedValueUSD = isApprove ? db.claims[clIdx].netClaimUSD : undefined;
        db.claims[clIdx].certifiedDate = isApprove ? new Date().toISOString().split('T')[0] : undefined;
        db.claims[clIdx].paymentCertificateRef = isApprove ? `CB-PC-REC-${Date.now().toString().slice(-4)}` : undefined;
        
        // If certified, increase actual paid cost on matching budget lines
        if (isApprove) {
          db.claims[clIdx].lines?.forEach(line => {
            const budIdx = db.budgetLines.findIndex(b => b.projectId === projectId && b.costCode === line.itemNumber);
            if (budIdx !== -1) {
              db.budgetLines[budIdx].actualCostUSD = Number((db.budgetLines[budIdx].actualCostUSD + line.cumulativeValueUSD).toFixed(2));
            }
          });
          recalculateBudgets(projectId);
        }
      }
    } else if (targetType === 'BOQ_RELEASE') {
      const projIdx = db.projects.findIndex(p => p.id === targetId);
      if (projIdx !== -1) {
        projectId = targetId;
        targetName = db.projects[projIdx].name;
        db.projects[projIdx].status = 'LIVE'; // Released to live
        addAuditLog(userId, 'APPROVE_BOQ_RELEASE', `Released and locked primary BOQ baseline for project ${db.projects[projIdx].name}`, projectId);
      }
    }
    
    const actionStr = isApprove ? 'APPROVED' : 'REJECTED';
    addAuditLog(userId, `${actionStr}_WORKFLOW`, `Sign-off workflow executed on ${targetType} (${targetName}): Result ${actionStr}. Comment: "${comments || 'No comment'}"`, projectId);
    
    saveDatabase();
    res.json({ success: true, newStatus: isApprove ? 'APPROVED' : 'REJECTED' });
  });

  // 12. EXCEL TEMPLATE STAGING-VALIDATION WRITER (Section 12 - Write Path)
  app.post('/api/excel/validate', (req, res) => {
    const { projectId, templateVersion, rows, userId } = req.body;
    
    // Check template version rules
    const REQUIRED_VERSION = 'QS-V1.4';
    if (templateVersion !== REQUIRED_VERSION) {
      return res.json({
        success: false,
        templateError: true,
        message: `Import Rejected: Template version mismatch. System requires standard template version [${REQUIRED_VERSION}]. Your file has version [${templateVersion || 'unknown'}]. Please download the updated spreadsheet template from the Excel workspace.`,
        acceptedRowsCount: 0,
        rejectedRowsCount: rows.length,
        report: rows.map((r: any) => ({ ...r, status: 'REJECTED', error: 'Outdated template layout' })),
      });
    }
    
    const accepted: any[] = [];
    const rejected: any[] = [];
    const report: any[] = [];
    
    rows.forEach((row: any, index: number) => {
      const errors: string[] = [];
      const lineNum = index + 1;
      
      // Validation 1: Check required fields
      if (!row.costCode) errors.push('Missing Cost Code');
      if (!row.formula) errors.push('Missing Measurement Formula');
      if (!row.drawingRef) errors.push('Missing Drawing Reference');
      
      // Validation 2: Check cost code existence in Master Library
      if (row.costCode) {
        const codeExists = db.costCodes.some(cc => cc.code === row.costCode);
        if (!codeExists) {
          errors.push(`Invalid Cost Code: "${row.costCode}" is not registered in the shared WBS dictionary.`);
        }
      }
      
      // Validation 3: Try to parse formula
      let parsedQty = 0;
      if (row.formula) {
        parsedQty = evaluateMathExpression(row.formula);
        if (parsedQty <= 0) {
          errors.push(`Math Parse Error: Formula "${row.formula}" could not be parsed to a positive quantity.`);
        }
      }
      
      if (errors.length > 0) {
        rejected.push(row);
        report.push({
          row: lineNum,
          drawingRef: row.drawingRef || '',
          location: row.location || '',
          costCode: row.costCode || '',
          description: row.description || '',
          formula: row.formula || '',
          quantity: parsedQty,
          status: 'REJECTED',
          reason: errors.join('; '),
        });
      } else {
        accepted.push({
          ...row,
          quantity: parsedQty,
        });
        report.push({
          row: lineNum,
          drawingRef: row.drawingRef,
          location: row.location || 'Site',
          costCode: row.costCode,
          description: row.description || 'Takeoff Measurement',
          formula: row.formula,
          quantity: parsedQty,
          status: 'ACCEPTED',
          reason: 'Valid takeoff, passed strict WBS alignment tests',
        });
      }
    });
    
    // Write Path logic: Only apply if ALL rows are valid OR support partial import if user commits
    const canImport = accepted.length > 0;
    if (canImport) {
      const surveyorName = db.users.find(u => u.id === userId)?.name || 'Excel Add-In';
      accepted.forEach(acc => {
        db.takeoffs.push({
          id: `tk-xl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          projectId,
          drawingRef: acc.drawingRef,
          location: acc.location || 'Excel Import',
          costCode: acc.costCode,
          description: acc.description || 'Excel takeoff measurement',
          formula: acc.formula,
          dimensions: {},
          quantity: acc.quantity,
          unit: acc.unit || 'm3',
          remarks: `Imported via Excel standard template ${templateVersion}`,
          createdBy: surveyorName,
          createdAt: new Date().toISOString(),
        });
      });
      saveDatabase();
      
      // Synchronize to live BOQ sums!
      syncTakeoffsToBOQ(projectId);
      
      addAuditLog(userId, 'EXCEL_IMPORT', `Uploaded and parsed Excel Takeoff spreadsheet. Imported ${accepted.length} valid rows. Rejected ${rejected.length} invalid rows.`, projectId);
    }
    
    res.json({
      success: true,
      message: canImport 
        ? `Sync Successful: Imported ${accepted.length} takeoff lines. Staging validation resolved. Live quantities recalculating.`
        : 'Sync Failed: Staging validations failed. No lines were imported.',
      acceptedRowsCount: accepted.length,
      rejectedRowsCount: rejected.length,
      report,
    });
  });

  // --- GOOGLE SHEETS REST API ENDPOINTS ---
  app.get('/api/google-sheets/config', (req, res) => {
    res.json(sheetsConfig);
  });

  app.post('/api/google-sheets/disconnect', (req, res) => {
    sheetsConfig = {
      spreadsheetId: null,
      spreadsheetName: null,
      spreadsheetUrl: null,
      linkedEmail: null,
      lastSyncedAt: null,
    };
    activeAccessToken = null;
    saveSheetsConfig();
    res.json({ success: true, message: 'Google Sheets connection severed.' });
  });

  app.post('/api/google-sheets/link', async (req, res) => {
    const { accessToken, email } = req.body;
    if (!accessToken) {
      return res.status(400).json({ error: 'Missing active access token.' });
    }
    activeAccessToken = accessToken;

    try {
      console.log('Linking Google Sheets database...');
      // 1. Search Google Drive for a sheet named QS_Estimate_Database
      const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='QS_Estimate_Database' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false&fields=files(id,name,webViewLink)`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!searchRes.ok) {
        throw new Error(`Failed to query Google Drive: ${searchRes.statusText}`);
      }

      const searchData = await searchRes.json() as { files: { id: string; name: string; webViewLink: string }[] };
      const files = searchData.files || [];

      let spreadsheetId = '';
      let spreadsheetUrl = '';
      let isNew = false;

      if (files.length > 0) {
        spreadsheetId = files[0].id;
        spreadsheetUrl = files[0].webViewLink;
        console.log(`Found existing Google Sheet: ${files[0].name} (${spreadsheetId})`);
      } else {
        console.log('Creating a brand new Google Sheet in user Drive...');
        const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            properties: {
              title: 'QS_Estimate_Database'
            },
            sheets: SHEET_TABS.map(tab => ({ properties: { title: tab } }))
          })
        });

        if (!createRes.ok) {
          throw new Error(`Failed to create spreadsheet: ${createRes.statusText}`);
        }

        const createData = await createRes.json() as { spreadsheetId: string; spreadsheetUrl?: string };
        spreadsheetId = createData.spreadsheetId;
        spreadsheetUrl = createData.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
        isNew = true;
      }

      // 2. Double-check sheet metadata to ensure all required tabs exist
      const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (!metaRes.ok) {
        throw new Error(`Failed to read spreadsheet metadata: ${metaRes.statusText}`);
      }
      const metaData = await metaRes.json() as { sheets?: { properties: { title: string } }[] };
      const existingTabs = (metaData.sheets || []).map((s: any) => s.properties.title);
      const missingTabs = SHEET_TABS.filter(tab => !existingTabs.includes(tab));

      if (missingTabs.length > 0) {
        console.log(`Creating ${missingTabs.length} missing sheet tabs...`);
        const addSheetsRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            requests: missingTabs.map(tab => ({
              addSheet: {
                properties: {
                  title: tab
                }
              }
            }))
          })
        });
        if (!addSheetsRes.ok) {
          throw new Error(`Failed to add missing sheets: ${addSheetsRes.statusText}`);
        }
      }

      // 3. Persist the connected configuration
      sheetsConfig = {
        spreadsheetId,
        spreadsheetName: 'QS_Estimate_Database',
        spreadsheetUrl,
        linkedEmail: email || 'Connected Google User',
        lastSyncedAt: new Date().toISOString()
      };
      saveSheetsConfig();

      // 4. Run the first-time synchronization
      if (isNew) {
        console.log('Uploading local database state to Google Sheets...');
        await pushToGoogleSheets(accessToken, spreadsheetId);
        addAuditLog('user-01', 'GS_PUSH_INIT', `Provisioned new Google Sheet and uploaded local QS database`);
      } else {
        console.log('Synchronizing local database state from remote Google Sheet...');
        await pullFromGoogleSheets(accessToken, spreadsheetId);
        addAuditLog('user-01', 'GS_PULL_INIT', `Connected existing Google Sheet and pulled database data`);
      }

      res.json({
        success: true,
        config: sheetsConfig,
        isNew,
        message: isNew 
          ? 'Successfully created and populated a new Google Sheet!' 
          : 'Successfully connected and synced with your existing Google Sheet!'
      });
    } catch (err: any) {
      console.error('Error in Google Sheets linking:', err);
      res.status(500).json({ error: err.message || 'Failed to complete Google Sheets linking.' });
    }
  });

  app.post('/api/google-sheets/sync', async (req, res) => {
    const { accessToken, direction } = req.body;
    if (!accessToken) {
      return res.status(400).json({ error: 'Missing active access token.' });
    }
    if (!sheetsConfig.spreadsheetId) {
      return res.status(400).json({ error: 'No Google Sheet is currently linked.' });
    }

    activeAccessToken = accessToken;

    try {
      if (direction === 'push') {
        console.log('Manual/background push to Google Sheets started...');
        await pushToGoogleSheets(accessToken, sheetsConfig.spreadsheetId);
        sheetsConfig.lastSyncedAt = new Date().toISOString();
        sheetsConfig.lastSyncError = null;
        saveSheetsConfig();
        addAuditLog('user-01', 'GS_PUSH_MANUAL', 'Manually pushed local budget database to Google Sheet');
        res.json({ success: true, message: 'Successfully uploaded database to Google Sheets!', lastSyncedAt: sheetsConfig.lastSyncedAt });
      } else if (direction === 'pull') {
        console.log('Manual pull from Google Sheets started...');
        await pullFromGoogleSheets(accessToken, sheetsConfig.spreadsheetId);
        sheetsConfig.lastSyncedAt = new Date().toISOString();
        sheetsConfig.lastSyncError = null;
        saveSheetsConfig();
        addAuditLog('user-01', 'GS_PULL_MANUAL', 'Manually pulled and synchronized database from Google Sheet');
        res.json({ success: true, message: 'Successfully synchronized database from Google Sheets!', lastSyncedAt: sheetsConfig.lastSyncedAt });
      } else {
        res.status(400).json({ error: 'Invalid sync direction. Use "push" or "pull".' });
      }
    } catch (err: any) {
      console.error('Error during manual/background sync:', err);
      sheetsConfig.lastSyncError = err.message || String(err);
      saveSheetsConfig();
      res.status(500).json({ error: err.message || 'Failed to sync with Google Sheets.' });
    }
  });

  // 13. VITE ASSET / MIDDLEWARE HANDLER
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Enterprise QS Server running on http://localhost:${PORT}`);
  });
}

startServer();
