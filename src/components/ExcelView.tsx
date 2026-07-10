import React, { useState } from 'react';
import { 
  FileSpreadsheet, ArrowDownCircle, ArrowUpCircle, Info, RefreshCw, 
  CheckCircle2, XCircle, AlertCircle, PlayCircle, Download
} from 'lucide-react';
import { Project, Company } from '../types';

interface ExcelViewProps {
  company: Company;
  project: Project;
  onUploadExcelTakeoff: (templateVersion: string, rows: any[]) => Promise<any>;
  t: (key: string) => string;
}

export default function ExcelView({
  company,
  project,
  onUploadExcelTakeoff,
  t,
}: ExcelViewProps) {
  // Spreadsheet staging data (initially filled with realistic sample takeoff records)
  const [templateVersion, setTemplateVersion] = useState('QS-V1.4');
  const [spreadsheetRows, setSpreadsheetRows] = useState<any[]>([
    { drawingRef: 'CB-SCH-STR-DWG-002', location: '1st Floor Columns Grid A1-A3', costCode: '03-CONC-COL', description: 'G35 Columns pour', formula: '3 * 0.40 * 0.40 * 3.8', unit: 'm3' },
    { drawingRef: 'CB-SCH-STR-DWG-002', location: '1st Floor Columns Grid B1-B3', costCode: '03-CONC-COL', description: 'G35 columns pour', formula: '3 * 0.50 * 0.50 * 3.8', unit: 'm3' },
    { drawingRef: 'CB-SCH-STR-DWG-003', location: '1st Floor Suspended Beams', costCode: '03-CONC-BEAM', description: 'G30 Beams structure', formula: '14 * 0.3 * 0.6 * 8.2', unit: 'm3' },
  ]);

  // Validation Report state from backend
  const [isValidating, setIsValidating] = useState(false);
  const [validationReport, setValidationReport] = useState<any>(null);

  // Load Presets
  const loadValidPreset = () => {
    setTemplateVersion('QS-V1.4');
    setSpreadsheetRows([
      { drawingRef: 'CB-SCH-STR-DWG-002', location: '2nd Floor Columns Grid A1-A3', costCode: '03-CONC-COL', description: 'Columns G35 pour', formula: '3 * 0.4 * 0.4 * 3.8', unit: 'm3' },
      { drawingRef: 'CB-SCH-STR-DWG-002', location: '2nd Floor Columns Grid B1-B3', costCode: '03-CONC-COL', description: 'Columns G35 pour', formula: '3 * 0.5 * 0.5 * 3.8', unit: 'm3' },
      { drawingRef: 'CB-SCH-ARC-DWG-101', location: 'Ground Floor Prep Rooms', costCode: '04-WALL-100', description: '100mm wet blockwork partition', formula: '(2 * 4.2 * 3.2) - (1.2 * 2.1)', unit: 'm2' },
    ]);
    setValidationReport(null);
  };

  const loadCorruptPreset = () => {
    setTemplateVersion('QS-V1.4');
    setSpreadsheetRows([
      { drawingRef: 'CB-SCH-STR-DWG-002', location: 'Corrupted Columns Grid C', costCode: '03-INVALID-WBS-CODE', description: 'This WBS code does not exist in master library', formula: '4 * 0.50 * 0.50 * 4.2', unit: 'm3' },
      { drawingRef: '', location: 'Missing drawing details', costCode: '03-CONC-COL', description: 'Missing drawing ref should reject', formula: '3 * 0.4 * 0.4 * 3.8', unit: 'm3' },
      { drawingRef: 'CB-SCH-STR-DWG-003', location: 'Bad formula syntax', costCode: '03-CONC-BEAM', description: 'Incomplete formula should fail math parse', formula: '12 * 0.4 * (incomplete text)', unit: 'm3' },
    ]);
    setValidationReport(null);
  };

  const loadOutdatedPreset = () => {
    setTemplateVersion('QS-V1.0-2024'); // outdated version
    setSpreadsheetRows([
      { drawingRef: 'CB-SCH-STR-DWG-002', location: 'Ground floor columns', costCode: '03-CONC-COL', description: 'Outdated template test', formula: '4 * 0.5 * 0.5 * 4.2', unit: 'm3' },
    ]);
    setValidationReport(null);
  };

  const handleStagingUpload = async () => {
    setIsValidating(true);
    try {
      const res = await onUploadExcelTakeoff(templateVersion, spreadsheetRows);
      setValidationReport(res);
    } catch (err) {
      alert('Network transmission error communicating with staging validator.');
    } finally {
      setIsValidating(false);
    }
  };

  // Helper to handle cell text edits in the simulated spreadsheet
  const handleCellEdit = (index: number, field: string, value: string) => {
    const updated = [...spreadsheetRows];
    updated[index][field] = value;
    setSpreadsheetRows(updated);
  };

  return (
    <div id="excel-view" className="space-y-6">
      {/* Introduction Banner explaining the Hybrid Excel Architecture */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 font-sans">{t('hybrid_excel_source_system')}</h1>
          <p className="text-xs text-slate-500 mt-1">{t('hybrid_architecture_explainer')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 font-mono">
              <ArrowDownCircle size={16} className="text-blue-500" />
              1. READ PATH: LIVE WBS & RATE LIBRARY
            </div>
            <p className="text-slate-600 leading-relaxed font-sans">
              Surveyors open standard Excel takeoff sheets. In Excel, **Power Query** establishes an encrypted read connection to the secure cloud database (restricted by user role and project assignment). The Cost Code list, drawing revisions, and approved materials download straight into Excel dropdowns.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 font-mono">
              <ArrowUpCircle size={16} className="text-emerald-500" />
              2. WRITE PATH: STAGING & SERVER VALIDATION
            </div>
            <p className="text-slate-600 leading-relaxed font-sans">
              Direct table writes are strictly blocked to preserve audit logs. Surveyors click a macro button or upload their sheet. The API transmits records to a secure **Staging Validator** that verifies formula calculations, matches drawing references, and enforces template version control before merging records.
            </p>
          </div>
        </div>
      </div>

      {/* Embedded Excel Takeoff Sheet Simulator */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-xs space-y-4 p-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-50 pb-3 gap-4">
          <div>
            <h3 className="font-semibold text-slate-800 font-sans text-base flex items-center gap-1.5">
              <FileSpreadsheet size={18} className="text-emerald-600 animate-pulse" />
              {t('simulated_excel_takeoff_interface')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{t('edit_or_paste_rows_desc')}</p>
          </div>

          {/* Preset Buttons for demonstration */}
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <button 
              id="preset-valid-btn"
              onClick={loadValidPreset}
              className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 rounded hover:bg-emerald-100/50"
            >
              Load Clean Staging Data
            </button>
            <button 
              id="preset-corrupt-btn"
              onClick={loadCorruptPreset}
              className="px-2.5 py-1.5 bg-rose-50 text-rose-700 rounded hover:bg-rose-100/50"
            >
              Load Corrupted WBS/Math
            </button>
            <button 
              id="preset-outdated-btn"
              onClick={loadOutdatedPreset}
              className="px-2.5 py-1.5 bg-amber-50 text-amber-700 rounded hover:bg-amber-100/50"
            >
              Load Outdated Template Version
            </button>
          </div>
        </div>

        {/* Template Metadata Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-slate-50/50 rounded-lg text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-500">Active Project Bind:</span>
            <span className="font-bold text-slate-800">{project.name} ({project.code})</span>
          </div>
          <div className="flex items-center gap-2 sm:justify-end">
            <span className="font-semibold text-slate-500">Template Version Header:</span>
            <input
              id="template-version-header-input"
              type="text"
              value={templateVersion}
              onChange={(e) => setTemplateVersion(e.target.value)}
              className="font-bold text-slate-800 bg-white border border-slate-200 px-2 py-0.5 rounded w-28 text-center"
            />
          </div>
        </div>

        {/* THE EXCEL STYLE GRID WITH ROW HEADERS AND COLUMN LETTERS */}
        <div className="overflow-x-auto border border-gray-150 rounded-lg">
          <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
            <thead>
              {/* Column Letter Row */}
              <tr className="bg-slate-100 border-b border-gray-200 text-center text-[10px] font-bold text-slate-400 font-mono">
                <th className="w-10 py-1 border-r border-gray-200"></th>
                <th className="border-r border-gray-200">A</th>
                <th className="border-r border-gray-200">B</th>
                <th className="border-r border-gray-200">C</th>
                <th className="border-r border-gray-200">D</th>
                <th className="border-r border-gray-200">E</th>
                <th className="w-20">F</th>
              </tr>
              {/* Spreadsheet Column Titles */}
              <tr className="bg-slate-50 border-b border-gray-200 text-left text-[11px] font-mono font-bold text-slate-600">
                <th className="py-2 border-r border-gray-200 text-center bg-slate-100 text-slate-400 font-mono">#</th>
                <th className="py-2 px-3 border-r border-gray-200">Drawing Reference</th>
                <th className="py-2 px-3 border-r border-gray-200">Location Description</th>
                <th className="py-2 px-3 border-r border-gray-200">Cost Code (WBS)</th>
                <th className="py-2 px-3 border-r border-gray-200">Description / remarks</th>
                <th className="py-2 px-3 border-r border-gray-200">Measurement Formula</th>
                <th className="py-2 px-3">Unit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-mono text-slate-700">
              {spreadsheetRows.map((row, index) => (
                <tr key={index} className="hover:bg-slate-50/20">
                  {/* Row numbers in grey column */}
                  <td className="py-2 border-r border-gray-200 bg-slate-150/40 font-bold text-slate-400 text-center w-10 font-mono">
                    {index + 1}
                  </td>
                  {/* Cells with input fields */}
                  <td className="p-1 border-r border-gray-200">
                    <input
                      id={`cell-drawing-${index}`}
                      type="text"
                      value={row.drawingRef}
                      onChange={(e) => handleCellEdit(index, 'drawingRef', e.target.value)}
                      className="w-full h-7 bg-transparent border-none focus:bg-white focus:ring-1 focus:ring-slate-450 focus:outline-none px-2 font-semibold"
                    />
                  </td>
                  <td className="p-1 border-r border-gray-200">
                    <input
                      id={`cell-location-${index}`}
                      type="text"
                      value={row.location}
                      onChange={(e) => handleCellEdit(index, 'location', e.target.value)}
                      className="w-full h-7 bg-transparent border-none focus:bg-white focus:ring-1 focus:ring-slate-450 focus:outline-none px-2"
                    />
                  </td>
                  <td className="p-1 border-r border-gray-200">
                    <input
                      id={`cell-costcode-${index}`}
                      type="text"
                      value={row.costCode}
                      onChange={(e) => handleCellEdit(index, 'costCode', e.target.value)}
                      className="w-full h-7 bg-transparent border-none focus:bg-white focus:ring-1 focus:ring-slate-450 focus:outline-none px-2 font-bold text-slate-800"
                    />
                  </td>
                  <td className="p-1 border-r border-gray-200">
                    <input
                      id={`cell-desc-${index}`}
                      type="text"
                      value={row.description}
                      onChange={(e) => handleCellEdit(index, 'description', e.target.value)}
                      className="w-full h-7 bg-transparent border-none focus:bg-white focus:ring-1 focus:ring-slate-450 focus:outline-none px-2 text-slate-500"
                    />
                  </td>
                  <td className="p-1 border-r border-gray-200 bg-amber-50/10">
                    <input
                      id={`cell-formula-${index}`}
                      type="text"
                      value={row.formula}
                      onChange={(e) => handleCellEdit(index, 'formula', e.target.value)}
                      className="w-full h-7 bg-transparent border-none focus:bg-white focus:ring-1 focus:ring-slate-450 focus:outline-none px-2 text-emerald-700 font-semibold"
                    />
                  </td>
                  <td className="p-1">
                    <input
                      id={`cell-unit-${index}`}
                      type="text"
                      value={row.unit}
                      onChange={(e) => handleCellEdit(index, 'unit', e.target.value)}
                      className="w-full h-7 bg-transparent border-none focus:bg-white focus:ring-1 focus:ring-slate-450 focus:outline-none px-2"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Action button to execute REST API Staging Validation */}
        <div className="flex justify-between items-center pt-2">
          <span className="text-[10px] text-slate-400 font-mono">*Double-click any cell inside the matrix grid above to overwrite simulated Excel variables before running validation.</span>
          
          <button
            id="execute-staging-validation-btn"
            onClick={handleStagingUpload}
            disabled={isValidating}
            className={`px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center gap-1.5 ${isValidating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isValidating ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> {t('transmitting_staging_validation')}
              </>
            ) : (
              <>
                <PlayCircle size={14} /> Upload & Validate Staging Records
              </>
            )}
          </button>
        </div>
      </div>

      {/* RENDER DYNAMIC VALIDATION REPORT IF AVAILABLE */}
      {validationReport && (
        <div className={`p-5 rounded-xl border shadow-xs ${validationReport.acceptedRowsCount > 0 ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-150 pb-3">
            <div className="flex items-center gap-2">
              {validationReport.acceptedRowsCount > 0 ? (
                <CheckCircle2 size={22} className="text-emerald-500 shrink-0" />
              ) : (
                <XCircle size={22} className="text-rose-500 shrink-0" />
              )}
              <div>
                <h3 className="font-semibold text-slate-800 text-sm font-sans">
                  {validationReport.acceptedRowsCount > 0 ? 'CLOUD IMPORT SUCCESSFUL' : 'STAGING IMPORT CRITICALLY REJECTED'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{validationReport.message}</p>
              </div>
            </div>
            
            <div className="flex gap-4 font-mono text-xs font-semibold text-slate-600">
              <span className="bg-emerald-100/50 text-emerald-700 px-2 py-0.5 rounded">Accepted: {validationReport.acceptedRowsCount}</span>
              <span className="bg-rose-100/50 text-rose-700 px-2 py-0.5 rounded">Rejected: {validationReport.rejectedRowsCount}</span>
            </div>
          </div>

          {/* Validation Diagnostics lines */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-400">Line Diagnostic Diagnostics report</h4>
            <div className="divide-y divide-gray-100 border border-gray-100 rounded-lg overflow-hidden bg-white text-xs font-mono">
              {validationReport.report?.map((row: any, idx: number) => (
                <div key={idx} className="p-3 flex justify-between items-start hover:bg-slate-50/30 gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-400">Row #{row.row}</span>
                      <span className="font-semibold text-slate-800">{row.costCode}</span>
                      <span className="text-slate-400">({row.drawingRef})</span>
                    </div>
                    <span className="text-slate-500 block">Location: {row.location} • Formula: <strong className="text-emerald-700">{row.formula}</strong></span>
                  </div>

                  <div className="text-right space-y-1">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                      row.status === 'ACCEPTED' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {row.status}
                    </span>
                    {row.status === 'ACCEPTED' && (
                      <span className="text-slate-800 font-bold block mt-1">Calculated Qty: {row.quantity}</span>
                    )}
                    <span className={`text-[10px] block mt-1 leading-normal max-w-sm font-semibold ${row.status === 'ACCEPTED' ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {row.reason}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
