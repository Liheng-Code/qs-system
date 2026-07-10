import React from 'react';
import { 
  Terminal, ShieldAlert, Users, Bell, Globe, RefreshCw, Eye,
  Database, FileJson, Download, Search, Copy, Check
} from 'lucide-react';
import { AuditLogEntry, Notification, User, UserRole } from '../types';

interface AuditViewProps {
  auditLogs: AuditLogEntry[];
  notifications: Notification[];
  users: User[];
  currentUser: User;
  onSwitchUser: (userId: string) => void;
  language: 'en' | 'km';
  onToggleLanguage: () => void;
  onResetDatabase: () => Promise<void>;
  t: (key: string) => string;
}

export default function AuditView({
  auditLogs,
  notifications,
  users,
  currentUser,
  onSwitchUser,
  language,
  onToggleLanguage,
  onResetDatabase,
  t,
}: AuditViewProps) {
  const [dbState, setDbState] = React.useState<any>(null);
  const [selectedTable, setSelectedTable] = React.useState<string>('projects');
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [copied, setCopied] = React.useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);

  const fetchLiveDB = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/state');
      const data = await response.json();
      setDbState(data);
    } catch (err) {
      console.error("Failed to load live database state:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  React.useEffect(() => {
    fetchLiveDB();
  }, []);

  const getTableData = () => {
    if (!dbState) return null;
    return dbState[selectedTable] || null;
  };

  const tableData = getTableData();

  const getFilteredData = () => {
    if (!tableData) return null;
    if (!searchQuery.trim()) return tableData;

    if (Array.isArray(tableData)) {
      return tableData.filter((item: any) => {
        const itemStr = JSON.stringify(item).toLowerCase();
        return itemStr.includes(searchQuery.toLowerCase());
      });
    }
    return tableData;
  };

  const filteredData = getFilteredData();
  const filteredJSON = filteredData ? JSON.stringify(filteredData, null, 2) : 'Loading...';

  const handleCopy = () => {
    if (!filteredJSON) return;
    navigator.clipboard.writeText(filteredJSON);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="audit-view" className="space-y-6">
      {/* System Settings Block (User Switcher, Language Toggle, Reset) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Switcher (Role Switcher!) */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-blue-500" />
            <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider font-mono">
              {t('simulated_role_switcher')}
            </h3>
          </div>
          <p className="text-xs text-slate-400 leading-normal">
            {t('role_switcher_explainer')}
          </p>

          <div className="space-y-1.5">
            <label className="text-xs font-mono font-semibold text-slate-500 block">{t('select_active_profile')}</label>
            <select
              id="active-user-profile-select"
              value={currentUser.id}
              onChange={(e) => onSwitchUser(e.target.value)}
              className="w-full text-xs font-mono p-2 border border-slate-200 rounded-md focus:outline-slate-850 bg-slate-50"
            >
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.role.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs">
            <div className="flex justify-between font-mono text-[10px] text-slate-400">
              <span>{t('active_role')}:</span>
              <span className="font-bold text-slate-700">{currentUser.role}</span>
            </div>
            <div className="flex justify-between font-mono text-[10px] text-slate-400 mt-1">
              <span>{t('profile_email')}:</span>
              <span className="text-slate-500">{currentUser.email}</span>
            </div>
          </div>
        </div>

        {/* Language Selection */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-emerald-500" />
            <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider font-mono">
              {t('localisation_settings')}
            </h3>
          </div>
          <p className="text-xs text-slate-400 leading-normal">
            {t('localisation_explainer')}
          </p>

          <button
            id="toggle-language-btn"
            onClick={onToggleLanguage}
            className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-all flex items-center justify-center gap-1.5"
          >
            <Globe size={14} /> Toggle to {language === 'en' ? 'Khmer (ភាសាខ្មែរ)' : 'English'}
          </button>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-[10px] font-mono text-slate-400 text-center">
            {language === 'en' ? 'Language Code: EN_US' : 'កូដភាសា: KM_KH'}
          </div>
        </div>

        {/* Database Control System Reset */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-rose-500" />
            <h3 className="font-semibold text-slate-800 font-sans text-sm uppercase tracking-wider font-mono">
              Database Core Control
            </h3>
          </div>
          <p className="text-xs text-slate-400 leading-normal">
            Wipe current staging takeoff imports and variations history, resetting the Postgres database back to the Pilot School tender seed baseline.
          </p>

          <button
            id="reset-db-btn"
            onClick={onResetDatabase}
            className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg border border-rose-100 transition-all flex items-center justify-center gap-1.5"
          >
            <RefreshCw size={14} /> Wipe & Reset Cloud DB
          </button>

          <div className="bg-rose-50/20 p-2.5 rounded text-[9px] font-mono text-rose-600/70 border border-rose-100/50 leading-normal italic">
            *Warning: This action writes directly to server fs and resets all local cache records.
          </div>
        </div>
      </div>

      {/* Live Cloud Database Explorer & File Registry */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Database size={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base font-sans uppercase tracking-wide">
                Live Cloud Database Explorer & File Registry
              </h3>
              <p className="text-xs text-slate-400">
                Direct view into <code className="bg-slate-100 px-1.5 py-0.5 rounded text-amber-700 border border-slate-200">qs_db.json</code> (aliased as <code className="bg-slate-100 px-1.5 py-0.5 rounded text-amber-700 border border-slate-200">qs-db.json</code> for direct browser review)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={fetchLiveDB}
              disabled={isRefreshing}
              className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-mono border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
              Refresh Live Data
            </button>
            <a
              href="/qs_db.json"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-mono border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson size={12} />
              Open in Browser
            </a>
            <a
              href="/api/db/download"
              download="qs_db.json"
              className="px-3 py-1.5 bg-[#C5A059] hover:bg-[#B38F4B] text-white rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={12} />
              Download Database File
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Metadata info panel */}
          <div className="lg:col-span-1 bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-4">
            <h4 className="text-xs font-bold text-slate-500 font-mono tracking-wider uppercase border-b border-slate-200 pb-1.5">
              Database Information
            </h4>
            
            <div className="space-y-3 font-mono text-[11px] text-slate-500">
              <div>
                <span className="text-slate-400 block uppercase text-[9px] font-bold">File System Path:</span>
                <span className="text-slate-750 font-semibold break-all">./qs_db.json</span>
              </div>
              <div>
                <span className="text-slate-400 block uppercase text-[9px] font-bold">Browser Endpoints:</span>
                <span className="text-slate-700 block mt-0.5 break-all">/qs-db.json</span>
                <span className="text-slate-700 block break-all">/qs_db.json</span>
              </div>
              <div>
                <span className="text-slate-400 block uppercase text-[9px] font-bold">Local Host Server:</span>
                <span className="text-slate-700">Node Express App on Port 3000</span>
              </div>
              <div>
                <span className="text-slate-400 block uppercase text-[9px] font-bold">Schema Specification:</span>
                <span className="text-slate-700 font-semibold">v1.4 Quantity Surveying</span>
              </div>
              <div>
                <span className="text-slate-400 block uppercase text-[9px] font-bold">Database Status:</span>
                <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-150 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                  STABLE CACHE
                </span>
              </div>
            </div>

            <div className="pt-2">
              <span className="text-slate-400 block uppercase text-[9px] font-bold font-mono pb-1">Database Sections:</span>
              <div className="grid grid-cols-1 gap-1 text-xs">
                {[
                  { id: 'projects', label: 'Projects List' },
                  { id: 'users', label: 'Registered Users' },
                  { id: 'materials', label: 'Material Pricing' },
                  { id: 'laborRates', label: 'Labor Trade Rates' },
                  { id: 'takeoffs', label: 'Takeoff Lines' },
                  { id: 'boqLines', label: 'BOQ Estimates' },
                  { id: 'claims', label: 'Interim Claims' },
                  { id: 'variations', label: 'Variation Orders' },
                  { id: 'auditLogs', label: 'System Audit Logs' },
                ].map(tbl => (
                  <button
                    key={tbl.id}
                    onClick={() => {
                      setSelectedTable(tbl.id);
                      setSearchQuery('');
                    }}
                    className={`w-full py-1.5 px-2.5 rounded text-left font-medium transition-all text-[11px] flex justify-between items-center cursor-pointer ${
                      selectedTable === tbl.id 
                        ? 'bg-slate-800 text-white font-semibold' 
                        : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    <span>{tbl.label}</span>
                    <span className="text-[9px] px-1 bg-slate-200 text-slate-700 rounded font-mono font-semibold">
                      {dbState ? (dbState[tbl.id]?.length || 0) : '...'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive JSON View block */}
          <div className="lg:col-span-3 bg-slate-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden h-[420px]">
            {/* Header / control bar of JSON block */}
            <div className="bg-slate-950 px-4 py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span className="text-[11px] text-slate-400 font-mono ml-2">JSON VIEW &gt; {selectedTable}</span>
              </div>
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500">
                    <Search size={12} />
                  </span>
                  <input
                    type="text"
                    placeholder="Search query..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-900 text-[11px] text-slate-200 pl-8 pr-2 py-1 rounded border border-slate-800 focus:outline-none focus:border-slate-700 w-full sm:w-44 font-mono"
                  />
                </div>
                <button
                  onClick={handleCopy}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded border border-slate-700 transition-all text-[11px] flex items-center gap-1 font-mono cursor-pointer shrink-0"
                  title="Copy formatted JSON to clipboard"
                >
                  {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Scrolling formatted code container */}
            <div className="p-4 overflow-auto flex-1 font-mono text-[11px] text-slate-300 leading-relaxed scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
              {dbState ? (
                <pre className="whitespace-pre">{filteredJSON}</pre>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2 font-sans text-xs">
                  <RefreshCw className="animate-spin text-amber-500" size={18} />
                  <span>Fetching direct active JSON data cache from server ...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Audit logs stream list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Notifications Inbox (Section 8) */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="font-semibold text-slate-800 font-sans text-base flex items-center gap-1.5 border-b border-slate-50 pb-2">
            <Bell size={18} className="text-blue-500 animate-bounce" />
            {t('workflow_notification_center')}
          </h3>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {notifications.filter(n => n.userId === currentUser.id || n.userId === 'all').map(notif => (
              <div key={notif.id} className="p-3 bg-slate-50/50 rounded-lg border border-slate-100 text-xs space-y-1.5 relative">
                {!notif.isRead && (
                  <span className="w-2 h-2 bg-blue-500 rounded-full absolute top-3 right-3 block"></span>
                )}
                <span className="font-semibold text-slate-800 block pr-4">{notif.title}</span>
                <p className="text-slate-500 leading-relaxed">{notif.message}</p>
                <span className="text-[10px] text-slate-400 font-mono block pt-1 border-t border-slate-100/50 mt-1">{notif.createdAt}</span>
              </div>
            ))}
            {notifications.length === 0 && (
              <div className="text-center py-12 text-xs font-mono text-slate-400">
                Your notifications tray is currently empty.
              </div>
            )}
          </div>
        </div>

        {/* System Audit logs console (Section 7) */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="font-semibold text-slate-800 font-sans text-base flex items-center gap-1.5 border-b border-slate-50 pb-2">
            <Terminal size={18} className="text-slate-600" />
            {t('system_audit_trail_console')}
          </h3>

          <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1 font-mono text-xs">
            {auditLogs.map(log => (
              <div key={log.id} className="p-3 bg-slate-850 text-slate-300 rounded-lg leading-relaxed flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold">&gt;&gt; {log.action}</span>
                    <span className="text-slate-500">[{log.userName} • {log.userRole}]</span>
                  </div>
                  <p className="text-slate-400 font-sans text-xs">{log.details}</p>
                </div>
                <span className="text-[10px] text-slate-500 whitespace-nowrap self-end sm:self-start pt-1">{log.timestamp}</span>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                Audit terminal console initialized... No actions logged.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
