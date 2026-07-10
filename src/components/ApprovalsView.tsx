import React from 'react';
import { 
  FileCheck, ShieldAlert, CheckSquare, Clock, UserCheck, 
  HelpCircle, ChevronRight, Check, X 
} from 'lucide-react';
import { Project, InterimClaim, VariationOrder, User } from '../types';

interface ApprovalsViewProps {
  project: Project;
  claims: InterimClaim[];
  variations: VariationOrder[];
  currentUser: User;
  onExecuteApproval: (targetId: string, targetType: string, isApprove: boolean, comments: string) => Promise<void>;
  t: (key: string) => string;
}

export default function ApprovalsView({
  project,
  claims,
  variations,
  currentUser,
  onExecuteApproval,
  t,
}: ApprovalsViewProps) {
  const formatUSD = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  };

  // Filter pending items
  const pendingClaims = claims.filter(c => c.projectId === project.id && c.status === 'SUBMITTED');
  const pendingVariations = variations.filter(v => v.projectId === project.id && v.status === 'SUBMITTED');

  const handleAction = async (targetId: string, targetType: string, isApprove: boolean) => {
    const actionStr = isApprove ? 'APPROVE' : 'REJECT';
    const comments = prompt(`Enter optional review comments for this ${actionStr}:`, `Validated and ${isApprove ? 'approved' : 'rejected'} under authorized authority limit.`);
    if (comments !== null) {
      await onExecuteApproval(targetId, targetType, isApprove, comments);
      alert('Approval sign-off executed and recorded in the audit trail!');
    }
  };

  return (
    <div id="approvals-view" className="space-y-6">
      {/* Authority limit matrix (Section 8) */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 font-sans">{t('approval_workflows_authority_matrix')}</h2>
          <p className="text-xs text-slate-400 mt-1">{t('segregation_of_duties_explainer')}</p>
        </div>

        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-100 text-slate-400 uppercase font-bold tracking-wider">
                <th className="py-2.5 px-3">Workflow Module</th>
                <th className="py-2.5 px-3">Step 1 (Preparer)</th>
                <th className="py-2.5 px-3">Step 2 (Reviewer)</th>
                <th className="py-2.5 px-3">Step 3 (Final Sign-off)</th>
                <th className="py-2.5 px-3">Limit Threshold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-slate-600">
              <tr>
                <td className="py-3 px-3 font-semibold font-sans text-slate-700">Tender Pricing</td>
                <td>Estimator</td>
                <td>QS Manager</td>
                <td>Director</td>
                <td>All Tender Submissions</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold font-sans text-slate-700">BOQ Release</td>
                <td>Senior QS / QS</td>
                <td>QS Manager</td>
                <td>—</td>
                <td>Lock Baseline</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold font-sans text-slate-700">Variation Orders (VOs)</td>
                <td>Surveyor / QS</td>
                <td>QS Manager</td>
                <td>PM / Director</td>
                <td>PM &lt; $10k; Director &gt; $10k</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold font-sans text-slate-700">Interim Payment Claims</td>
                <td>QS (Takeoff Sums)</td>
                <td>QS Manager</td>
                <td>Finance (Release)</td>
                <td>Period claim certification</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold font-sans text-slate-700">Materials Price Alteration</td>
                <td>Procurement</td>
                <td>QS Manager</td>
                <td>—</td>
                <td>Master Library update</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Active Workflow reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Interim Claims */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="font-semibold text-slate-800 font-sans text-base flex items-center gap-1.5 border-b border-slate-50 pb-2">
            <CheckSquare size={18} className="text-blue-500" />
            {t('claims_pending_certification')}
          </h3>

          <div className="space-y-4">
            {pendingClaims.map(clm => (
              <div key={clm.id} className="p-4 bg-blue-50/20 border border-blue-100 rounded-xl space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs bg-blue-500 text-white font-bold font-mono px-2 py-0.5 rounded">CLAIM #{clm.claimNumber}</span>
                    <span className="text-xs text-slate-400 font-mono block mt-1">Due Ending: {clm.periodEnding}</span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-sm font-bold text-slate-800 block">{formatUSD(clm.netClaimUSD)}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Gross: {formatUSD(clm.totalValueUSD)}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    id={`approve-claim-${clm.id}`}
                    onClick={() => handleAction(clm.id, 'PAYMENT_CLAIM', true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded transition-all flex items-center gap-0.5"
                  >
                    <Check size={12} /> Approve Claim
                  </button>
                  <button
                    id={`reject-claim-${clm.id}`}
                    onClick={() => handleAction(clm.id, 'PAYMENT_CLAIM', false)}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded transition-all flex items-center gap-0.5"
                  >
                    <X size={12} /> Reject Claim
                  </button>
                </div>
              </div>
            ))}
            {pendingClaims.length === 0 && (
              <div className="text-center py-10 text-xs font-mono text-slate-400">
                No active progress claims awaiting review.
              </div>
            )}
          </div>
        </div>

        {/* Pending Variations */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="font-semibold text-slate-800 font-sans text-base flex items-center gap-1.5 border-b border-slate-50 pb-2">
            <CheckSquare size={18} className="text-amber-500" />
            {t('vos_pending_authorization')}
          </h3>

          <div className="space-y-4">
            {pendingVariations.map(vo => (
              <div key={vo.id} className="p-4 bg-amber-50/20 border border-amber-100 rounded-xl space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs bg-amber-500 text-white font-bold font-mono px-2 py-0.5 rounded">{vo.voNumber}</span>
                    <h4 className="font-semibold text-slate-800 text-sm mt-1">{vo.title}</h4>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-sm font-bold text-slate-800 block">{formatUSD(vo.costImpactUSD)}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Delay: {vo.timeImpactDays} days</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    id={`approve-vo-${vo.id}`}
                    onClick={() => handleAction(vo.id, 'VARIATION_ORDER', true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded transition-all flex items-center gap-0.5"
                  >
                    <Check size={12} /> Approve VO
                  </button>
                  <button
                    id={`reject-vo-${vo.id}`}
                    onClick={() => handleAction(vo.id, 'VARIATION_ORDER', false)}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded transition-all flex items-center gap-0.5"
                  >
                    <X size={12} /> Reject VO
                  </button>
                </div>
              </div>
            ))}
            {pendingVariations.length === 0 && (
              <div className="text-center py-10 text-xs font-mono text-slate-400">
                No active Variation Orders awaiting review.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
