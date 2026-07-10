import React, { useState, useEffect } from 'react';
import { 
  Building2, Sliders, Ruler, Landmark, FileSpreadsheet, 
  FolderOpen, CheckSquare, Terminal, RefreshCw, Languages, 
  Bell, ChevronDown, UserCheck, Plus, X, HelpCircle, 
  Calculator, TrendingUp, AlertCircle, Check, Cloud 
} from 'lucide-react';

import { 
  Company, User, Project, CostCode, Supplier, MaterialRate, 
  LaborRate, ProductivityNorm, EquipmentRate, RateBuildUp, 
  Drawing, RFI, TakeoffLine, BOQLine, QuotationComparison, 
  BudgetLine, InterimClaim, VariationOrder, AuditLogEntry, 
  Notification 
} from './types';

// Import subcomponents
import DashboardView from './components/DashboardView';
import LibraryView from './components/LibraryView';
import TenderView from './components/TenderView';
import ConstructionView from './components/ConstructionView';
import ExcelView from './components/ExcelView';
import DocumentView from './components/DocumentView';
import ApprovalsView from './components/ApprovalsView';
import AuditView from './components/AuditView';
import GoogleSheetsView from './components/GoogleSheetsView';

// Globally shadow window.fetch to capture and inject authorization tokens and trigger auto-sync on mutations
const originalFetch = window.fetch;
window.fetch = async (url: string | URL, options: RequestInit = {}) => {
  const accessToken = localStorage.getItem('google_access_token');
  const headers = {
    ...options.headers,
    ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {})
  };
  const response = await originalFetch(url, { ...options, headers });

  // Handle mutation auto-sync background trigger
  const method = (options.method || 'GET').toUpperCase();
  if (response.ok && ['POST', 'PUT', 'DELETE'].includes(method)) {
    const urlStr = typeof url === 'string' ? url : url.toString();
    if (
      !urlStr.includes('/api/google-sheets/sync') &&
      !urlStr.includes('/api/google-sheets/link') &&
      !urlStr.includes('/api/google-sheets/disconnect')
    ) {
      if (accessToken) {
        console.log(`Global intercept: Mutation detected on ${urlStr} (${method}). Triggering background Google Sheets push...`);
        originalFetch('/api/google-sheets/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken, direction: 'push' })
        }).catch(err => {
          console.error('Background Google Sheets push failed:', err);
        });
      }
    }
  }

  return response;
};

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [activeView, setActiveView] = useState<
    'DASHBOARD' | 'LIBRARIES' | 'TENDER' | 'CONSTRUCTION' | 'EXCEL' | 'GOOGLE_SHEETS' | 'DOCUMENTS' | 'APPROVALS' | 'AUDIT'
  >('DASHBOARD');

  // Unified State fetched from Backend REST API
  const [company, setCompany] = useState<Company | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [costCodes, setCostCodes] = useState<CostCode[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [materials, setMaterials] = useState<MaterialRate[]>([]);
  const [laborRates, setLaborRates] = useState<LaborRate[]>([]);
  const [productivityNorms, setProductivityNorms] = useState<ProductivityNorm[]>([]);
  const [equipmentRates, setEquipmentRates] = useState<EquipmentRate[]>([]);
  const [rateBuildUps, setRateBuildUps] = useState<RateBuildUp[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [rfis, setRfis] = useState<RFI[]>([]);
  const [takeoffs, setTakeoffs] = useState<TakeoffLine[]>([]);
  const [boqLines, setBoqLines] = useState<BOQLine[]>([]);
  const [quotations, setQuotations] = useState<QuotationComparison[]>([]);
  const [budgetLines, setBudgetLines] = useState<BudgetLine[]>([]);
  const [claims, setClaims] = useState<InterimClaim[]>([]);
  const [variations, setVariations] = useState<VariationOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Selected state helpers
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string>('user-01'); // Sopheap Vong (QS Manager) default
  const [language, setLanguage] = useState<'en' | 'km'>('en');

  // Floating Quick Actions menu states
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState<'RFI' | 'TAKEOFF' | 'VARIATION' | null>(null);
  
  // Quick Action form feedback
  const [qaError, setQaError] = useState('');
  const [qaSuccess, setQaSuccess] = useState('');

  // RFI Form state
  const [rfiSubject, setRfiSubject] = useState('');
  const [rfiQuestion, setRfiQuestion] = useState('');
  const [rfiDrawingRef, setRfiDrawingRef] = useState('');
  const [rfiAssignedTo, setRfiAssignedTo] = useState('Architect');

  // Takeoff Form state
  const [tkDrawingRef, setTkDrawingRef] = useState('CB-SCH-STR-DWG-002');
  const [tkLocation, setTkLocation] = useState('');
  const [tkCostCode, setTkCostCode] = useState('03-CONC-COL');
  const [tkDescription, setTkDescription] = useState('');
  const [tkFormula, setTkFormula] = useState('');
  const [tkUnit, setTkUnit] = useState('m3');

  // Variation Form state
  const [voTitle, setVoTitle] = useState('');
  const [voDescription, setVoDescription] = useState('');
  const [voCostImpact, setVoCostImpact] = useState('');
  const [voTimeImpact, setVoTimeImpact] = useState('');
  const [voDrawingRef, setVoDrawingRef] = useState('');
  const [voInstructionRef, setVoInstructionRef] = useState('');

  const selectedProject = projects.find(p => p.id === selectedProjectId) || projects[0];
  const currentUser = users.find(u => u.id === currentUserId) || users[0];

  // Google Sheets database connection states
  const [accessToken, setAccessToken] = useState<string | null>(() => localStorage.getItem('google_access_token'));
  const [sheetsConfig, setSheetsConfig] = useState<{ spreadsheetId: string | null; spreadsheetName: string | null; spreadsheetUrl: string | null } | null>(null);

  useEffect(() => {
    if (accessToken) {
      localStorage.setItem('google_access_token', accessToken);
    } else {
      localStorage.removeItem('google_access_token');
    }
  }, [accessToken]);

  const fetchSheetsConfig = async () => {
    try {
      const res = await fetch('/api/google-sheets/config');
      if (res.ok) {
        const data = await res.json();
        setSheetsConfig(data);
      }
    } catch (e) {
      console.error('Failed to load sheets config in App:', e);
    }
  };

  // Fetch full state from server
  const fetchState = async () => {
    try {
      const response = await fetch('/api/state');
      const data = await response.json();
      setCompany(data.company);
      setUsers(data.users);
      setProjects(data.projects);
      setCostCodes(data.costCodes);
      setSuppliers(data.suppliers);
      setMaterials(data.materials);
      setLaborRates(data.laborRates);
      setProductivityNorms(data.productivityNorms);
      setEquipmentRates(data.equipmentRates);
      setRateBuildUps(data.rateBuildUps);
      setDrawings(data.drawings);
      setRfis(data.rfis);
      setTakeoffs(data.takeoffs);
      setBoqLines(data.boqLines);
      setQuotations(data.quotations);
      setBudgetLines(data.budgetLines);
      setClaims(data.claims);
      setVariations(data.variations);
      setAuditLogs(data.auditLogs);
      setNotifications(data.notifications);

      if (!selectedProjectId && data.projects.length > 0) {
        setSelectedProjectId(data.projects[0].id);
      }

      await fetchSheetsConfig();
    } catch (e) {
      console.error('Failed to connect to REST API.', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, [accessToken]);

  // Bilingual dictionary lookup translation (Section 13)
  const translations: Record<'en' | 'km', Record<string, string>> = {
    en: {
      portfolio_title: "Portfolio Master Analytics Dashboard",
      project_title: "Project Specific Cost Control Center",
      portfolio_dashboard: "Portfolio Dashboard",
      project_dashboard: "Project Cost Control",
      database_source: "Cloud Source Database Single Source of Truth",
      total_portfolio_sum: "Total Portfolio Sum",
      active_construction: "Active Construction",
      total_certified_paid: "Total Certified Paid",
      retention_held: "Retention Held",
      vo_exposure_sum: "VO Exposure Sum",
      active_tenders: "Active Tenders",
      all_certified: "100% Certified Log",
      projects: "Projects",
      portfolio_performance_table: "Portfolio Construction Performance Ledger",
      btn_view_details: "View Details",
      col_code: "Code",
      col_project_name: "Project Name",
      col_contract_sum: "Contract Sum",
      col_certified: "Certified Value",
      col_vo_total: "Approved VOs",
      col_status: "Status",
      col_action: "Action",
      val_tender_estimation: "Tender Estimation",
      gfa_label: "Gross Floor Area (GFA)",
      footprint_label: "Footprint Area",
      floors_label: "Structure Floors",
      contract_sum_label: "Contract Sum Value",
      floors_val: "Floors",
      forecast_at_completion: "Forecast at Completion",
      committed_cost: "Committed Cost (POs)",
      project_certified: "Certified Claims Sum",
      projected_profit_margin: "Projected Profit Margin",
      budget_baseline: "Budget baseline",
      actual_paid: "Actual paid",
      expected_margin: "Expected margin",
      cashflow_s_curve: "Project Cash Flow Cumulative S-Curve",
      planned_value: "Planned Value",
      actual_value: "Actual Value",
      actual_cost: "Actual Cost",
      wbs_budget_utilization: "WBS Budget Utilization Profile",
      no_locked_budget_yet: "No budget lines locked for this tender yet.",
      variation_registers: "Variation Claims (VO Register)",
      no_variations_logged: "No variation claims logged for this scope.",
      interim_payment_claims: "Interim Progress Claims",
      no_claims_filed: "No progress claims filed for this project.",
      unit_rates_dictionary: "Unit Rate Analysis Library",
      price_sensitivity_analysis: "Material Price Sensitivity Engine",
      sensitivity_explainer: "Adjust a central material base rate percentage to simulate real-time margin adjustments cascading through the complete tender price estimation.",
      select_key_material: "Select Key Material:",
      simulated_price_skew: "Simulated price skew:",
      impact_projection: "Propagated Unit Rate Impact:",
      material_price_adjusted: "Adjusted Base rate",
      rate_components_recipe: "Rate Build-Up parametric recipe components",
      col_component: "Component Description",
      col_component_type: "Type",
      col_quantity: "Quantity",
      col_unit_price: "Base Rate",
      col_wastage: "Wastage",
      col_total_cost: "Calculated Share",
      parametric_markup_tolerances: "Adjustable Parametric Markup Tolerances",
      hierarchical_wbs_dictionary: "Hierarchical WBS Cost Code Directory",
      hierarchical_wbs_explainer: "Every transaction, takeoff, budget forecast and invoice is bound strictly to a 3-level cost code category.",
      materials_rates_database: "Shared Central Material Rate Database",
      material_price_auditability_explainer: "Material prices retain a complete historic log of approved quotations and supplier details.",
      col_material_specification: "Material Specification",
      col_unit: "Unit",
      col_base_price: "Base Price",
      col_primary_supplier: "Primary Supplier",
      col_quotation_validity: "Quotation Validity",
      btn_edit_price: "Edit price",
      btn_edit_rate: "Edit rate",
      standard_crew_labor_rates: "Standard Crew Labor Rates Library",
      crew_rates_explainer: "Daily wage rates parsed by skilled craft classification.",
      col_trade_classification: "Trade Classification",
      col_day_rate: "Day Rate",
      col_hourly_rate: "Hourly Rate",
      labor_productivity_benchmarks: "Labor & Productivity Norms Dictionary",
      productivity_benchmarks_explainer: "Approved day output benchmarks used to parametric build labor cost equations.",
      col_activity_description: "Activity Description",
      col_trade: "Primary Trade",
      col_daily_output: "Daily Output Norm",
      takeoff_workspace: "Takeoff Workspace",
      boq_builder: "BOQ Builder Workspace",
      quotation_comparisons: "Procurement RFQs",
      rfis_clarifications: "RFI Registers",
      add_takeoff_measurement: "Add Takeoff Measurement Line",
      drawing_reference: "Drawing Schedule Ref:",
      location_description: "Location Description:",
      select_cost_code: "Select Cost Code:",
      output_unit: "Output Unit:",
      takeoff_formula_label: "Takeoff Formula:",
      add_takeoff_btn: "Append Takeoff Line",
      takeoff_records_sheet: "Quantity Takeoff Records Sheet",
      takeoff_summation_explainer: "Below are individual takeoff measurements. Quantities sum by cost code and propagate in real-time to the live BOQ.",
      takeoffs_logged: "Takeoffs logged",
      col_drawing_ref: "Drawing Ref",
      col_location: "Location",
      col_cost_code: "Cost Code",
      col_formula: "Formula",
      col_calculated_qty: "Calculated Qty",
      no_takeoff_entered_yet: "No structural takeoffs logged yet for this selected project stage.",
      boq_builder_revisions_manager: "Bill of Quantities Revision Manager",
      boq_builder_revisions_explainer: "Below is the live Contract BOQ. Quantities sync automatically from your takeoff sheets. Edit unit rates to alter pricing.",
      col_item_num: "Item #",
      col_description: "Item Description",
      col_rate_usd: "Unit Rate",
      col_total_usd: "Total Value",
      rfis_clarifications_explainer: "Track architectural clarifications and engineering design revisions to protect contract budgets.",
      progress_payment_claims_log: "Progress Payment Claims Log",
      progress_claims_explainer: "Draft and review progressive payment claims. Double-check retention limits before certifying.",
      gross_work_done: "Gross Work Done",
      retention_10: "Retention (10%)",
      net_due_claim: "Net Due Claim",
      draft_next_interim_claim: "Draft Next Progress Claim",
      submit_new_claim_btn: "Submit Claim for Review",
      col_item: "Item",
      col_previous_claim: "Previous Claim",
      col_this_period: "This Period",
      col_cumulative_val: "Cumulative Certified",
      col_boq_total: "BOQ Total",
      locked_contract_budget_ledger: "Locked Contract Budget & Forecast Ledger",
      contract_budget_explainer: "Baseline budgets are locked from tender. Committed costs trace from purchase orders. Forecast completion updates on variation approvals.",
      col_wbs_code: "WBS Code",
      col_package_desc: "Scope Package",
      col_contract_baseline_budget: "Baseline Budget",
      col_committed_po_cost: "Committed (PO)",
      col_actual_spent: "Paid To Date",
      col_forecast_completion: "Forecast Final Cost",
      col_margin_status: "Margin RAG",
      add_new_variation_claim: "Add New Variation Claim (VO)",
      drawing_register_revisions_control: "Drawing Register & Revision Control",
      drawings_register_explainer: "Every drawing issue and structural detail is tracked with a locked version stamp to prevent measurement errors.",
      btn_download: "Download PDF",
      approval_workflows_authority_matrix: "Configurable Sign-Off Authority Matrix",
      segregation_of_duties_explainer: "Ensures segregation of duties. Multi-step workflows route high-value transactions to executive managers.",
      claims_pending_certification: "Interim Claims Pending Certification",
      vos_pending_authorization: "Variation Orders Pending Authorization",
      simulated_role_switcher: "Simulated User Switcher",
      role_switcher_explainer: "Our Quantity Surveying platform enforces strict Row-Level Security. Swap profiles below to simulate different UI controls and auth capabilities.",
      select_active_profile: "Select Active Profile:",
      active_role: "Current Active Role",
      profile_email: "Authorized Email ID",
      localisation_settings: "Localisation & Bilingual Toggles",
      localisation_explainer: "Translate the complete system, field labels, and database headers from English to Khmer in one click.",
      workflow_notification_center: "System Alerts & Notification Center",
      system_audit_trail_console: "Cloud Database System Audit Logs Console",
      hybrid_excel_source_system: "Excel Worksheets + Cloud DB Hybrid System",
      hybrid_architecture_explainer: "Keep your familiar spreadsheet workflows. Live tables bind directly to a central Postgres cloud database to prevent duplicate typing.",
      simulated_excel_takeoff_interface: "Embedded MS Excel takeoff sheet simulator",
      edit_or_paste_rows_desc: "Type or copy-paste takeoff records below. Outdated layouts or unregistered WBS codes will trigger staging diagnostics errors.",
      transmitting_staging_validation: "Validating Staging Cells...",
      quick_actions: "Quick Actions",
      create_new_rfi: "New RFI Clarification",
      log_takeoff: "Log Takeoff Measurement",
      start_variation: "Start Variation Claim",
      qa_subject: "Subject",
      qa_question: "Question",
      qa_assigned_to: "Assigned To",
      qa_drawing_ref: "Drawing Reference",
      qa_location: "Location",
      qa_wbs_code: "WBS Cost Code",
      qa_formula: "Formula (e.g. 10 * 3.4 * 0.5)",
      qa_unit: "Unit",
      qa_title: "Title",
      qa_description: "Description",
      qa_cost_impact: "Cost Impact (USD)",
      qa_time_impact: "Time Impact (Days)",
      qa_instruction_ref: "Instruction Reference (Optional)",
      qa_submit: "Submit Action",
      qa_cancel: "Cancel",
      qa_success_logged: "Action submitted successfully!",
      btn_create_project: "Create New Project",
      project_name: "Project Name",
      project_code: "Project Code",
      project_location: "Project Location",
      project_status: "Status",
      project_gfa: "Gross Floor Area (GFA m²)",
      project_footprint: "Footprint Area (m²)",
      project_floors: "Floors",
      project_contract_sum: "Contract Sum (USD)",
      project_create_success: "Project created successfully! Seeding standard BOQ lines...",
      all_fields_required: "All fields are required.",
      lib_rate_analysis: "Rate Analysis Library",
      lib_cost_codes: "WBS Cost Code Directory",
      lib_materials_prices: "Material Price Database",
      lib_labor_productivity: "Labor & Productivity Norms"
    },
    km: {
      portfolio_title: "ផ្ទាំងវិភាគរួមនៃគម្រោងសាងសង់ទាំងអស់",
      project_title: "មជ្ឈមណ្ឌលគ្រប់គ្រងថ្លៃដើមគម្រោងជាក់លាក់",
      portfolio_dashboard: "ផ្ទាំងគ្រប់គ្រងគម្រោងទាំងអស់",
      project_dashboard: "ការគ្រប់គ្រងថ្លៃដើមគម្រោង",
      database_source: "ទិន្នន័យពិតប្រភព Postgres",
      total_portfolio_sum: "តម្លៃគម្រោងសរុប",
      active_construction: "គម្រោងកំពុងសាងសង់",
      total_certified_paid: "ទឹកប្រាក់បានបញ្ជាក់ទូទាត់",
      retention_held: "ប្រាក់កាត់ទុកធានាគុណភាព",
      vo_exposure_sum: "ការប៉ះពាល់ Variation សរុប",
      active_tenders: "ការដេញថ្លៃកំពុងដំណើរការ",
      all_certified: "កំណត់ត្រាបញ្ជាក់ ១០០%",
      projects: "គម្រោង",
      portfolio_performance_table: "តារាងវាយតម្លៃការងារសាងសង់តាមគម្រោងនីមួយៗ",
      btn_view_details: "មើលលម្អិត",
      col_code: "កូដគម្រោង",
      col_project_name: "ឈ្មោះគម្រោង",
      col_contract_sum: "តម្លៃកិច្ចសន្យា",
      col_certified: "តម្លៃការងារបញ្ជាក់ទូទាត់",
      col_vo_total: "ការងារបន្ថែម (Approved VOs)",
      col_status: "ស្ថានភាព",
      col_action: "សកម្មភាព",
      val_tender_estimation: "ការប៉ាន់ស្មានការដេញថ្លៃ",
      gfa_label: "ផ្ទៃក្រឡាសរុប (GFA)",
      footprint_label: "ផ្ទៃក្រឡាជាន់ផ្ទាល់ដី",
      floors_label: "ចំនួនជាន់",
      contract_sum_label: "តម្លៃទឹកប្រាក់កិច្ចសន្យា",
      floors_val: "ជាន់",
      forecast_at_completion: "ការព្យាករណ៍នៅពេលបញ្ចប់",
      committed_cost: "ថ្លៃដើមដែលបានប្តេជ្ញា (POs)",
      project_certified: "ផលបូកទូទាត់ការងារបញ្ជាក់",
      projected_profit_margin: "ភាគរយចំណេញព្យាករណ៍",
      budget_baseline: "ថវិកាគ្រោង",
      actual_paid: "ទឹកប្រាក់បានទូទាត់ពិត",
      expected_margin: "ប្រាក់ចំណេញរំពឹងទុក",
      cashflow_s_curve: "ខ្សែកោង S-Curve នៃលំហូរសាច់ប្រាក់គម្រោង",
      planned_value: "តម្លៃគ្រោងទុក",
      actual_value: "តម្លៃសម្រេចពិត",
      actual_cost: "ថ្លៃដើមចំណាយពិត",
      wbs_budget_utilization: "ការប្រើប្រាស់ថវិការតាមផ្នែក WBS",
      no_locked_budget_yet: "មិនទាន់មានថវិការដេញថ្លៃត្រូវបានចាក់សោរនៅឡើយទេ។",
      variation_registers: "ការងារបន្ថែមម៉ៅការ (VO Register)",
      no_variations_logged: "មិនទាន់មានការចុះបញ្ជី Variation នៅឡើយទេ។",
      interim_payment_claims: "ការស្នើសុំទូទាត់ការងារសម្រេច",
      no_claims_filed: "មិនទាន់មានការស្នើសុំទូទាត់នៅឡើយទេ។",
      unit_rates_dictionary: "បណ្ណាល័យវិភាគថ្លៃដើមឯកតា (Rate Build-Up)",
      price_sensitivity_analysis: "ម៉ាស៊ីនវិភាគការប្រែប្រួលតម្លៃសម្ភារៈ",
      sensitivity_explainer: "ផ្លាស់ប្តូរភាគរយតម្លៃសម្ភារៈបង្គោល ដើម្បីមើលការប្រែប្រួលថ្លៃដើមឯកតានិងតម្លៃដេញថ្លៃសរុបភ្លាមៗក្នុងពេលជាក់ស្តែង។",
      select_key_material: "ជ្រើសរើសសម្ភារៈបង្គោល:",
      simulated_price_skew: "ការប្រែប្រួលតម្លៃសន្មត់:",
      impact_projection: "ឥទ្ធិពលលើថ្លៃដើមឯកតា:",
      material_price_adjusted: "តម្លៃសម្ភារៈកែសម្រួលរួច",
      rate_components_recipe: "សមាសធាតុផ្សំនៃការវិភាគថ្លៃដើមឯកតា",
      col_component: "ការពិពណ៌នាសមាសធាតុ",
      col_component_type: "ប្រភេទ",
      col_quantity: "បរិមាណប្រើប្រាស់",
      col_unit_price: "តម្លៃឯកតាបង្គោល",
      col_wastage: "ការខាតបង់",
      col_total_cost: "តម្លៃចំណែកគណនា",
      parametric_markup_tolerances: "ភាគរយបន្ថែមសម្រាប់រដ្ឋបាល ចំណេញ និងហានិភ័យ",
      hierarchical_wbs_dictionary: "បញ្ជីកូដថវិការបែងចែក WBS",
      hierarchical_wbs_explainer: "គ្រប់ប្រតិបត្តិការ ការវាស់វែង កិច្ចសន្យា និងវិក្កយបត្រ ត្រូវភ្ជាប់ជាមួយកូដ WBS ៣កម្រិតជានិច្ច។",
      materials_rates_database: "មូលដ្ឋានទិន្នន័យតម្លៃសម្ភារៈរួម",
      material_price_auditability_explainer: "តម្លៃសម្ភារៈសាងសង់រក្សាទុកប្រវត្តិនៃការសម្រង់តម្លៃ និងព័ត៌មានអ្នកផ្គត់ផ្គង់យ៉ាងច្បាស់លាស់។",
      col_material_specification: "ព័ត៌មានលម្អិតសម្ភារៈ",
      col_unit: "ឯកតា",
      col_base_price: "តម្លៃបង្គោល",
      col_primary_supplier: "អ្នកផ្គត់ផ្គង់ចម្បង",
      col_quotation_validity: "សុពលភាពសម្រង់តម្លៃ",
      btn_edit_price: "កែសម្រួលតម្លៃ",
      btn_edit_rate: "កែសម្រួលថ្លៃឯកតា",
      standard_crew_labor_rates: "បណ្ណាល័យតម្លៃពលកម្មស្តង់ដារ",
      crew_rates_explainer: "ប្រាក់ឈ្នួលពលកម្មប្រចាំថ្ងៃបែងចែកតាមជំនាញជាង។",
      col_trade_classification: "ជំនាញវិជ្ជាជីវៈ",
      col_day_rate: "កម្រៃប្រចាំថ្ងៃ",
      col_hourly_rate: "កម្រៃប្រចាំម៉ោង",
      approval_workflows_authority_matrix: "ម៉ាទ្រីសសិទ្ធិអនុម័តការងារតាមលំដាប់លំដោយ",
      segregation_of_duties_explainer: "ធានាបាននូវការបែងចែកភារកិច្ចច្បាស់លាស់។ ការអនុម័តទឹកប្រាក់ធំត្រូវបានបញ្ជូនទៅនាយកគម្រោងឬនាយកក្រុមហ៊ុនដោយស្វ័យប្រវត្ត។",
      claims_pending_certification: "ការស្នើសុំទូទាត់កំពុងរង់ចាំការបញ្ជាក់អនុម័ត",
      vos_pending_authorization: "ការងារបន្ថែម VO កំពុងរង់ចាំការពិនិត្យអនុម័ត",
      simulated_role_switcher: "ការផ្លាស់ប្តូរតួនាទីសាកល្បង",
      role_switcher_explainer: "ប្រព័ន្ធកម្មវិធី Quantity Surveying របស់យើងអនុវត្តន៍សិទ្ធិសុវត្ថិភាពយ៉ាងតឹងរ៉ឹង។ ប្តូរតួនាទីខាងក្រោមដើម្បីសាកល្បងសិទ្ធិប្រើប្រាស់ និងមុខងារផ្សេងៗគ្នា។",
      select_active_profile: "ជ្រើសរើសគណនីប្រើប្រាស់សាកល្បង:",
      active_role: "តួនាទីបច្ចុប្បន្ន",
      profile_email: "អ៊ីមែលគណនីមានសិទ្ធិ",
      localisation_settings: "ការកំណត់ភាសា និងការផ្លាស់ប្តូរទ្វេភាសា",
      localisation_explainer: "បកប្រែប្រព័ន្ធទាំងមូល ស្លាកវាលទិន្នន័យ និងក្បាលតារាងទិន្នន័យពីភាសាអង់គ្លេសទៅភាសាខ្មែរដោយចុចតែម្តង។",
      workflow_notification_center: "មជ្ឈមណ្ឌលជូនដំណឹង និងការជូនដំណឹងប្រព័ន្ធ",
      system_audit_trail_console: "ផ្ទាំងគ្រប់គ្រងកំណត់ត្រាត្រួតពិនិត្យប្រព័ន្ធទិន្នន័យ Cloud",
      hybrid_excel_source_system: "ប្រព័ន្ធកូនកាត់សន្លឹកកិច្ចការ Excel + Cloud Database",
      hybrid_architecture_explainer: "រក្សារក្បួនការងារសន្លឹកកិច្ចការដែលអ្នកធ្លាប់ប្រើ។ តារាងផ្ទាល់ភ្ជាប់ជាមួយប្រព័ន្ធទិន្នន័យពពក Postgres កណ្តាលដើម្បីជៀសវាងការវាយបញ្ចូលស្ទួន។",
      simulated_excel_takeoff_interface: "ម៉ាស៊ីនសាកល្បងសន្លឹកកិច្ចការ MS Excel takeoff បង្កប់",
      edit_or_paste_rows_desc: "វាយបញ្ចូល ឬចម្លង-បិទភ្ជាប់កំណត់ត្រាវាស់វែងខាងក្រោម។ ប្លង់ចាស់ ឬកូដ WBS ដែលមិនទាន់ចុះបញ្ជីនឹងបង្កើតកំហុសវិនិច្ឆ័យដំណាក់កាល។",
      transmitting_staging_validation: "កំពុងផ្ទៀងផ្ទាត់កោសិកាដំណាក់កាល...",
      quick_actions: "សកម្មភាពរហ័ស",
      create_new_rfi: "បង្កើតសំណួរដោះស្រាយ RFI ថ្មី",
      log_takeoff: "វាស់វែងបរិមាណ (Takeoff) ថ្មី",
      start_variation: "ស្នើសុំការងារបន្ថែម (Variation) ថ្មី",
      qa_subject: "ប្រធានបទ RFI",
      qa_question: "សំណួរ/បញ្ហាស្វែងរកការបំភ្លឺ",
      qa_assigned_to: "អ្នកទទួលខុសត្រូវដោះស្រាយ (Assigned To)",
      qa_drawing_ref: "កូដប្លង់យោង",
      qa_location: "ទីតាំងវាស់វែង (Location)",
      qa_wbs_code: "កូដ WBS ថវិកា",
      qa_formula: "រូបមន្តវាស់វែង (Formula)",
      qa_unit: "ឯកតាវាស់ (Unit)",
      qa_title: "ចំណងជើងការងារបន្ថែម",
      qa_description: "សេចក្តីពិពណ៌នាការងារបន្ថែម",
      qa_cost_impact: "ឥទ្ធិពលលើតម្លៃ (USD)",
      qa_time_impact: "ឥទ្ធិពលលើពេលវេលា (ថ្ងៃ)",
      qa_instruction_ref: "កូដការណែនាំយោង (Optional)",
      qa_submit: "បញ្ជូនសកម្មភាព",
      qa_cancel: "បោះបង់",
      qa_success_logged: "សកម្មភាពត្រូវបានបញ្ជូនដោយជោគជ័យ!",
      btn_create_project: "បង្កើតគម្រោងថ្មី",
      project_name: "ឈ្មោះគម្រោង",
      project_code: "កូដគម្រោង",
      project_location: "ទីតាំងគម្រោង",
      project_status: "ស្ថានភាព",
      project_gfa: "ផ្ទៃក្រឡាសរុប (GFA m²)",
      project_footprint: "ផ្ទៃក្រឡាជាន់ផ្ទាល់ដី (m²)",
      project_floors: "ចំនួនជាន់",
      project_contract_sum: "តម្លៃកិច្ចសន្យា (USD)",
      project_create_success: "បានបង្កើតគម្រោងដោយជោគជ័យ! កំពុងបញ្ចូលទិន្នន័យ BOQ ស្តង់ដារ...",
      all_fields_required: "សូមបំពេញព័ត៌មានឱ្យបានគ្រប់គ្រាន់",
      lib_rate_analysis: "បណ្ណាល័យវិភាគថ្លៃដើម",
      lib_cost_codes: "បញ្ជីកូដថ្លៃដើម WBS",
      lib_materials_prices: "មូលដ្ឋានទិន្នន័យតម្លៃសម្ភារៈ",
      lib_labor_productivity: "ផលិតភាពការងារ និងបទដ្ឋានការងារ"
    }
  };

  const t = (key: string) => {
    return translations[language][key] || key;
  };

  // Real-time operations and persistence handlers
  const handleUpdateMaterialPrice = async (id: string, basePriceUSD: number) => {
    try {
      const response = await fetch(`/api/libraries/materials/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ basePriceUSD, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to update material price:', e);
    }
  };

  const handleUpdateLaborRate = async (id: string, dayRateUSD: number) => {
    try {
      const response = await fetch(`/api/libraries/labor/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dayRateUSD, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to update labor rate:', e);
    }
  };

  const handleUpdateBOQRate = async (lineId: string, rateUSD: number) => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/boq/${lineId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rateUSD, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to update BOQ rate:', e);
    }
  };

  const handleAddTakeoff = async (takeoff: any) => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/takeoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ takeoff, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to append takeoff measurement:', e);
    }
  };

  const handleDeleteTakeoff = async (id: string) => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/takeoff/${id}?userId=${currentUserId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to delete takeoff measurement:', e);
    }
  };

  const handleAddClaim = async (claim: any) => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/claims`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claim, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to draft progress claim:', e);
    }
  };

  const handleAddVariation = async (variation: any) => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/variations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variation, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to add variation claim:', e);
    }
  };

  const handleAddRfi = async (rfi: any) => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/rfis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rfi, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to add RFI clarification:', e);
    }
  };

  const handleAddProject = async (projectData: any) => {
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectData, userId: currentUserId })
      });
      if (response.ok) {
        const newProj = await response.json();
        await fetchState();
        setSelectedProjectId(newProj.id);
      }
    } catch (e) {
      console.error('Failed to create project:', e);
    }
  };

  const handleQuickRfiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQaError('');
    setQaSuccess('');

    if (!rfiSubject.trim() || !rfiQuestion.trim()) {
      setQaError(language === 'en' ? 'Subject and Question fields are required.' : 'សូមវាយបញ្ចូលប្រធានបទ និងសំណួររបស់អ្នក។');
      return;
    }

    try {
      await handleAddRfi({
        subject: rfiSubject,
        question: rfiQuestion,
        drawingRef: rfiDrawingRef,
        assignedTo: rfiAssignedTo,
        status: 'OPEN'
      });
      setQaSuccess(t('qa_success_logged'));
      setRfiSubject('');
      setRfiQuestion('');
      setRfiDrawingRef('');
      setRfiAssignedTo('Architect');
      setTimeout(() => {
        setActiveQuickAction(null);
        setQaSuccess('');
      }, 1500);
    } catch (err) {
      setQaError(language === 'en' ? 'Failed to submit RFI.' : 'ការបញ្ជូន RFI បានបរាជ័យ។');
    }
  };

  const handleQuickTakeoffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQaError('');
    setQaSuccess('');

    if (!tkLocation.trim()) {
      setQaError(language === 'en' ? 'Please enter a location.' : 'សូមវាយបញ្ចូលទីតាំងវាស់វែង។');
      return;
    }
    if (!tkFormula.trim()) {
      setQaError(language === 'en' ? 'Please enter a formula.' : 'សូមវាយបញ្ចូលរូបមន្តវាស់វែង។');
      return;
    }

    const sanitizedFormula = tkFormula.replace(/[^0-9+\-*/().\s]/g, '');
    if (sanitizedFormula !== tkFormula) {
      setQaError(language === 'en' 
        ? 'Security warning: Formula contains invalid non-mathematical characters. Only numbers and +, -, *, /, (, ) are allowed.' 
        : 'ព្រមាន៖ រូបមន្តមានតួអក្សរមិនត្រឹមត្រូវ។ អនុញ្ញាតតែលេខ និងសញ្ញា +, -, *, /, (, ) ប៉ុណ្ណោះ។'
      );
      return;
    }

    try {
      await handleAddTakeoff({
        drawingRef: tkDrawingRef,
        location: tkLocation,
        costCode: tkCostCode,
        description: tkDescription || `Takeoff measurement for ${tkCostCode}`,
        formula: tkFormula,
        unit: tkUnit,
      });
      setQaSuccess(t('qa_success_logged'));
      setTkLocation('');
      setTkFormula('');
      setTkDescription('');
      setTimeout(() => {
        setActiveQuickAction(null);
        setQaSuccess('');
      }, 1500);
    } catch (err) {
      setQaError(language === 'en' ? 'Failed to save takeoff measurement.' : 'ការរក្សាទុកការវាស់វែងបានបរាជ័យ។');
    }
  };

  const handleQuickVariationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQaError('');
    setQaSuccess('');

    if (!voTitle.trim() || !voDescription.trim()) {
      setQaError(language === 'en' ? 'Title and Description fields are required.' : 'សូមបំពេញប្រធានបទ និងសេចក្តីពិពណ៌នា។');
      return;
    }

    try {
      await handleAddVariation({
        title: voTitle,
        description: voDescription,
        costImpactUSD: Number(voCostImpact) || 0,
        timeImpactDays: Number(voTimeImpact) || 0,
        drawingRef: voDrawingRef,
        instructionRef: voInstructionRef,
        status: 'IDENTIFIED'
      });
      setQaSuccess(t('qa_success_logged'));
      setVoTitle('');
      setVoDescription('');
      setVoCostImpact('');
      setVoTimeImpact('');
      setVoDrawingRef('');
      setVoInstructionRef('');
      setTimeout(() => {
        setActiveQuickAction(null);
        setQaSuccess('');
      }, 1500);
    } catch (err) {
      setQaError(language === 'en' ? 'Failed to submit variation claim.' : 'ការបញ្ជូនការងារបន្ថែមបានបរាជ័យ។');
    }
  };

  const handleExecuteApproval = async (targetId: string, targetType: string, isApprove: boolean, comments: string) => {
    try {
      const response = await fetch(`/api/approvals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId, targetType, isApprove, comments, userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to execute sign-off workflow:', e);
    }
  };

  const handleUploadExcelTakeoff = async (templateVersion: string, rows: any[]) => {
    try {
      const response = await fetch(`/api/excel/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProjectId,
          templateVersion,
          rows,
          userId: currentUserId
        })
      });
      const data = await response.json();
      await fetchState();
      return data;
    } catch (e) {
      console.error('Failed to validate Excel takeoff staging:', e);
      return { success: false, message: 'Connection error during validation' };
    }
  };

  const handleResetDatabase = async () => {
    try {
      const response = await fetch(`/api/state/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId })
      });
      if (response.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error('Failed to reset system database:', e);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-800">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin text-[#C5A059]">
            <RefreshCw size={40} />
          </div>
          <span className="text-sm font-mono text-slate-500">Loading Enterprise Quantity Surveying System...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col antialiased">
      {/* Upper Navigation Header bar */}
      <header className="bg-white text-slate-800 h-16 shrink-0 flex items-center justify-between px-6 border-b border-slate-200 sticky top-0 z-45 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="bg-[#C5A059] text-white p-2 rounded-lg font-bold flex items-center justify-center shadow-xs">
            <Building2 size={20} />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight uppercase font-sans text-[#C5A059]">Enterprise Quantity Surveying System</h1>
            <span className="text-[10px] font-mono text-slate-400">QS Hybrid Suite • Active Node server binding</span>
          </div>
        </div>

        {/* Action Toggles (Bilingual & Active profile info) */}
        <div className="flex items-center gap-4 text-xs font-mono">
          {/* Active project selector dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
            <span className="text-[10px] text-slate-500">Project:</span>
            <select
              id="global-project-bind-select"
              value={selectedProjectId}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                fetchState();
              }}
              className="bg-transparent text-slate-800 font-bold font-sans border-none focus:outline-none focus:ring-0 max-w-[160px] truncate cursor-pointer text-xs"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id} className="text-slate-800 bg-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Bilingual Toggle button */}
          <button
            id="global-lang-toggle-btn"
            onClick={() => setLanguage(language === 'en' ? 'km' : 'en')}
            className="flex items-center gap-1 bg-white text-slate-600 hover:text-[#C5A059] px-2.5 py-1.5 rounded-lg border border-slate-200 transition-all font-semibold cursor-pointer"
          >
            <Languages size={14} />
            <span>{language === 'en' ? 'EN_US' : 'KM_KH'}</span>
          </button>

          {/* Google Sheets Status Badge */}
          {sheetsConfig?.spreadsheetId && (
            <div className="hidden lg:flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-1.5 rounded-lg border border-emerald-500/20 text-emerald-600 font-bold font-sans">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span>Sheets DB Connected</span>
            </div>
          )}

          {/* User badge */}
          <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
            <img 
              src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} 
              alt={currentUser.name} 
              className="w-8 h-8 rounded-full border-2 border-slate-200 object-cover"
            />
            <div className="hidden sm:block text-left leading-normal">
              <span className="font-bold text-slate-800 block truncate max-w-[110px]">{currentUser.name}</span>
              <span className="text-[9px] text-slate-500 block font-mono bg-slate-100 px-1.5 py-0.5 rounded mt-0.5 text-center truncate">{currentUser.role.replace('_', ' ')}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Hand Sidebar navigation */}
        <aside className="w-64 bg-slate-50 border-r border-slate-200 shrink-0 hidden md:flex flex-col justify-between py-6">
          <div className="space-y-6 px-4">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block px-2">MODULE REGISTERS</span>
            
            <nav className="space-y-1">
              <button
                id="sidebar-btn-dashboard"
                onClick={() => setActiveView('DASHBOARD')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'DASHBOARD' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Building2 size={16} />
                <span>{t('portfolio_dashboard')}</span>
              </button>

              <button
                id="sidebar-btn-libraries"
                onClick={() => setActiveView('LIBRARIES')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'LIBRARIES' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Sliders size={16} />
                <span>{t('unit_rates_dictionary')}</span>
              </button>

              <button
                id="sidebar-btn-tender"
                onClick={() => setActiveView('TENDER')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'TENDER' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Ruler size={16} />
                <span>Tender Phase Modules</span>
              </button>

              <button
                id="sidebar-btn-construction"
                onClick={() => setActiveView('CONSTRUCTION')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'CONSTRUCTION' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Landmark size={16} />
                <span>Construction Control</span>
              </button>

              <button
                id="sidebar-btn-excel"
                onClick={() => setActiveView('EXCEL')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'EXCEL' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <FileSpreadsheet size={16} />
                <span>Excel Sync Workspace</span>
              </button>

              <button
                id="sidebar-btn-google-sheets"
                onClick={() => setActiveView('GOOGLE_SHEETS')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'GOOGLE_SHEETS' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Cloud size={16} />
                <span className="flex-1">Google Sheets DB</span>
                {sheetsConfig?.spreadsheetId && (
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse block shrink-0"></span>
                )}
              </button>

              <button
                id="sidebar-btn-documents"
                onClick={() => setActiveView('DOCUMENTS')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'DOCUMENTS' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <FolderOpen size={16} />
                <span>Drawings Register</span>
              </button>

              <button
                id="sidebar-btn-approvals"
                onClick={() => setActiveView('APPROVALS')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'APPROVALS' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-[#C5A059] hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <CheckSquare size={16} />
                <span className="flex-1">Sign-Off Workflows</span>
                {claims.filter(c => c.status === 'SUBMITTED').length > 0 && (
                  <span className="w-2 h-2 bg-[#C5A059] rounded-full animate-ping block shrink-0"></span>
                )}
              </button>

              <button
                id="sidebar-btn-audit"
                onClick={() => setActiveView('AUDIT')}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeView === 'AUDIT' 
                    ? 'bg-white text-[#C5A059] border border-slate-200 shadow-xs font-semibold' 
                    : 'text-[#C5A059] hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Terminal size={16} />
                <span>System Console</span>
              </button>
            </nav>
          </div>

          {/* Quick instructions on bottom */}
          <div className="px-6 space-y-1.5 border-t border-slate-200 pt-5 mx-4 text-xs">
            <span className="font-semibold text-slate-800 block">Hybrid Excel QS Sync</span>
            <p className="text-slate-400 leading-normal">
              Entering data once in the live central cloud repository validates and synchronises every connected spreadsheet report dynamically.
            </p>
          </div>
        </aside>

        {/* Scrollable Viewstage Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          {/* Dynamic Render views */}
          {activeView === 'DASHBOARD' && (
            <DashboardView
              company={company}
              projects={projects}
              selectedProject={selectedProject}
              setSelectedProject={(p) => {
                setSelectedProjectId(p.id);
                fetchState();
              }}
              budgetLines={budgetLines}
              claims={claims}
              variations={variations}
              costCodes={costCodes}
              t={t}
              onAddProject={handleAddProject}
            />
          )}

          {activeView === 'LIBRARIES' && (
            <LibraryView
              company={company}
              costCodes={costCodes}
              materials={materials}
              laborRates={laborRates}
              productivityNorms={productivityNorms}
              equipmentRates={equipmentRates}
              rateBuildUps={rateBuildUps}
              suppliers={suppliers}
              onUpdateMaterialPrice={handleUpdateMaterialPrice}
              onUpdateLaborRate={handleUpdateLaborRate}
              t={t}
            />
          )}

          {activeView === 'TENDER' && (
            <TenderView
              project={selectedProject}
              takeoffs={takeoffs}
              boqLines={boqLines}
              quotations={quotations}
              costCodes={costCodes}
              rfis={rfis}
              onAddTakeoff={handleAddTakeoff}
              onDeleteTakeoff={handleDeleteTakeoff}
              onUpdateBOQRate={handleUpdateBOQRate}
              t={t}
            />
          )}

          {activeView === 'CONSTRUCTION' && (
            <ConstructionView
              company={company}
              project={selectedProject}
              currentUser={currentUser}
              budgetLines={budgetLines}
              claims={claims}
              variations={variations}
              costCodes={costCodes}
              onAddClaim={handleAddClaim}
              onAddVariation={handleAddVariation}
              onExecuteApproval={handleExecuteApproval}
              t={t}
            />
          )}

          {activeView === 'EXCEL' && (
            <ExcelView
              company={company}
              project={selectedProject}
              onUploadExcelTakeoff={handleUploadExcelTakeoff}
              t={t}
            />
          )}

          {activeView === 'GOOGLE_SHEETS' && (
            <GoogleSheetsView
              auditLogs={auditLogs}
              onStateUpdated={fetchState}
              language={language}
              accessToken={accessToken}
              onAccessTokenAcquired={setAccessToken}
            />
          )}

          {activeView === 'DOCUMENTS' && (
            <DocumentView
              project={selectedProject}
              drawings={drawings}
              t={t}
            />
          )}

          {activeView === 'APPROVALS' && (
            <ApprovalsView
              project={selectedProject}
              claims={claims}
              variations={variations}
              currentUser={currentUser}
              onExecuteApproval={handleExecuteApproval}
              t={t}
            />
          )}

          {activeView === 'AUDIT' && (
            <AuditView
              auditLogs={auditLogs}
              notifications={notifications}
              users={users}
              currentUser={currentUser}
              onSwitchUser={(uid) => {
                setCurrentUserId(uid);
                fetchState();
              }}
              language={language}
              onToggleLanguage={() => setLanguage(language === 'en' ? 'km' : 'en')}
              onResetDatabase={handleResetDatabase}
              t={t}
            />
          )}
        </main>
      </div>

      {/* Floating Quick Actions Menu */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 font-sans">
        {/* Expanded Options */}
        {isQuickMenuOpen && (
          <div className="flex flex-col items-end gap-2.5 mb-2 transition-all duration-300">
            {/* Create RFI option */}
            <div className="flex items-center gap-2">
              <span className="bg-[#13151A] text-slate-200 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-medium shadow-md">
                {t('create_new_rfi')}
              </span>
              <button
                id="qa-btn-rfi"
                onClick={() => {
                  setActiveQuickAction('RFI');
                  setIsQuickMenuOpen(false);
                  setQaError('');
                  setQaSuccess('');
                }}
                className="w-11 h-11 rounded-full bg-[#1A1F26] hover:bg-[#C5A059] text-[#C5A059] hover:text-[#0F1115] border border-[#C5A059]/30 flex items-center justify-center shadow-lg transition-all transform hover:scale-110 cursor-pointer"
                title={t('create_new_rfi')}
              >
                <HelpCircle size={18} />
              </button>
            </div>

            {/* Log Takeoff option */}
            <div className="flex items-center gap-2">
              <span className="bg-[#13151A] text-slate-200 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-medium shadow-md">
                {t('log_takeoff')}
              </span>
              <button
                id="qa-btn-takeoff"
                onClick={() => {
                  setActiveQuickAction('TAKEOFF');
                  setIsQuickMenuOpen(false);
                  setQaError('');
                  setQaSuccess('');
                  if (costCodes.length > 0 && !tkCostCode) {
                    setTkCostCode(costCodes[0].code);
                  }
                }}
                className="w-11 h-11 rounded-full bg-[#1A1F26] hover:bg-[#C5A059] text-[#C5A059] hover:text-[#0F1115] border border-[#C5A059]/30 flex items-center justify-center shadow-lg transition-all transform hover:scale-110 cursor-pointer"
                title={t('log_takeoff')}
              >
                <Calculator size={18} />
              </button>
            </div>

            {/* Start Variation Claim option */}
            <div className="flex items-center gap-2">
              <span className="bg-[#13151A] text-slate-200 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-medium shadow-md">
                {t('start_variation')}
              </span>
              <button
                id="qa-btn-variation"
                onClick={() => {
                  setActiveQuickAction('VARIATION');
                  setIsQuickMenuOpen(false);
                  setQaError('');
                  setQaSuccess('');
                }}
                className="w-11 h-11 rounded-full bg-[#1A1F26] hover:bg-[#C5A059] text-[#C5A059] hover:text-[#0F1115] border border-[#C5A059]/30 flex items-center justify-center shadow-lg transition-all transform hover:scale-110 cursor-pointer"
                title={t('start_variation')}
              >
                <TrendingUp size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Core Floating Toggle Button */}
        <button
          id="qa-floating-trigger"
          onClick={() => setIsQuickMenuOpen(!isQuickMenuOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer ${
            isQuickMenuOpen 
              ? 'bg-[#C5A059] text-[#0F1115] rotate-45' 
              : 'bg-[#C5A059] hover:bg-[#d6b46e] text-[#0F1115]'
          }`}
          title={t('quick_actions')}
        >
          <Plus size={28} />
        </button>
      </div>

      {/* MODAL OVERLAYS */}
      {activeQuickAction && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-55 overflow-y-auto">
          <div className="bg-[#13151A] border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl p-6 relative my-8 text-slate-200">
            {/* Close Button */}
            <button
              onClick={() => setActiveQuickAction(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1.5 rounded-full hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            {/* ERROR FEEDBACK */}
            {qaError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-lg flex items-start gap-2 leading-relaxed">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{qaError}</span>
              </div>
            )}

            {/* SUCCESS FEEDBACK */}
            {qaSuccess && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-lg flex items-center gap-2">
                <Check size={14} className="shrink-0" />
                <span>{qaSuccess}</span>
              </div>
            )}

            {/* Modal Form: RFI */}
            {activeQuickAction === 'RFI' && (
              <form onSubmit={handleQuickRfiSubmit} className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                  <HelpCircle className="text-[#C5A059]" size={20} />
                  <div>
                    <h3 className="font-bold text-slate-200">{t('create_new_rfi')}</h3>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">Project: {selectedProject?.name}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_subject')}</label>
                  <input
                    type="text"
                    value={rfiSubject}
                    onChange={(e) => setRfiSubject(e.target.value)}
                    placeholder="e.g. Structural steel framing column sizing"
                    className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_question')}</label>
                  <textarea
                    value={rfiQuestion}
                    onChange={(e) => setRfiQuestion(e.target.value)}
                    placeholder="Provide details on the clarification needed..."
                    rows={4}
                    className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors resize-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_drawing_ref')}</label>
                    <input
                      type="text"
                      value={rfiDrawingRef}
                      onChange={(e) => setRfiDrawingRef(e.target.value)}
                      placeholder="e.g. CB-SCH-STR-DWG-002"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_assigned_to')}</label>
                    <select
                      value={rfiAssignedTo}
                      onChange={(e) => setRfiAssignedTo(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] cursor-pointer"
                    >
                      <option value="Architect" className="bg-[#13151A]">Architect</option>
                      <option value="Structural Engineer" className="bg-[#13151A]">Structural Engineer</option>
                      <option value="MEP Engineer" className="bg-[#13151A]">MEP Engineer</option>
                      <option value="Civil Engineer" className="bg-[#13151A]">Civil Engineer</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t border-white/5 justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveQuickAction(null)}
                    className="px-4 py-2 text-xs rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {t('qa_cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#C5A059] hover:bg-[#d6b46e] text-[#0F1115] shadow-md transition-all cursor-pointer"
                  >
                    {t('qa_submit')}
                  </button>
                </div>
              </form>
            )}

            {/* Modal Form: Takeoff */}
            {activeQuickAction === 'TAKEOFF' && (
              <form onSubmit={handleQuickTakeoffSubmit} className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                  <Calculator className="text-[#C5A059]" size={20} />
                  <div>
                    <h3 className="font-bold text-slate-200">{t('log_takeoff')}</h3>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">Project: {selectedProject?.name}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_drawing_ref')}</label>
                    <input
                      type="text"
                      value={tkDrawingRef}
                      onChange={(e) => setTkDrawingRef(e.target.value)}
                      placeholder="e.g. CB-SCH-STR-DWG-002"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_wbs_code')}</label>
                    <select
                      value={tkCostCode}
                      onChange={(e) => setTkCostCode(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] cursor-pointer"
                    >
                      {costCodes.map((cc) => (
                        <option key={cc.id} value={cc.code} className="bg-[#13151A]">
                          {cc.code} - {cc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_location')}</label>
                  <input
                    type="text"
                    value={tkLocation}
                    onChange={(e) => setTkLocation(e.target.value)}
                    placeholder="e.g. Columns Grid A-C, 1st floor"
                    className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_description')}</label>
                  <input
                    type="text"
                    value={tkDescription}
                    onChange={(e) => setTkDescription(e.target.value)}
                    placeholder="e.g. Concrete in columns 400x400 (Optional)"
                    className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_formula')}</label>
                    <input
                      type="text"
                      value={tkFormula}
                      onChange={(e) => setTkFormula(e.target.value)}
                      placeholder="e.g. 4 * 0.40 * 0.40 * 4.2"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_unit')}</label>
                    <select
                      value={tkUnit}
                      onChange={(e) => setTkUnit(e.target.value)}
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] cursor-pointer"
                    >
                      <option value="m3" className="bg-[#13151A]">m³</option>
                      <option value="m2" className="bg-[#13151A]">m²</option>
                      <option value="m" className="bg-[#13151A]">m</option>
                      <option value="kg" className="bg-[#13151A]">kg</option>
                      <option value="t" className="bg-[#13151A]">ton</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t border-white/5 justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveQuickAction(null)}
                    className="px-4 py-2 text-xs rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {t('qa_cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#C5A059] hover:bg-[#d6b46e] text-[#0F1115] shadow-md transition-all cursor-pointer"
                  >
                    {t('qa_submit')}
                  </button>
                </div>
              </form>
            )}

            {/* Modal Form: Variation */}
            {activeQuickAction === 'VARIATION' && (
              <form onSubmit={handleQuickVariationSubmit} className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                  <TrendingUp className="text-[#C5A059]" size={20} />
                  <div>
                    <h3 className="font-bold text-slate-200">{t('start_variation')}</h3>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">Project: {selectedProject?.name}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_title')}</label>
                  <input
                    type="text"
                    value={voTitle}
                    onChange={(e) => setVoTitle(e.target.value)}
                    placeholder="e.g. Additional grade beam rebar reinforcement"
                    className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_description')}</label>
                  <textarea
                    value={voDescription}
                    onChange={(e) => setVoDescription(e.target.value)}
                    placeholder="Describe scope alterations, reasons, and structural items affected..."
                    rows={3}
                    className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors resize-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_cost_impact')}</label>
                    <input
                      type="number"
                      value={voCostImpact}
                      onChange={(e) => setVoCostImpact(e.target.value)}
                      placeholder="e.g. 4500"
                      min="0"
                      step="any"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_time_impact')}</label>
                    <input
                      type="number"
                      value={voTimeImpact}
                      onChange={(e) => setVoTimeImpact(e.target.value)}
                      placeholder="e.g. 3"
                      min="0"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_drawing_ref')}</label>
                    <input
                      type="text"
                      value={voDrawingRef}
                      onChange={(e) => setVoDrawingRef(e.target.value)}
                      placeholder="e.g. CB-SCH-STR-DWG-005"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-mono font-medium text-slate-400 block">{t('qa_instruction_ref')}</label>
                    <input
                      type="text"
                      value={voInstructionRef}
                      onChange={(e) => setVoInstructionRef(e.target.value)}
                      placeholder="e.g. ARCH-INST-014"
                      className="w-full text-xs p-2.5 bg-[#0F1115] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-[#C5A059] transition-colors"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t border-white/5 justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveQuickAction(null)}
                    className="px-4 py-2 text-xs rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {t('qa_cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#C5A059] hover:bg-[#d6b46e] text-[#0F1115] shadow-md transition-all cursor-pointer"
                  >
                    {t('qa_submit')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
