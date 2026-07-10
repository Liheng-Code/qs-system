import React, { useState } from 'react';
import { 
  ShieldCheck, Landmark, Plus, ArrowUpRight, TrendingUp, AlertTriangle, 
  Layers, Check, X, FileCheck, CircleCheck, Info
} from 'lucide-react';
import { 
  Project, BudgetLine, InterimClaim, VariationOrder, CostCode, Company, User 
} from '../types';

interface ConstructionViewProps {
  company: Company;
  project: Project;
  currentUser: User;
  budgetLines: BudgetLine[];
  claims: InterimClaim[];
  variations: VariationOrder[];
  costCodes: CostCode[];
  onAddClaim: (claim: Partial<InterimClaim>) => Promise<void>;
  onAddVariation: (variation: Partial<VariationOrder>) => Promise<void>;
  onExecuteApproval: (targetId: string, targetType: string, isApprove: boolean, comments: string) => Promise<void>;
  t: (key: string) => string;
}

export default function ConstructionView({
  company,
  project,
  currentUser,
  budgetLines,
  claims,
  variations,
  costCodes,
  onAddClaim,
  onAddVariation,
  onExecuteApproval,
  t,
}: ConstructionViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'BUDGET' | 'CLAIMS' | 'VARIATIONS'>('CLAIMS');

  // New VO Form state
  const [voTitle, setVoTitle] = useState('');
  const [voDesc, setVoDesc] = useState('');
  const [voCost, setVoCost] = useState('');
  const [voDays, setVoDays] = useState('');
  const [voDwg, setVoDwg] = useState('');
  const [voInst, setVoInst] = useState('');
  const [voStatus, setVoStatus] = useState<'IDENTIFIED' | 'INSTRUCTED' | 'MEASURED' | 'PRICED' | 'SUBMITTED'>('SUBMITTED');
  const [voError, setVoError] = useState('');

  // Draft Claim form state
  const [materialsOnSite, setMaterialsOnSite] = useState('15000');
  const [variationClaimVal, setVariationClaimVal] = useState('0');
  const [claimError, setClaimError] = useState('');

  // Format Currency
  const formatUSD = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
  };

  const handleVOSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoError('');

    if (!voTitle.trim()) {
      setVoError('Please enter a Variation title.');
      return;
    }
    if (!voCost || isNaN(Number(voCost))) {
      setVoError('Please enter a valid cost impact sum.');
      return;
    }

    try {
      await onAddVariation({
        title: voTitle,
        description: voDesc,
        costImpactUSD: Number(voCost),
        timeImpactDays: Number(voDays || 0),
        drawingRef: voDwg || undefined,
        instructionRef: voInst || undefined,
        status: voStatus,
      });

      // Clear Form
      setVoTitle('');
      setVoDesc('');
      setVoCost('');
      setVoDays('');
      setVoDwg('');
      setVoInst('');
    } catch (err) {
      setVoError('Failed to register variation.');
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');

    try {
      await onAddClaim({
        materialsOnSiteUSD: Number(materialsOnSite || 0),
        variationValueUSD: Number(variationClaimVal || 0),
        periodEnding: new Date().toISOString().split('T')[0],
      });
      alert('Interim Claim drafted and submitted for central QS manager review!');
    } catch (err) {
      setClaimError('Failed to draft interim claim.');
    }
  };

  return (
    <div id="construction-view" className="space-y-6">
      {/* Sub tabs */}
      <div className="flex border-b border-gray-150 bg-white p-2 rounded-xl gap-1">
        <button 
          id="con-tab-claims"
          onClick={() => setActiveSubTab('CLAIMS')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'CLAIMS' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Landmark size={16} />
          {t('interim_payment_claims')}
        </button>
        <button 
          id="con-tab-budget"
          onClick={() => setActiveSubTab('BUDGET')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'BUDGET' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <ShieldCheck size={16} />
          {t('contract_budget_baseline')}
        </button>
        <button 
          id="con-tab-variations"
          onClick={() => setActiveSubTab('VARIATIONS')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'VARIATIONS' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <TrendingUp size={16} />
          {t('variation_registers')}
        </button>
      </div>

      {/* RENDER INTERIM CLAIMS MANAGER (Section 4B - Module 13) */}
      {activeSubTab === 'CLAIMS' && (
        <div className="space-y-6">
          {/* Active Claims workflow list */}
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-gray-50 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-800 font-sans">{t('progress_payment_claims_log')}</h2>
                <p className="text-xs text-slate-400 mt-1">{t('progress_claims_explainer')}</p>
              </div>
            </div>

            <div className="space-y-4">
              {claims.map(clm => {
                const canCertify = clm.status === 'SUBMITTED' && (currentUser.role === 'QS_MANAGER' || currentUser.role === 'DIRECTOR');
                
                return (
                  <div key={clm.id} className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 space-y-4">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800 text-sm">Interim Payment Claim #{clm.claimNumber}</span>
                          <span className={`px-2 py-0.5 text-[10px] font-mono rounded font-semibold ${
                            clm.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' :
                            clm.status === 'CERTIFIED' ? 'bg-blue-50 text-blue-700 font-bold' :
                            clm.status === 'SUBMITTED' ? 'bg-amber-50 text-amber-700' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {clm.status}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 font-mono block mt-1">Period ending: {clm.periodEnding}</span>
                      </div>

                      <div className="flex gap-4 text-xs font-mono">
                        <div>
                          <span className="text-slate-400 block">{t('gross_work_done')}</span>
                          <span className="font-bold text-slate-700">{formatUSD(clm.totalValueUSD)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">{t('retention_10')}</span>
                          <span className="font-bold text-amber-600">-{formatUSD(clm.retentionUSD)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">{t('net_due_claim')}</span>
                          <span className="font-bold text-slate-850 text-sm">{formatUSD(clm.netClaimUSD)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Certify Claim Form for QS Manager / Director */}
                    {canCertify && (
                      <div className="bg-blue-50/30 p-4 rounded-lg border border-blue-100 space-y-3">
                        <div className="flex items-center gap-1.5 text-blue-800 font-semibold text-xs uppercase tracking-wider font-mono">
                          <Info size={14} />
                          QS Manager Certification Control
                        </div>
                        <p className="text-xs text-slate-600 leading-normal">
                          As an authorized administrator ({currentUser.name}), review structural takeoff balances, site inspections, and previous certified receipts before validating:
                        </p>
                        <div className="flex gap-2">
                          <button
                            id={`certify-claim-approve-${clm.id}`}
                            onClick={async () => {
                              const note = prompt('Enter certification comments/reference for this claim receipt:', 'Site takeoff items validated; measurements are structurally sound under CB-SCH-STR-DWG-002 Rev B.');
                              if (note !== null) {
                                await onExecuteApproval(clm.id, 'PAYMENT_CLAIM', true, note);
                                alert('Claim certified successfully!');
                              }
                            }}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded transition-all flex items-center gap-1"
                          >
                            <Check size={12} /> Certify Claim
                          </button>
                          <button
                            id={`certify-claim-reject-${clm.id}`}
                            onClick={async () => {
                              const r = prompt('Reason for rejection/revision request:');
                              if (r) {
                                await onExecuteApproval(clm.id, 'PAYMENT_CLAIM', false, r);
                                alert('Claim sent back to draft.');
                              }
                            }}
                            className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded transition-all flex items-center gap-1"
                          >
                            <X size={12} /> Reject to Draft
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Certified Receipt references */}
                    {clm.status === 'CERTIFIED' && (
                      <div className="bg-emerald-50/20 p-3 rounded-lg border border-emerald-50 text-xs flex justify-between font-mono text-emerald-800">
                        <span>Payment Certificate Ref: <strong>{clm.paymentCertificateRef}</strong></span>
                        <span>Date certified: {clm.certifiedDate}</span>
                      </div>
                    )}

                    {/* Claimed Breakdown lines */}
                    {clm.lines && clm.lines.length > 0 && (
                      <div className="overflow-x-auto border border-slate-100 rounded-lg">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-gray-100 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                              <th className="py-2 px-3">{t('col_item')}</th>
                              <th className="py-2 px-3">{t('col_description')}</th>
                              <th className="py-2 px-3 text-right">{t('col_boq_total')}</th>
                              <th className="py-2 px-3 text-right">{t('col_previous_claim')}</th>
                              <th className="py-2 px-3 text-right">{t('col_this_period')}</th>
                              <th className="py-2 px-3 text-right">{t('col_cumulative_val')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 text-[11px] font-mono text-slate-500">
                            {clm.lines.map(line => (
                              <tr key={line.id} className="hover:bg-white">
                                <td className="py-2 px-3 font-semibold text-slate-800">{line.itemNumber}</td>
                                <td className="py-2 px-3 font-sans text-xs text-slate-700 font-medium truncate max-w-[150px]">{line.description}</td>
                                <td className="py-2 px-3 text-right">{formatUSD(line.boqTotalUSD)}</td>
                                <td className="py-2 px-3 text-right text-slate-400">{line.prevPercent}% ({line.prevQty} units)</td>
                                <td className="py-2 px-3 text-right text-blue-600 font-semibold">+{line.thisPeriodPercent}%</td>
                                <td className="py-2 px-3 text-right text-slate-800 font-bold">{formatUSD(line.cumulativeValueUSD)} ({line.cumulativePercent}%)</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* New Interim Claim Drafting panel */}
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
            <div className="flex items-center gap-1.5 text-slate-800 font-semibold text-sm uppercase tracking-wider font-mono">
              <Landmark size={18} className="text-blue-500" />
              {t('draft_next_interim_claim')}
            </div>
            <p className="text-xs text-slate-400">
              Draft the next period payment claim. Our system auto-calculates cumulative balances based on certified history and live contract lines.
            </p>

            <form onSubmit={handleClaimSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Simulated Materials on Site ($)</label>
                <input
                  id="claim-form-materials"
                  type="number"
                  value={materialsOnSite}
                  onChange={(e) => setMaterialsOnSite(e.target.value)}
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Simulated Variation Claims ($)</label>
                <input
                  id="claim-form-variations"
                  type="number"
                  value={variationClaimVal}
                  onChange={(e) => setVariationClaimVal(e.target.value)}
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  required
                />
              </div>

              <button
                id="claim-form-submit"
                type="submit"
                className="py-2 bg-slate-850 hover:bg-slate-900 text-white text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1"
              >
                <Plus size={14} /> {t('submit_new_claim_btn')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* RENDER CONTRACT BUDGET BASELINE TAB (Section 4B - Module 11) */}
      {activeSubTab === 'BUDGET' && (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 font-sans">{t('locked_contract_budget_ledger')}</h2>
            <p className="text-xs text-slate-400 mt-1">{t('contract_budget_explainer')}</p>
          </div>

          <div className="overflow-x-auto border border-gray-100 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-100 text-xs font-mono text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">{t('col_wbs_code')}</th>
                  <th className="py-3 px-4">{t('col_package_desc')}</th>
                  <th className="py-3 px-4 text-right">{t('col_contract_baseline_budget')}</th>
                  <th className="py-3 px-4 text-right">{t('col_committed_po_cost')}</th>
                  <th className="py-3 px-4 text-right">{t('col_actual_spent')}</th>
                  <th className="py-3 px-4 text-right">{t('col_forecast_completion')}</th>
                  <th className="py-3 px-4 text-center">{t('col_margin_status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-slate-600 font-sans">
                {budgetLines.map(line => {
                  const variancePercent = line.totalBudgetUSD > 0 ? (line.forecastCostUSD / line.totalBudgetUSD) * 100 : 0;
                  const isOverbudget = variancePercent > 100;
                  const isWarning = variancePercent > 92 && variancePercent <= 100;

                  return (
                    <tr key={line.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-800">{line.costCode}</td>
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-semibold text-slate-800 block leading-normal">{line.description}</span>
                          <span className="text-[10px] font-mono text-slate-400 mt-0.5 block">
                            Contracted qty: {line.contractQty.toLocaleString()} {line.unit} • Target rate: {formatUSD(line.budgetRateUSD)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500">{formatUSD(line.totalBudgetUSD)}</td>
                      <td className="py-3.5 px-4 text-right font-semibold font-mono text-indigo-600">{formatUSD(line.committedCostUSD)}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500">{formatUSD(line.actualCostUSD)}</td>
                      <td className={`py-3.5 px-4 text-right font-bold font-mono ${isOverbudget ? 'text-rose-600' : 'text-slate-800'}`}>
                        {formatUSD(line.forecastCostUSD)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                          isOverbudget ? 'bg-rose-50 text-rose-700' :
                          isWarning ? 'bg-amber-50 text-amber-700' :
                          'bg-emerald-50 text-emerald-700'
                        }`}>
                          {isOverbudget ? (
                            <>
                              <AlertTriangle size={10} /> Overbudget
                            </>
                          ) : isWarning ? (
                            <>
                              <AlertTriangle size={10} /> Tight margin
                            </>
                          ) : (
                            <>
                              <Check size={10} /> healthy
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RENDER VARIATION ORDER REGISTER (Section 4B - Module 15) */}
      {activeSubTab === 'VARIATIONS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* New VO entry form */}
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs h-fit space-y-4">
            <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider text-slate-400 font-mono">
              {t('add_new_variation_claim')}
            </h3>

            {voError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-100">
                {voError}
              </div>
            )}

            <form onSubmit={handleVOSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Variation Claim Title</label>
                <input
                  id="vo-form-title"
                  type="text"
                  value={voTitle}
                  onChange={(e) => setVoTitle(e.target.value)}
                  placeholder="e.g. Reinforced Column size adjustment"
                  className="w-full text-xs p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Architect Instruction Ref</label>
                <input
                  id="vo-form-instruction"
                  type="text"
                  value={voInst}
                  onChange={(e) => setVoInst(e.target.value)}
                  placeholder="e.g. EI-SCH-004"
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-semibold text-slate-500 block">Cost Impact (USD)</label>
                  <input
                    id="vo-form-cost"
                    type="number"
                    value={voCost}
                    onChange={(e) => setVoCost(e.target.value)}
                    placeholder="e.g. 4500"
                    className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-semibold text-slate-500 block">Time Impact (Days)</label>
                  <input
                    id="vo-form-days"
                    type="number"
                    value={voDays}
                    onChange={(e) => setVoDays(e.target.value)}
                    placeholder="e.g. 2"
                    className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Drawing Revision Reference</label>
                <input
                  id="vo-form-drawing"
                  type="text"
                  value={voDwg}
                  onChange={(e) => setVoDwg(e.target.value)}
                  placeholder="e.g. CB-SCH-STR-DWG-002 Rev B"
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Variation Claim Details</label>
                <textarea
                  id="vo-form-desc"
                  value={voDesc}
                  onChange={(e) => setVoDesc(e.target.value)}
                  placeholder="Describe scope variations and materials used..."
                  className="w-full text-xs p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50 h-20 resize-none"
                  required
                />
              </div>

              <button
                id="vo-form-submit"
                type="submit"
                className="w-full py-2 bg-slate-850 hover:bg-slate-900 text-white text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1"
              >
                <Plus size={14} /> Submit Variation Claim
              </button>
            </form>
          </div>

          {/* Variations workflow stream */}
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-gray-50 pb-3 bg-slate-50 p-4 rounded-lg">
              <div>
                <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider text-slate-400 font-mono">
                  {t('variation_registers')}
                </h3>
                <span className="text-xs text-slate-400 mt-1 block">Cumulative Exposure: <strong>{formatUSD(variations.reduce((sum, v) => sum + v.costImpactUSD, 0))}</strong></span>
              </div>
            </div>

            <div className="space-y-4">
              {variations.map(vo => {
                const canApproveVO = vo.status === 'SUBMITTED' && (currentUser.role === 'QS_MANAGER' || currentUser.role === 'PROJECT_MANAGER' || currentUser.role === 'DIRECTOR');

                return (
                  <div key={vo.id} className="p-4 bg-slate-50/30 rounded-lg border border-slate-100 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-800">{vo.voNumber}</span>
                          <span className={`px-2 py-0.5 text-[9px] font-mono rounded font-bold uppercase tracking-wider ${
                            vo.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            vo.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                            'bg-amber-50 text-amber-700 border border-amber-100'
                          }`}>
                            {vo.status}
                          </span>
                        </div>
                        <h4 className="font-semibold text-slate-800 text-sm mt-1">{vo.title}</h4>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-mono font-bold text-slate-800 block">{formatUSD(vo.costImpactUSD)}</span>
                        <span className="text-[10px] font-mono text-slate-400 block mt-0.5">{vo.timeImpactDays > 0 ? `+${vo.timeImpactDays} days delay` : 'No delay'}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed bg-white p-2 rounded border border-slate-50">{vo.description}</p>

                    <div className="grid grid-cols-2 gap-4 text-[10px] font-mono text-slate-400">
                      <span>Submitted by: <strong>{vo.submittedBy}</strong></span>
                      {vo.approvedBy && <span className="text-emerald-700 text-right">Signed: <strong>{vo.approvedBy}</strong></span>}
                    </div>

                    {/* Quick review action block */}
                    {canApproveVO && (
                      <div className="bg-amber-50/20 p-3 rounded border border-amber-100/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mt-2">
                        <span className="text-[10px] text-slate-600 font-medium">Verify Variation claim matches field logs and instruct:</span>
                        <div className="flex gap-2 shrink-0">
                          <button
                            id={`vo-approve-${vo.id}`}
                            onClick={async () => {
                              const ref = prompt('Enter Client Variation order approval serial / confirmation ID:');
                              if (ref !== null) {
                                await onExecuteApproval(vo.id, 'VARIATION_ORDER', true, `Variation certified under reference ID: ${ref}`);
                                alert('Variation order APPROVED.');
                              }
                            }}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold rounded flex items-center gap-0.5"
                          >
                            <Check size={10} /> Approve VO
                          </button>
                          <button
                            id={`vo-reject-${vo.id}`}
                            onClick={async () => {
                              const r = prompt('Reason for reject:');
                              if (r) {
                                await onExecuteApproval(vo.id, 'VARIATION_ORDER', false, r);
                                alert('Variation order REJECTED.');
                              }
                            }}
                            className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 text-[10px] font-semibold rounded flex items-center gap-0.5"
                          >
                            <X size={10} /> Reject VO
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
