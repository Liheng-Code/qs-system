import React, { useState } from 'react';
import { 
  FolderTree, Wrench, Hammer, HardHat, TrendingUp, 
  Settings, RefreshCw, Layers, Sliders, ChevronRight, Plus
} from 'lucide-react';
import { 
  CostCode, MaterialRate, LaborRate, ProductivityNorm, 
  EquipmentRate, RateBuildUp, Supplier, Company 
} from '../types';

interface LibraryViewProps {
  company: Company;
  costCodes: CostCode[];
  materials: MaterialRate[];
  laborRates: LaborRate[];
  productivityNorms: ProductivityNorm[];
  equipmentRates: EquipmentRate[];
  rateBuildUps: RateBuildUp[];
  suppliers: Supplier[];
  onUpdateMaterialPrice: (id: string, price: number) => Promise<void>;
  onUpdateLaborRate: (id: string, rate: number) => Promise<void>;
  t: (key: string) => string;
}

export default function LibraryView({
  company,
  costCodes,
  materials,
  laborRates,
  productivityNorms,
  equipmentRates,
  rateBuildUps,
  suppliers,
  onUpdateMaterialPrice,
  onUpdateLaborRate,
  t,
}: LibraryViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'WBS' | 'MATERIALS' | 'LABOR_PROD' | 'RATE_BUILDUPS'>('RATE_BUILDUPS');
  
  // Selected Rate Build-up for detail view
  const [selectedRateId, setSelectedRateId] = useState<string>(rateBuildUps[0]?.id || '');
  const activeRate = rateBuildUps.find(r => r.id === selectedRateId);

  // Price Sensitivity state
  const [sensitivityPercent, setSensitivityPercent] = useState<number>(0); // slider range e.g. -30% to +30%
  const [selectedSensitivityMatId, setSelectedSensitivityMatId] = useState<string>(materials[2]?.id || ''); // SD400 rebar default

  // Find active sensitivity material
  const sensMaterial = materials.find(m => m.id === selectedSensitivityMatId);

  // Format Currency helpers
  const formatUSD = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(val);
  };

  const handlePriceUpdateSlider = async (matId: string, basePrice: number, percentChange: number) => {
    const adjustedPrice = Number((basePrice * (1 + percentChange / 100)).toFixed(2));
    await onUpdateMaterialPrice(matId, adjustedPrice);
  };

  return (
    <div id="library-view" className="space-y-6">
      {/* Tab bar */}
      <div className="flex border-b border-gray-150 bg-white p-2 rounded-xl gap-1">
        <button 
          id="lib-tab-buildups"
          onClick={() => setActiveSubTab('RATE_BUILDUPS')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'RATE_BUILDUPS' ? 'bg-[#13151A] text-orange-500 font-semibold border border-orange-500/30 shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
        >
          <Sliders size={16} />
          {t('lib_rate_analysis')}
        </button>
        <button 
          id="lib-tab-wbs"
          onClick={() => setActiveSubTab('WBS')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'WBS' ? 'bg-[#13151A] text-orange-500 font-semibold border border-orange-500/30 shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
        >
          <FolderTree size={16} />
          {t('lib_cost_codes')}
        </button>
        <button 
          id="lib-tab-materials"
          onClick={() => setActiveSubTab('MATERIALS')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'MATERIALS' ? 'bg-[#13151A] text-orange-500 font-semibold border border-orange-500/30 shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
        >
          <Hammer size={16} />
          {t('lib_materials_prices')}
        </button>
        <button 
          id="lib-tab-labor"
          onClick={() => setActiveSubTab('LABOR_PROD')}
          className={`flex-1 py-2 text-center text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeSubTab === 'LABOR_PROD' ? 'bg-[#13151A] text-orange-500 font-semibold border border-orange-500/30 shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
        >
          <HardHat size={16} />
          {t('lib_labor_productivity')}
        </button>
      </div>

      {/* RENDER RATE BUILD-UPS TAB (Section 6) */}
      {activeSubTab === 'RATE_BUILDUPS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* List of rate structures */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
              <h3 className="font-semibold text-slate-800 font-sans text-sm mb-3 uppercase tracking-wider text-slate-400 font-mono">
                {t('unit_rates_dictionary')}
              </h3>
              <div className="space-y-2">
                {rateBuildUps.map(rb => (
                  <button
                    key={rb.id}
                    id={`rb-list-btn-${rb.id}`}
                    onClick={() => setSelectedRateId(rb.id)}
                    className={`w-full p-3 rounded-lg text-left transition-all border cursor-pointer ${
                      selectedRateId === rb.id 
                        ? 'bg-[#13151A] text-[#ffffff] border-orange-500/40 shadow-sm' 
                        : 'bg-slate-50 text-slate-700 border-slate-100 hover:bg-slate-100/50'
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs font-mono mb-1">
                      <span className={selectedRateId === rb.id ? 'text-slate-300' : 'text-slate-500'}>{rb.costCode}</span>
                      <span className="font-semibold">{rb.outputUnit}</span>
                    </div>
                    <span className="text-sm font-semibold block truncate">{rb.itemName}</span>
                    <span className={`text-sm font-mono block mt-1 font-semibold ${selectedRateId === rb.id ? 'text-emerald-300' : 'text-slate-800'}`}>
                      {formatUSD(rb.finalRateUSD)} / {rb.outputUnit}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Sensitivity Panel (Dynamic math engine!) */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-slate-800">
                <TrendingUp size={18} className="text-emerald-500 animate-pulse" />
                <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider font-mono">
                  {t('price_sensitivity_analysis')}
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                {t('sensitivity_explainer')}
              </p>

              {/* Selector */}
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-slate-500 block">{t('select_key_material')}</label>
                <select
                  id="sensitivity-mat-select"
                  value={selectedSensitivityMatId}
                  onChange={(e) => {
                    setSelectedSensitivityMatId(e.target.value);
                    setSensitivityPercent(0);
                  }}
                  className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-800 bg-slate-50"
                >
                  {materials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                  ))}
                </select>
              </div>

              {/* Slider */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs font-mono font-semibold">
                  <span className="text-slate-600">{t('simulated_price_skew')}</span>
                  <span className={sensitivityPercent > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                    {sensitivityPercent > 0 ? `+${sensitivityPercent}%` : `${sensitivityPercent}%`}
                  </span>
                </div>
                <input
                  id="sensitivity-percent-slider"
                  type="range"
                  min="-30"
                  max="30"
                  step="5"
                  value={sensitivityPercent}
                  onChange={async (e) => {
                    const p = Number(e.target.value);
                    setSensitivityPercent(p);
                    if (sensMaterial) {
                      await handlePriceUpdateSlider(selectedSensitivityMatId, sensMaterial.basePriceUSD, p);
                    }
                  }}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>-30%</span>
                  <span>0% (Baseline)</span>
                  <span>+30%</span>
                </div>
              </div>

              {/* Live Impact Feedback card */}
              {sensMaterial && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs space-y-1">
                  <span className="text-slate-400 block font-mono font-semibold uppercase text-[9px]">{t('impact_projection')}</span>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-600">{t('material_price_adjusted')}:</span>
                    <span className="font-semibold text-slate-800">
                      {formatUSD(sensMaterial.basePriceUSD)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal mt-1 italic">
                    *Changing this slider dynamically propagates down to all dependent unit rates in real-time.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Detailed Parametric rate calculator build-up (Section 6) */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-6">
            {activeRate ? (
              <>
                {/* Rate Header */}
                <div className="flex justify-between items-start border-b border-gray-100 pb-5">
                  <div>
                    <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block">WBS COST CODE {activeRate.costCode}</span>
                    <h2 className="text-lg font-semibold text-slate-800 mt-1 font-sans">{activeRate.itemName}</h2>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold font-mono text-slate-900 block">{formatUSD(activeRate.finalRateUSD)}</span>
                    <span className="text-xs text-slate-400 font-mono">per {activeRate.outputUnit} total build-up</span>
                  </div>
                </div>

                {/* Sub components list */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider text-slate-400 font-mono">
                    {t('rate_components_recipe')}
                  </h3>

                  <div className="overflow-hidden border border-gray-100 rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-gray-100 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                          <th className="py-2 px-3">{t('col_component')}</th>
                          <th className="py-2 px-3">{t('col_component_type')}</th>
                          <th className="py-2 px-3 text-right">{t('col_quantity')}</th>
                          <th className="py-2 px-3 text-right">{t('col_unit_price')}</th>
                          <th className="py-2 px-3 text-right">{t('col_wastage')}</th>
                          <th className="py-2 px-3 text-right">{t('col_total_cost')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs text-slate-600 font-mono">
                        {activeRate.components.map(comp => (
                          <tr key={comp.id} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3">
                              <div>
                                <span className="font-medium text-slate-800 block">{comp.name}</span>
                                <span className="text-[10px] text-slate-400 font-semibold">{comp.unit} lookup</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                                comp.type === 'MATERIAL' ? 'bg-amber-50 text-amber-700' :
                                comp.type === 'LABOR' ? 'bg-blue-50 text-blue-700' :
                                'bg-indigo-50 text-indigo-700'
                              }`}>
                                {comp.type}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">{comp.quantity}</td>
                            <td className="py-2.5 px-3 text-right">{formatUSD(comp.rateUSD)}</td>
                            <td className="py-2.5 px-3 text-right text-slate-400">{comp.wastePercent ? `+${comp.wastePercent}%` : '—'}</td>
                            <td className="py-2.5 px-3 text-right font-semibold text-slate-800">{formatUSD(comp.totalUSD)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Markups & Margins sliders */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
                  <h4 className="font-semibold text-slate-800 text-xs uppercase tracking-wider font-mono text-slate-400">
                    {t('parametric_markup_tolerances')}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-3 rounded-lg border border-slate-100 space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-500">Overhead %</span>
                        <span className="text-slate-800">{activeRate.overheadPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden mt-1">
                        <div className="bg-[#13151A] h-full" style={{ width: `${activeRate.overheadPercent * 5}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-100 space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-500">Target Profit %</span>
                        <span className="text-emerald-600">{activeRate.profitPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden mt-1">
                        <div className="bg-emerald-500 h-full" style={{ width: `${activeRate.profitPercent * 5}%` }}></div>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-100 space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-500">Risk Contingency %</span>
                        <span className="text-amber-600">{activeRate.riskPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden mt-1">
                        <div className="bg-amber-500 h-full" style={{ width: `${activeRate.riskPercent * 5}%` }}></div>
                      </div>
                    </div>
                  </div>

                  {/* Pricing math breakdown info */}
                  <div className="flex justify-between text-xs text-slate-500 pt-1 border-t border-slate-200">
                    <span>Prime Production Cost (material + labor + equipment)</span>
                    <span className="font-semibold text-slate-800 font-mono">{formatUSD(activeRate.primeCostUSD)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Including Waste allowance</span>
                    <span className="font-semibold text-slate-600 font-mono">{formatUSD(activeRate.wasteAllowanceUSD)}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-20 text-slate-400 font-mono">No rate model selected</div>
            )}
          </div>
        </div>
      )}

      {/* RENDER MASTER COST CODE TREE TAB (Section 5) */}
      {activeSubTab === 'WBS' && (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 font-sans">{t('hierarchical_wbs_dictionary')}</h2>
            <p className="text-xs text-slate-400 mt-1">{t('hierarchical_wbs_explainer')}</p>
          </div>

          <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-100">
            {(() => {
              // Recursive function to render WBS nodes of any depth
              const renderWbsNode = (node: CostCode, depth: number = 0): React.ReactNode => {
                const children = costCodes.filter(c => c.parentCode === node.code);
                
                // Determine level styling for badges
                const getBadgeStyle = (lvl: number) => {
                  switch (lvl) {
                    case 1: return 'bg-[#13151A] text-white font-bold';
                    case 2: return 'bg-slate-500 text-white font-bold';
                    case 3: return 'bg-orange-500 text-white font-bold';
                    case 4: return 'bg-slate-300 text-slate-800 font-bold';
                    default: return 'bg-slate-200 text-slate-600 font-medium';
                  }
                };

                return (
                  <div key={node.id} className={depth === 0 ? 'p-4 bg-slate-50/30 space-y-2' : 'pt-2 space-y-1'}>
                    <div className="flex items-center gap-2">
                      <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded ${getBadgeStyle(node.level)}`}>L{node.level}</span>
                      <span className="text-xs font-mono font-bold text-slate-500">{node.code}</span>
                      <span className="text-xs font-semibold text-slate-800">{node.name}</span>
                      {node.description && (
                        <span className="text-[10px] text-slate-400 font-mono italic">({node.description})</span>
                      )}
                    </div>

                    {children.length > 0 && (
                      <div className="pl-6 border-l border-dashed border-slate-200 ml-2 space-y-1 mt-1">
                        {children.map(child => renderWbsNode(child, depth + 1))}
                      </div>
                    )}
                  </div>
                );
              };

              const rootCodes = costCodes.filter(c => c.level === 1 || !c.parentCode);
              
              if (rootCodes.length === 0) {
                return <div className="p-4 text-center text-xs text-slate-400">No cost codes registered.</div>;
              }

              return rootCodes.map(root => renderWbsNode(root));
            })()}
          </div>
        </div>
      )}

      {/* RENDER MASTER MATERIALS RATE DICTIONARY TAB */}
      {activeSubTab === 'MATERIALS' && (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-800 font-sans">{t('materials_rates_database')}</h2>
              <p className="text-xs text-slate-400 mt-1">{t('material_price_auditability_explainer')}</p>
            </div>
          </div>

          <div className="overflow-x-auto border border-gray-100 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-100 text-xs font-mono text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">{t('col_material_specification')}</th>
                  <th className="py-3 px-4">{t('col_unit')}</th>
                  <th className="py-3 px-4 text-right">{t('col_base_price')}</th>
                  <th className="py-3 px-4">{t('col_primary_supplier')}</th>
                  <th className="py-3 px-4">{t('col_quotation_validity')}</th>
                  <th className="py-3 px-4 text-center">{t('col_action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-slate-600 font-sans">
                {materials.map(mat => {
                  const supplier = suppliers.find(s => s.id === mat.supplierId);
                  
                  return (
                    <tr key={mat.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-semibold text-slate-800 block">{mat.name}</span>
                          <span className="text-xs text-slate-400 block mt-0.5">{mat.specification}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs">{mat.unit}</td>
                      <td className="py-3.5 px-4 text-right font-semibold font-mono text-slate-800">
                        {formatUSD(mat.basePriceUSD)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-xs font-medium text-slate-700">{supplier ? supplier.name : 'Unknown'}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-500">
                        Until {mat.validUntil}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button 
                          id={`edit-mat-btn-${mat.id}`}
                          onClick={async () => {
                            const newPriceStr = prompt(`Update Base price for: ${mat.name} (Current: ${mat.basePriceUSD} USD)`, String(mat.basePriceUSD));
                            if (newPriceStr && !isNaN(Number(newPriceStr))) {
                              await onUpdateMaterialPrice(mat.id, Number(newPriceStr));
                            }
                          }}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                        >
                          {t('btn_edit_price')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RENDER LABOR RATES & PRODUCTIVITY NORMS TAB */}
      {activeSubTab === 'LABOR_PROD' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
            <div>
              <h3 className="font-semibold text-slate-800 font-sans text-base">{t('standard_crew_labor_rates')}</h3>
              <p className="text-xs text-slate-400 mt-1">{t('crew_rates_explainer')}</p>
            </div>

            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-xs font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">{t('col_trade_classification')}</th>
                    <th className="py-2.5 px-3 text-right">{t('col_day_rate')}</th>
                    <th className="py-2.5 px-3 text-right">{t('col_hourly_rate')}</th>
                    <th className="py-2.5 px-3 text-center">{t('col_action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs text-slate-600 font-mono">
                  {laborRates.map(lab => (
                    <tr key={lab.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3 font-semibold text-slate-700">{lab.trade}</td>
                      <td className="py-3 px-3 text-right text-slate-800 font-semibold">{formatUSD(lab.dayRateUSD)}</td>
                      <td className="py-3 px-3 text-right text-slate-400">{formatUSD(lab.hourlyRateUSD)}/hr</td>
                      <td className="py-3 px-3 text-center">
                        <button
                          id={`edit-lab-btn-${lab.id}`}
                          onClick={async () => {
                            const newR = prompt(`Enter new Day Rate (USD) for ${lab.trade}:`, String(lab.dayRateUSD));
                            if (newR && !isNaN(Number(newR))) {
                              await onUpdateLaborRate(lab.id, Number(newR));
                            }
                          }}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 font-sans"
                        >
                          {t('btn_edit_rate')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-4">
            <div>
              <h3 className="font-semibold text-slate-800 font-sans text-base">{t('labor_productivity_benchmarks')}</h3>
              <p className="text-xs text-slate-400 mt-1">{t('productivity_benchmarks_explainer')}</p>
            </div>

            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-xs font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">{t('col_activity_description')}</th>
                    <th className="py-2.5 px-3">{t('col_trade')}</th>
                    <th className="py-2.5 px-3 text-right">{t('col_daily_output')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs text-slate-600 font-mono">
                  {productivityNorms.map(prod => (
                    <tr key={prod.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3">
                        <span className="font-medium text-slate-700 block">{prod.activityName}</span>
                        <span className="text-[10px] text-slate-400 font-bold block mt-0.5">{prod.activityCode}</span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">{prod.trade}</td>
                      <td className="py-3 px-3 text-right text-emerald-600 font-semibold">{prod.outputPerDay} {prod.unit} / day</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
