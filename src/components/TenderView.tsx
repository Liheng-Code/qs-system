import React, { useState } from 'react';
import { 
  Clipboard, Calculator, Sparkles, AlertCircle, FileSpreadsheet, 
  Ruler, HelpCircle, Check, ThumbsUp, Trash2, Edit2, Plus
} from 'lucide-react';
import { 
  Project, TakeoffLine, BOQLine, QuotationComparison, CostCode, RFI 
} from '../types';

interface TenderViewProps {
  project: Project;
  takeoffs: TakeoffLine[];
  boqLines: BOQLine[];
  quotations: QuotationComparison[];
  costCodes: CostCode[];
  rfis: RFI[];
  onAddTakeoff: (takeoff: Partial<TakeoffLine>) => Promise<void>;
  onDeleteTakeoff: (id: string) => Promise<void>;
  onUpdateBOQRate: (lineId: string, rate: number) => Promise<void>;
  t: (key: string) => string;
}

export default function TenderView({
  project,
  takeoffs,
  boqLines,
  quotations,
  costCodes,
  rfis,
  onAddTakeoff,
  onDeleteTakeoff,
  onUpdateBOQRate,
  t,
}: TenderViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'TAKEOFF' | 'BOQ' | 'QUOTES' | 'RFIS'>('TAKEOFF');

  // Takeoff Form state
  const [drawingRef, setDrawingRef] = useState('CB-SCH-STR-DWG-002');
  const [location, setLocation] = useState('');
  const [costCode, setCostCode] = useState('03-CONC-COL');
  const [description, setDescription] = useState('');
  const [formula, setFormula] = useState('');
  const [unit, setUnit] = useState('m3');
  const [formError, setFormError] = useState('');

  // Format Currency
  const formatUSD = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
  };

  const handleTakeoffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!location.trim()) {
      setFormError('Please enter a location (e.g. Columns Grid A-C)');
      return;
    }
    if (!formula.trim()) {
      setFormError('Please enter a measurement formula (e.g. 4 * 0.40 * 0.40 * 4.2)');
      return;
    }

    // Client side check: basic parenthesis check and only math operators allowed
    const sanitizedFormula = formula.replace(/[^0-9+\-*/().\s]/g, '');
    if (sanitizedFormula !== formula) {
      setFormError('Security warning: Formula contains invalid non-mathematical characters. Only numbers and +, -, *, /, (, ) are allowed.');
      return;
    }

    try {
      await onAddTakeoff({
        drawingRef,
        location,
        costCode,
        description: description || `Takeoff measurement for ${costCode}`,
        formula,
        unit,
      });

      // Clear form
      setLocation('');
      setFormula('');
      setDescription('');
    } catch (err: any) {
      setFormError('Failed to parse formula. Please check syntax (e.g. 10 * 3.4 * 0.5)');
    }
  };

  return (
    <div id="tender-view" className="space-y-6">
      {/* Sub Tabs */}
      <div className="flex border-b border-gray-150 bg-white p-2 rounded-xl gap-1">
        <button 
          id="tender-tab-takeoff"
          onClick={() => setActiveSubTab('TAKEOFF')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'TAKEOFF' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Ruler size={16} />
          {t('takeoff_workspace')}
        </button>
        <button 
          id="tender-tab-boq"
          onClick={() => setActiveSubTab('BOQ')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'BOQ' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <FileSpreadsheet size={16} />
          {t('boq_builder')}
        </button>
        <button 
          id="tender-tab-quotes"
          onClick={() => setActiveSubTab('QUOTES')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'QUOTES' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <Sparkles size={16} />
          {t('quotation_comparisons')}
        </button>
        <button 
          id="tender-tab-rfis"
          onClick={() => setActiveSubTab('RFIS')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'RFIS' ? 'bg-slate-850 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}
        >
          <HelpCircle size={16} />
          {t('rfis_clarifications')}
        </button>
      </div>

      {/* QUANTITY TAKEOFF WORKSPACE (Section 4A - Module 3) */}
      {activeSubTab === 'TAKEOFF' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* New Takeoff input panel */}
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs h-fit space-y-4">
            <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
              <Calculator size={16} className="text-blue-500" />
              {t('add_takeoff_measurement')}
            </h3>

            {formError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-100 flex items-start gap-1.5 leading-snug">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleTakeoffSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">{t('drawing_reference')}</label>
                <input
                  id="takeoff-form-drawing"
                  type="text"
                  value={drawingRef}
                  onChange={(e) => setDrawingRef(e.target.value)}
                  placeholder="e.g. CB-SCH-STR-DWG-002"
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">{t('location_description')}</label>
                <input
                  id="takeoff-form-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Ground Floor Columns Grid A-C"
                  className="w-full text-xs p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-semibold text-slate-500 block">{t('select_cost_code')}</label>
                  <select
                    id="takeoff-form-code"
                    value={costCode}
                    onChange={(e) => setCostCode(e.target.value)}
                    className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  >
                    {costCodes.filter(c => c.level === 3).map(cc => (
                      <option key={cc.id} value={cc.code}>{cc.code}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono font-semibold text-slate-500 block">{t('output_unit')}</label>
                  <select
                    id="takeoff-form-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  >
                    <option value="m3">m³ Concrete</option>
                    <option value="t">t Rebar</option>
                    <option value="m2">m² Partition</option>
                    <option value="m">m Piles</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">{t('takeoff_formula_label')}</label>
                <input
                  id="takeoff-form-formula"
                  type="text"
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  placeholder="e.g. 4 * 0.40 * 0.40 * 4.2"
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
                  required
                />
                <span className="text-[10px] text-slate-400 block italic leading-normal">
                  *Formulas are evaluated securely on the central cloud server. Format: (Qty * L * W * H)
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">Scope Remarks (Optional)</label>
                <textarea
                  id="takeoff-form-remarks"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional context or notes..."
                  className="w-full text-xs p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50 h-16 resize-none"
                />
              </div>

              <button
                id="takeoff-form-submit"
                type="submit"
                className="w-full py-2 bg-slate-850 hover:bg-slate-900 text-white text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1"
              >
                <Plus size={14} /> {t('add_takeoff_btn')}
              </button>
            </form>
          </div>

          {/* Active Takeoff Lines listing */}
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-gray-50 pb-3">
              <div>
                <h3 className="font-semibold text-slate-800 font-sans text-base">{t('takeoff_records_sheet')}</h3>
                <p className="text-xs text-slate-400 mt-1">{t('takeoff_summation_explainer')}</p>
              </div>
              <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full font-bold">
                {takeoffs.length} {t('takeoffs_logged')}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">{t('col_drawing_ref')}</th>
                    <th className="py-2.5 px-3">{t('col_location')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t('col_cost_code')}</th>
                    <th className="py-2.5 px-3">{t('col_formula')}</th>
                    <th className="py-2.5 px-3 text-right">{t('col_calculated_qty')}</th>
                    <th className="py-2.5 px-3 text-center">{t('col_action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs text-slate-600 font-mono">
                  {takeoffs.map(line => (
                    <tr key={line.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-semibold text-slate-700">{line.drawingRef}</td>
                      <td className="py-2.5 px-3 font-sans text-xs text-slate-500 font-medium truncate max-w-[150px]">
                        {line.location}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 font-semibold">{line.costCode}</td>
                      <td className="py-2.5 px-3 text-slate-400 font-medium">{line.formula}</td>
                      <td className="py-2.5 px-3 text-right text-slate-800 font-bold">{line.quantity} {line.unit}</td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          id={`del-takeoff-btn-${line.id}`}
                          onClick={() => {
                            if (confirm('Delete this takeoff record? The live BOQ will automatically recalculate.')) {
                              onDeleteTakeoff(line.id);
                            }
                          }}
                          className="p-1 hover:bg-rose-50 text-rose-500 rounded transition-colors"
                          title="Delete takeoff line"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {takeoffs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400 font-sans text-xs">
                        {t('no_takeoff_entered_yet')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* LIVE BOQ BUILDER WORKSPACE (Section 4A - Module 4) */}
      {activeSubTab === 'BOQ' && (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-150 pb-4 gap-4 bg-slate-50/40 p-4 rounded-lg">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-slate-800 text-white font-semibold font-mono px-2 py-0.5 rounded">V1.0 Baseline Locked</span>
                <span className="text-xs text-slate-400 font-mono">Drawing revision: CB-SCH-STR-DWG-002 Rev B</span>
              </div>
              <h2 className="text-lg font-semibold text-slate-800 font-sans mt-1">{t('boq_builder_revisions_manager')}</h2>
              <p className="text-xs text-slate-400 mt-1">{t('boq_builder_revisions_explainer')}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-mono">Tender Total Price:</span>
              <span className="text-xl font-bold font-mono text-emerald-600">
                {formatUSD(boqLines.reduce((sum, b) => sum + b.totalUSD, 0))}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto border border-gray-100 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-100 text-xs font-mono text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">{t('col_item_num')}</th>
                  <th className="py-3 px-4 font-semibold">{t('col_cost_code')}</th>
                  <th className="py-3 px-4">{t('col_description')}</th>
                  <th className="py-3 px-4">{t('col_unit')}</th>
                  <th className="py-3 px-4 text-right">{t('col_quantity')}</th>
                  <th className="py-3 px-4 text-right">{t('col_rate_usd')}</th>
                  <th className="py-3 px-4 text-right">{t('col_total_usd')}</th>
                  <th className="py-3 px-4 text-center">{t('col_action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-slate-600 font-sans">
                {boqLines.map(line => (
                  <tr key={line.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-800">{line.itemNumber}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-400">{line.costCode}</td>
                    <td className="py-3 px-4 max-w-[280px]">
                      <div>
                        <span className="font-medium text-slate-800 leading-normal block">{line.description}</span>
                        {line.remarks && <span className="text-[10px] font-mono text-slate-400 block mt-0.5">{line.remarks}</span>}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{line.unit}</td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-slate-700">{line.quantity.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-500">{formatUSD(line.rateUSD)}</td>
                    <td className="py-3 px-4 text-right font-semibold font-mono text-slate-800">{formatUSD(line.totalUSD)}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        id={`edit-boq-rate-${line.id}`}
                        onClick={async () => {
                          const val = prompt(`Change Unit Rate (USD) for BOQ line ${line.itemNumber}?`, String(line.rateUSD));
                          if (val && !isNaN(Number(val))) {
                            await onUpdateBOQRate(line.id, Number(val));
                          }
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-0.5 mx-auto"
                      >
                        <Edit2 size={11} /> {t('btn_edit_rate')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RFQ & SUBCONTRACTOR QUOTATION COMPARISONS (Section 4A - Module 5) */}
      {activeSubTab === 'QUOTES' && (
        <div className="space-y-6">
          {quotations.map(qc => (
            <div key={qc.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
              <div className="flex justify-between items-start border-b border-gray-50 pb-3">
                <div>
                  <span className="text-xs font-mono text-slate-400 block uppercase tracking-wider">PROCUREMENT COMPARISON PACKAGE</span>
                  <h3 className="font-semibold text-slate-800 font-sans text-base mt-0.5">{qc.packageName}</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">Required Quantity: {qc.requiredQuantity.toLocaleString()} {qc.unit} • WBS: {qc.costCode}</p>
                </div>
                <span className="text-xs font-mono bg-emerald-50 text-emerald-700 px-2.5 py-0.5 border border-emerald-100 rounded-full font-bold">
                  3-Quotes Compliant
                </span>
              </div>

              {/* Quotes Comparison Grid (The Side-by-Side minimum 3 quotes rule!) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {qc.quotes.map((q, idx) => (
                  <div 
                    key={idx} 
                    className={`p-4 rounded-xl border relative flex flex-col justify-between ${
                      q.isLowest && q.isTechnicalPassed 
                        ? 'bg-emerald-50/20 border-emerald-200' 
                        : !q.isTechnicalPassed 
                        ? 'bg-rose-50/10 border-rose-100' 
                        : 'bg-slate-50/20 border-slate-100'
                    }`}
                  >
                    {q.isLowest && q.isTechnicalPassed && (
                      <span className="absolute top-3 right-3 text-[10px] font-mono font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                        <Check size={10} /> Lowest Compliant
                      </span>
                    )}

                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block uppercase font-semibold">Bidder #{idx + 1}</span>
                      <h4 className="font-semibold text-slate-800 text-sm mt-1">{q.supplierName}</h4>
                      
                      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100">
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 block">Unit Rate:</span>
                          <span className="text-xs font-mono font-bold text-slate-700">{formatUSD(q.unitRateUSD)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 block">Total Bid:</span>
                          <span className="text-xs font-mono font-bold text-slate-800">{formatUSD(q.totalUSD)}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 mt-3 leading-normal">{q.remarks}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-400">Validity: {q.validity}</span>
                      <span className={`font-semibold ${q.isTechnicalPassed ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {q.isTechnicalPassed ? 'Technical Approved' : 'Technical Reject'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Selected Recommendation Memo */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start gap-3">
                <ThumbsUp size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-semibold text-slate-800 block">Procurement Officer Recommendation Note:</span>
                  <p className="text-slate-600 leading-relaxed italic">"{qc.selectionJustification}"</p>
                  <span className="text-[10px] font-mono text-slate-400 block pt-1 font-semibold">Approved Sign-Off: Sopheap Vong (QS Manager) on 2026-03-24</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* RFIS AND CLARIFICATION SYSTEM */}
      {activeSubTab === 'RFIS' && (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 font-sans">{t('rfis_clarifications')}</h2>
            <p className="text-xs text-slate-400 mt-1">{t('rfis_clarifications_explainer')}</p>
          </div>

          <div className="space-y-4">
            {rfis.map(rfi => (
              <div key={rfi.id} className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 relative space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-mono text-slate-400 font-semibold">{rfi.rfiNumber}</span>
                    <h4 className="font-semibold text-slate-800 text-sm mt-0.5">{rfi.subject}</h4>
                  </div>
                  <span className={`px-2 py-0.5 text-xs font-mono font-medium rounded ${
                    rfi.status === 'CLOSED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                    rfi.status === 'ANSWERED' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                    'bg-amber-50 text-amber-700 border border-amber-100'
                  }`}>
                    {rfi.status}
                  </span>
                </div>

                <div className="text-xs text-slate-600 bg-white p-3 rounded border border-slate-100 leading-relaxed">
                  <span className="font-mono text-[10px] font-bold text-slate-400 block mb-1">RFI QUESTION:</span>
                  {rfi.question}
                  {rfi.drawingRef && <span className="text-[10px] font-mono text-slate-400 block mt-2">Drawing Schedule ref: {rfi.drawingRef}</span>}
                </div>

                {rfi.answer ? (
                  <div className="text-xs text-slate-700 bg-emerald-50/20 p-3 rounded border border-emerald-50 leading-relaxed">
                    <span className="font-mono text-[10px] font-bold text-emerald-600 block mb-1">OFFICIAL RESOLVED ANSWER:</span>
                    {rfi.answer}
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-3 pt-2 border-t border-emerald-50/50">
                      <span>Answered by: {rfi.answeredBy}</span>
                      <span>Date: {rfi.answeredAt}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 italic">No formal consultant answer posted yet. Assigned to {rfi.assignedTo}.</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
