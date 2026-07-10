import React, { useState } from 'react';
import { 
  FileText, Shield, Sparkles, Folder, Download, Eye, AlertCircle, Clock 
} from 'lucide-react';
import { Project, Drawing } from '../types';

interface DocumentViewProps {
  project: Project;
  drawings: Drawing[];
  t: (key: string) => string;
}

export default function DocumentView({
  project,
  drawings,
  t,
}: DocumentViewProps) {
  const [activeDiscipline, setActiveDiscipline] = useState<'ALL' | 'STRUCTURAL' | 'ARCHITECTURAL' | 'MEP'>('ALL');

  // Filter drawings by discipline
  const filteredDrawings = activeDiscipline === 'ALL' 
    ? drawings 
    : drawings.filter(d => d.discipline === activeDiscipline);

  return (
    <div id="document-view" className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-150 pb-4 gap-4 bg-slate-50 p-4 rounded-lg">
        <div>
          <span className="text-xs bg-slate-800 text-white font-semibold font-mono px-2 py-0.5 rounded">Supabase Storage Secure Vault</span>
          <h2 className="text-lg font-semibold text-slate-800 mt-1 font-sans">{t('drawing_register_revisions_control')}</h2>
          <p className="text-xs text-slate-400 mt-1">{t('drawings_register_explainer')}</p>
        </div>
        
        {/* Discipline Filters */}
        <div className="flex flex-wrap gap-1 bg-white p-1 rounded-lg border border-gray-100 text-xs">
          {['ALL', 'STRUCTURAL', 'ARCHITECTURAL', 'MEP'].map((d: any) => (
            <button
              key={d}
              id={`discipline-filter-${d}`}
              onClick={() => setActiveDiscipline(d)}
              className={`px-3 py-1.5 font-medium rounded-md transition-all ${activeDiscipline === d ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Drawing register revision-controlled list */}
      <div className="space-y-4">
        {filteredDrawings.map(dwg => (
          <div key={dwg.id} className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <span className="text-xs font-mono font-bold text-slate-400">{dwg.drawingNumber}</span>
                <h4 className="font-semibold text-slate-800 text-sm mt-0.5">{dwg.title}</h4>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 uppercase mt-1">
                  Discipline: <strong>{dwg.discipline}</strong> • Current Revision: <strong className="text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">{dwg.currentRevision}</strong>
                </span>
              </div>
              
              <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded font-bold uppercase">
                Construction Released
              </span>
            </div>

            {/* Individual Revisions Log */}
            <div className="bg-white rounded-lg border border-slate-100 divide-y divide-slate-50 text-xs font-mono">
              {dwg.revisions.map(rev => (
                <div key={rev.id} className="p-2.5 flex justify-between items-center hover:bg-slate-50/20">
                  <div className="flex items-center gap-2">
                    <span className="font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">Rev {rev.revisionName}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                      rev.status === 'CONSTRUCTION' ? 'bg-emerald-50 text-emerald-700' :
                      rev.status === 'TENDER' ? 'bg-blue-50 text-blue-700' :
                      'bg-slate-100 text-slate-400 line-through'
                    }`}>
                      {rev.status}
                    </span>
                    <span className="text-slate-400 text-[10px]">Issued by: {rev.issuedBy}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-slate-400">
                    <span>Date: {rev.issueDate}</span>
                    <a 
                      href="#" 
                      onClick={(e) => { e.preventDefault(); alert(`Simulated secure download of ${dwg.drawingNumber}_Rev${rev.revisionName}.pdf`); }}
                      className="text-blue-600 hover:text-blue-800 flex items-center gap-0.5 font-semibold text-xs font-sans"
                    >
                      <Download size={12} /> {t('btn_download')}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {filteredDrawings.length === 0 && (
          <div className="text-center py-12 text-slate-400 text-sm font-mono">
            No drawings registered under this category
          </div>
        )}
      </div>

      {/* Drawing register transmittal logs explanation */}
      <div className="bg-amber-50/10 p-4 rounded-xl border border-amber-100/50 flex items-start gap-3 text-xs leading-normal">
        <AlertCircle size={18} className="text-amber-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-slate-800">Transmittal & Revision Rule Warning:</span>
          <p className="text-slate-600 leading-relaxed">
            Superseeded drawing records are preserved for historic audits (marked as superseded) but blocked from construction field takeoffs. All surveyors must synchronize their offline Excel templates immediately upon drawing revisions release to prevent pricing disputes.
          </p>
        </div>
      </div>
    </div>
  );
}
