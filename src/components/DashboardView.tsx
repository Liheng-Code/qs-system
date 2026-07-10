import React, { useState } from 'react';
import { 
  Building, DollarSign, Percent, TrendingUp, AlertTriangle, 
  Layers, Clock, FileText, CheckCircle, ShieldAlert, Award,
  Plus, X, Info, RefreshCw
} from 'lucide-react';
import { Project, BudgetLine, InterimClaim, VariationOrder, CostCode, Company } from '../types';

interface DashboardViewProps {
  company: Company;
  projects: Project[];
  selectedProject: Project;
  setSelectedProject: (p: Project) => void;
  budgetLines: BudgetLine[];
  claims: InterimClaim[];
  variations: VariationOrder[];
  costCodes: CostCode[];
  t: (key: string) => string;
  onAddProject?: (projectData: any) => Promise<void>;
}

export default function DashboardView({
  company,
  projects,
  selectedProject,
  setSelectedProject,
  budgetLines,
  claims,
  variations,
  costCodes,
  t,
  onAddProject,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'PORTFOLIO' | 'PROJECT'>('PORTFOLIO');

  // Project Creation Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState<'TENDER' | 'LIVE'>('TENDER');
  const [gfa, setGfa] = useState('');
  const [footprint, setFootprint] = useState('');
  const [floors, setFloors] = useState('');
  const [inputContractSum, setInputContractSum] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code || !location || !gfa || !footprint || !floors) {
      setErrorMsg(t('all_fields_required'));
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      if (onAddProject) {
        await onAddProject({
          name,
          code,
          location,
          status,
          gfa: Number(gfa) || 0,
          footprint: Number(footprint) || 0,
          floors: Number(floors) || 0,
          contractSum: status === 'LIVE' ? (Number(inputContractSum) || 0) : undefined,
          currency: 'USD'
        });
        setSuccessMsg(t('project_create_success'));
        setTimeout(() => {
          setIsAddModalOpen(false);
          setSuccessMsg('');
          setName('');
          setCode('');
          setLocation('');
          setStatus('TENDER');
          setGfa('');
          setFootprint('');
          setFloors('');
          setInputContractSum('');
        }, 2000);
      }
    } catch (err) {
      setErrorMsg('Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter project-specific data
  const projectBudgets = budgetLines.filter(b => b.projectId === selectedProject.id);
  const projectClaims = claims.filter(c => c.projectId === selectedProject.id);
  const projectVariations = variations.filter(v => v.projectId === selectedProject.id);

  // Core portfolio metrics calculations
  const totalPortfolioValue = projects.reduce((sum, p) => sum + (p.contractSum || 0), 0);
  const activeProjectsCount = projects.filter(p => p.status === 'LIVE' || p.status === 'CLOSEOUT').length;
  const tenderProjectsCount = projects.filter(p => p.status === 'TENDER').length;
  
  // Sum variations and certified values across all projects
  const totalClaimsPaid = claims.filter(c => c.status === 'PAID').reduce((sum, c) => sum + c.certifiedValueUSD!, 0);
  const totalRetentionHeld = claims.reduce((sum, c) => sum + c.retentionUSD, 0);
  const totalApprovedVOs = variations.filter(v => v.status === 'APPROVED').reduce((sum, v) => sum + v.costImpactUSD, 0);

  // Project-specific metrics calculations
  const contractSum = selectedProject.contractSum || 0;
  const totalBudgetCost = projectBudgets.reduce((sum, b) => sum + b.totalBudgetUSD, 0);
  const totalCommitted = projectBudgets.reduce((sum, b) => sum + b.committedCostUSD, 0);
  const totalActualCost = projectBudgets.reduce((sum, b) => sum + b.actualCostUSD, 0);
  const totalForecastCost = projectBudgets.reduce((sum, b) => sum + b.forecastCostUSD, 0);
  
  const projectCertified = projectClaims.reduce((sum, c) => sum + (c.certifiedValueUSD || 0), 0);
  const projectApprovedVOs = projectVariations.filter(v => v.status === 'APPROVED').reduce((sum, v) => sum + v.costImpactUSD, 0);
  const projectPendingVOs = projectVariations.filter(v => v.status === 'SUBMITTED' || v.status === 'PRICED').reduce((sum, v) => sum + v.costImpactUSD, 0);

  // Gross Margin calculations
  const expectedProfit = contractSum - totalBudgetCost;
  const expectedProfitPercent = contractSum > 0 ? (expectedProfit / contractSum) * 100 : 0;
  
  const forecastProfit = (contractSum + projectApprovedVOs) - totalForecastCost;
  const forecastProfitPercent = contractSum > 0 ? (forecastProfit / (contractSum + projectApprovedVOs)) * 100 : 0;

  // S-Curve mock calculations (realistic plotted cumulative curves)
  const months = ['Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6', 'Month 7', 'Month 8'];
  const plannedValuePercent = [5, 12, 22, 38, 55, 72, 88, 100];
  const actualValuePercent = [4, 10, 24, 35, 52]; // only up to month 5
  
  const plannedValueUSD = plannedValuePercent.map(p => Math.round((contractSum * p) / 100));
  const actualValueUSD = actualValuePercent.map(p => Math.round((contractSum * p) / 100));
  const actualCostUSDSeries = actualValuePercent.map(p => Math.round((totalForecastCost * p * 0.92) / 100)); // slightly lower cost than value

  // Render Currency
  const formatUSD = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };

  const formatKHR = (val: number) => {
    return new Intl.NumberFormat('km-KH', { maximumFractionDigits: 0 }).format(val * company.exchangeRate) + ' KHR';
  };

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* View Selector Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-5 rounded-xl border border-gray-100 gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-800 font-sans">
            {activeTab === 'PORTFOLIO' ? t('portfolio_title') : t('project_title')}
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-mono">
            {company.name} • {t('database_source')}
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            id="tab-btn-portfolio"
            onClick={() => setActiveTab('PORTFOLIO')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'PORTFOLIO' ? 'bg-slate-850 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
          >
            {t('portfolio_dashboard')}
          </button>
          <button 
            id="tab-btn-project"
            onClick={() => setActiveTab('PROJECT')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'PROJECT' ? 'bg-slate-850 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
          >
            {t('project_dashboard')}
          </button>
        </div>
      </div>

      {activeTab === 'PORTFOLIO' ? (
        /* PORTFOLIO DASHBOARD */
        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div id="stat-card-total-val" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs hover:border-slate-200 transition-all">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('total_portfolio_sum')}</span>
                <div className="p-2 bg-slate-50 rounded-lg text-slate-600">
                  <Building size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{formatUSD(totalPortfolioValue)}</div>
                <div className="text-xs text-slate-400 mt-1">{formatKHR(totalPortfolioValue)}</div>
              </div>
            </div>

            <div id="stat-card-active-projs" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs hover:border-slate-200 transition-all">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('active_construction')}</span>
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                  <Clock size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{activeProjectsCount} {t('projects')}</div>
                <div className="text-xs text-slate-500 mt-1">
                  <span className="font-semibold text-amber-500">{tenderProjectsCount}</span> {t('active_tenders')}
                </div>
              </div>
            </div>

            <div id="stat-card-certified" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs hover:border-slate-200 transition-all">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('total_certified_paid')}</span>
                <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                  <DollarSign size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{formatUSD(totalClaimsPaid)}</div>
                <div className="text-xs text-emerald-600 mt-1 font-semibold flex items-center gap-1">
                  <TrendingUp size={12} /> {t('all_certified')}
                </div>
              </div>
            </div>

            <div id="stat-card-retention" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs hover:border-slate-200 transition-all">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('retention_held')}</span>
                <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                  <Layers size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{formatUSD(totalRetentionHeld)}</div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  {t('vo_exposure_sum')}: {formatUSD(totalApprovedVOs)}
                </div>
              </div>
            </div>
          </div>

          {/* Active Projects Portfolio Table */}
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-xs">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-semibold text-slate-800 font-sans text-base">{t('portfolio_performance_table')}</h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#C5A059] text-white hover:bg-[#b08d4b] text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{t('btn_create_project')}</span>
                </button>
                <span className="text-xs font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">USD/KHR Base</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-xs font-mono text-slate-400 uppercase tracking-wider bg-slate-50/20">
                    <th className="py-3 px-5">{t('col_code')}</th>
                    <th className="py-3 px-5">{t('col_project_name')}</th>
                    <th className="py-3 px-5 text-right">{t('col_contract_sum')}</th>
                    <th className="py-3 px-5 text-right">{t('col_certified')}</th>
                    <th className="py-3 px-5 text-right">{t('col_vo_total')}</th>
                    <th className="py-3 px-5 text-center">{t('col_status')}</th>
                    <th className="py-3 px-5 text-center">{t('col_action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm text-slate-600">
                  {projects.map(proj => {
                    const pClaims = claims.filter(c => c.projectId === proj.id);
                    const pCertified = pClaims.reduce((sum, c) => sum + (c.certifiedValueUSD || 0), 0);
                    const pVOs = variations.filter(v => v.projectId === proj.id && v.status === 'APPROVED').reduce((sum, v) => sum + v.costImpactUSD, 0);
                    
                    return (
                      <tr key={proj.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-5 font-mono text-xs text-slate-500 font-semibold">{proj.code}</td>
                        <td className="py-4 px-5">
                          <div>
                            <span className="font-medium text-slate-800 block">{proj.name}</span>
                            <span className="text-xs text-slate-400 block mt-0.5">{proj.location}</span>
                          </div>
                        </td>
                        <td className="py-4 px-5 text-right font-semibold text-slate-800">
                          {proj.contractSum ? formatUSD(proj.contractSum) : t('val_tender_estimation')}
                        </td>
                        <td className="py-4 px-5 text-right text-slate-500">
                          {proj.contractSum ? formatUSD(pCertified) : '—'}
                        </td>
                        <td className="py-4 px-5 text-right text-amber-600 font-mono text-xs font-semibold">
                          {proj.contractSum ? `+${formatUSD(pVOs)}` : '—'}
                        </td>
                        <td className="py-4 px-5 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium font-mono ${
                            proj.status === 'LIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            proj.status === 'TENDER' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {proj.status}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-center">
                          <button 
                            id={`view-proj-btn-${proj.id}`}
                            onClick={() => {
                              setSelectedProject(proj);
                              setActiveTab('PROJECT');
                            }}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            {t('btn_view_details')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* INDIVIDUAL PROJECT DASHBOARD */
        <div className="space-y-6">
          {/* Project Details Panel */}
          <div className="bg-slate-850 text-white p-6 rounded-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 h-full w-1/3 bg-radial from-slate-800 to-slate-850 opacity-40 pointer-events-none rounded-r-xl"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold bg-slate-700 px-2 py-0.5 rounded font-mono uppercase tracking-wider">
                  {selectedProject.status}
                </span>
                <span className="text-xs text-slate-400 font-mono">• {selectedProject.code}</span>
              </div>
              <h2 className="text-xl font-semibold mt-2">{selectedProject.name}</h2>
              <p className="text-sm text-slate-300 mt-1">{selectedProject.location}</p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-700">
                <div>
                  <span className="text-xs text-slate-400 block font-mono">{t('gfa_label')}</span>
                  <span className="text-base font-semibold block mt-0.5">{selectedProject.gfa.toLocaleString()} m²</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-mono">{t('footprint_label')}</span>
                  <span className="text-base font-semibold block mt-0.5">{selectedProject.footprint.toLocaleString()} m²</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-mono">{t('floors_label')}</span>
                  <span className="text-base font-semibold block mt-0.5">{selectedProject.floors} {t('floors_val')}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-mono">{t('contract_sum_label')}</span>
                  <span className="text-base font-semibold text-emerald-400 block mt-0.5">
                    {contractSum > 0 ? formatUSD(contractSum) : 'Under bidding'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div id="proj-card-forecast" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('forecast_at_completion')}</span>
                <div className="p-2 bg-slate-50 rounded-lg text-slate-600">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{formatUSD(totalForecastCost)}</div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  {t('budget_baseline')}: {formatUSD(totalBudgetCost)}
                </div>
              </div>
            </div>

            <div id="proj-card-committed" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('committed_cost')}</span>
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                  <CheckCircle size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{formatUSD(totalCommitted)}</div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  {t('actual_paid')}: {formatUSD(totalActualCost)}
                </div>
              </div>
            </div>

            <div id="proj-card-certified" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('project_certified')}</span>
                <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                  <Award size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-semibold text-slate-800">{formatUSD(projectCertified)}</div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  {contractSum > 0 ? `${((projectCertified / contractSum) * 100).toFixed(1)}% complete` : '0%'}
                </div>
              </div>
            </div>

            <div id="proj-card-profit" className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-sm font-medium">{t('projected_profit_margin')}</span>
                <div className="p-2 bg-emerald-50 rounded-lg text-emerald-700">
                  <Percent size={18} />
                </div>
              </div>
              <div className="mt-3">
                <div className={`text-2xl font-semibold ${forecastProfitPercent > 12 ? 'text-emerald-600' : 'text-amber-500'}`}>
                  {forecastProfitPercent.toFixed(1)}%
                </div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  {t('expected_margin')}: {formatUSD(forecastProfit)}
                </div>
              </div>
            </div>
          </div>

          {/* S-Curve Graph & Cost Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* S-Curve cumulative line plot */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs lg:col-span-2">
              <div className="flex justify-between items-center mb-5">
                <h3 className="font-semibold text-slate-800 font-sans text-base">{t('cashflow_s_curve')}</h3>
                <span className="text-xs font-mono text-slate-400">Project cumulative S-Curve (%)</span>
              </div>
              
              {/* Handcrafted Interactive SVG Chart */}
              <div className="w-full relative h-72">
                <svg className="w-full h-full" viewBox="0 0 600 240" preserveAspectRatio="none">
                  {/* Grid Lines */}
                  <line x1="40" y1="20" x2="580" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                  <line x1="40" y1="70" x2="580" y2="70" stroke="#f1f5f9" strokeWidth="1" />
                  <line x1="40" y1="120" x2="580" y2="120" stroke="#f1f5f9" strokeWidth="1" />
                  <line x1="40" y1="170" x2="580" y2="170" stroke="#f1f5f9" strokeWidth="1" />
                  <line x1="40" y1="210" x2="580" y2="210" stroke="#e2e8f0" strokeWidth="1.5" />
                  
                  {/* Horizontal Labels */}
                  <text x="15" y="25" className="text-[10px] font-mono fill-slate-400">100%</text>
                  <text x="15" y="75" className="text-[10px] font-mono fill-slate-400">75%</text>
                  <text x="15" y="125" className="text-[10px] font-mono fill-slate-400">50%</text>
                  <text x="15" y="175" className="text-[10px] font-mono fill-slate-400">25%</text>
                  <text x="15" y="215" className="text-[10px] font-mono fill-slate-400">0%</text>
                  
                  {/* Plotted S-Curves (X steps: 40 to 580, divided into 7 segments) */}
                  {/* Segment step width: 540 / 7 = 77.14 px */}
                  {/* Planned Value S-Curve Path (Emerald Green) */}
                  <path 
                    d="M 40 210 L 117 199.5 L 194 184.8 L 271 163.8 L 348 130.2 L 425 92.4 L 502 58.8 L 580 20" 
                    fill="none" 
                    stroke="#10b981" 
                    strokeWidth="3" 
                    strokeLinecap="round"
                  />
                  
                  {/* Actual Value S-Curve Path (Blue) */}
                  <path 
                    d="M 40 210 L 117 201.6 L 194 189 L 271 159.6 L 348 136.5 L 425 100.8" 
                    fill="none" 
                    stroke="#3b82f6" 
                    strokeWidth="3" 
                    strokeDasharray="4 2"
                    strokeLinecap="round"
                  />
                  
                  {/* Actual Cost S-Curve Path (Amber) */}
                  <path 
                    d="M 40 210 L 117 203.2 L 194 191.6 L 271 166.4 L 348 141.2 L 425 109.8" 
                    fill="none" 
                    stroke="#f59e0b" 
                    strokeWidth="2.5" 
                    strokeLinecap="round"
                  />

                  {/* Planned Points */}
                  <circle cx="40" cy="210" r="4" fill="#10b981" />
                  <circle cx="117" cy="199.5" r="4" fill="#10b981" />
                  <circle cx="194" cy="184.8" r="4" fill="#10b981" />
                  <circle cx="271" cy="163.8" r="4" fill="#10b981" />
                  <circle cx="348" cy="130.2" r="4" fill="#10b981" />
                  <circle cx="425" cy="92.4" r="4" fill="#10b981" />
                  <circle cx="502" cy="58.8" r="4" fill="#10b981" />
                  <circle cx="580" cy="20" r="4" fill="#10b981" />

                  {/* Actual Points */}
                  <circle cx="425" cy="100.8" r="4" fill="#3b82f6" />
                </svg>
                
                {/* Months labels */}
                <div className="flex justify-between pl-10 pr-2 pt-2 text-[10px] font-mono text-slate-400">
                  {months.map(m => <span key={m}>{m}</span>)}
                </div>
              </div>
              
              {/* Chart Legend */}
              <div className="flex gap-4 justify-center items-center mt-4 border-t border-gray-50 pt-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-3 h-1 bg-emerald-500 rounded block"></span>
                  <span>{t('planned_value')} S-Curve</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-3 h-1 border-t-2 border-dashed border-blue-500 block"></span>
                  <span>{t('actual_value')} Certified</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-3 h-1 bg-amber-500 rounded block"></span>
                  <span>{t('actual_cost')} Spent</span>
                </div>
              </div>
            </div>

            {/* Cost Code Breakdown Cards */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
              <h3 className="font-semibold text-slate-800 font-sans text-base">{t('wbs_budget_utilization')}</h3>
              
              <div className="space-y-4 h-[240px] overflow-y-auto pr-1">
                {projectBudgets.slice(0, 5).map(b => {
                  const percent = b.totalBudgetUSD > 0 ? (b.committedCostUSD / b.totalBudgetUSD) * 100 : 0;
                  
                  return (
                    <div key={b.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono text-slate-500">
                        <span className="truncate max-w-[160px] font-medium text-slate-700">{b.description}</span>
                        <span>{percent.toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${percent > 100 ? 'bg-rose-500' : percent > 85 ? 'bg-amber-500' : 'bg-slate-700'}`}
                          style={{ width: `${Math.min(100, percent)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>Committed: {formatUSD(b.committedCostUSD)}</span>
                        <span>Budget: {formatUSD(b.totalBudgetUSD)}</span>
                      </div>
                    </div>
                  );
                })}
                {projectBudgets.length === 0 && (
                  <div className="text-center text-slate-400 py-10 text-sm font-mono">
                    {t('no_locked_budget_yet')}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* VO and Claims Sub-tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Variations Panel */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-slate-800 font-sans text-base">{t('variation_registers')}</h3>
                <span className="text-xs font-mono text-slate-400">Approved: {formatUSD(projectApprovedVOs)}</span>
              </div>
              
              <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                {projectVariations.map(vo => (
                  <div key={vo.id} className="py-3 flex justify-between items-start gap-4">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-800 font-mono">{vo.voNumber}</span>
                        <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded font-medium ${
                          vo.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                          vo.status === 'SUBMITTED' ? 'bg-amber-50 text-amber-700' :
                          'bg-slate-100 text-slate-500'
                        }`}>
                          {vo.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium mt-1">{vo.title}</p>
                      {vo.instructionRef && <span className="text-[10px] font-mono text-slate-400 block mt-0.5">Instruction: {vo.instructionRef}</span>}
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <span className="text-sm font-semibold text-slate-800 block">{formatUSD(vo.costImpactUSD)}</span>
                      {vo.timeImpactDays > 0 && <span className="text-[10px] font-mono text-amber-600">+{vo.timeImpactDays} days</span>}
                    </div>
                  </div>
                ))}
                {projectVariations.length === 0 && (
                  <div className="text-center py-10 text-xs font-mono text-slate-400">
                    {t('no_variations_logged')}
                  </div>
                )}
              </div>
            </div>

            {/* Claims Register */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-slate-800 font-sans text-base">{t('interim_payment_claims')}</h3>
                <span className="text-xs font-mono text-slate-400">Total claims: {projectClaims.length}</span>
              </div>
              
              <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                {projectClaims.map(clm => (
                  <div key={clm.id} className="py-3 flex justify-between items-center">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-800 font-sans">Claim #{clm.claimNumber}</span>
                        <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded font-medium ${
                          clm.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' :
                          clm.status === 'CERTIFIED' ? 'bg-blue-50 text-blue-700' :
                          clm.status === 'SUBMITTED' ? 'bg-amber-50 text-amber-700' :
                          'bg-slate-100 text-slate-500'
                        }`}>
                          {clm.status}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 mt-1 block">Ending: {clm.periodEnding}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-slate-800 block">{formatUSD(clm.netClaimUSD)}</span>
                      <span className="text-[10px] font-mono text-slate-400 block">Retention: {formatUSD(clm.retentionUSD)}</span>
                    </div>
                  </div>
                ))}
                {projectClaims.length === 0 && (
                  <div className="text-center py-10 text-xs font-mono text-slate-400">
                    {t('no_claims_filed')}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-[#C5A059]/10 text-[#C5A059] rounded-lg">
                  <Building size={18} />
                </div>
                <h3 className="font-bold text-slate-800 text-base">{t('btn_create_project')}</h3>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleProjectSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg flex items-center gap-2">
                  <CheckCircle size={14} className="shrink-0 animate-pulse" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_name')}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Peak Residential Tower"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_code')}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PR-TWR-01"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_status')}</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'TENDER' | 'LIVE')}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50 cursor-pointer"
                  >
                    <option value="TENDER">TENDER (Estimation Stage)</option>
                    <option value="LIVE">LIVE (Construction Stage)</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_location')}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Phnom Penh, Cambodia"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_gfa')}</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 15000"
                    value={gfa}
                    onChange={(e) => setGfa(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_footprint')}</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 1800"
                    value={footprint}
                    onChange={(e) => setFootprint(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('project_floors')}</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 24"
                    value={floors}
                    onChange={(e) => setFloors(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    {t('project_contract_sum')}
                  </label>
                  <input
                    type="number"
                    disabled={status === 'TENDER'}
                    required={status === 'LIVE'}
                    placeholder={status === 'TENDER' ? 'Calculated on bidding' : 'e.g. 5200000'}
                    value={status === 'TENDER' ? '' : inputContractSum}
                    onChange={(e) => setInputContractSum(e.target.value)}
                    className={`w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] ${
                      status === 'TENDER' ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-slate-50/50'
                    }`}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                >
                  {t('qa_cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-[#C5A059] hover:bg-[#b08d4b] rounded-lg transition-colors shadow-sm disabled:opacity-55 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
                  <span>{t('qa_submit')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
