import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, ArrowRight, Cloud, RefreshCw, CheckCircle, 
  XCircle, AlertCircle, LogOut, ExternalLink, ShieldAlert,
  Database, List, Check, ArrowDown, ArrowUp, Info, Activity
} from 'lucide-react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App safely
const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);

interface SheetsConfig {
  spreadsheetId: string | null;
  spreadsheetName: string | null;
  spreadsheetUrl: string | null;
  linkedEmail: string | null;
  lastSyncedAt: string | null;
  lastSyncError?: string | null;
}

interface GoogleSheetsViewProps {
  auditLogs: any[];
  onStateUpdated: () => void;
  language: 'en' | 'km';
  accessToken: string | null;
  onAccessTokenAcquired: (token: string | null) => void;
}

export default function GoogleSheetsView({
  auditLogs,
  onStateUpdated,
  language,
  accessToken,
  onAccessTokenAcquired
}: GoogleSheetsViewProps) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [config, setConfig] = useState<SheetsConfig>({
    spreadsheetId: null,
    spreadsheetName: null,
    spreadsheetUrl: null,
    linkedEmail: null,
    lastSyncedAt: null
  });
  
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // 1. Fetch current Google Sheets Configuration from backend
  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/google-sheets/config');
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
      }
    } catch (e) {
      console.error('Failed to load Google Sheets config:', e);
    }
  };

  // 2. Initialize Auth state and config
  useEffect(() => {
    fetchConfig();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  // 3. Authenticate and obtain Google Access Token with requested scopes
  const handleConnectGoogle = async () => {
    setIsConnecting(true);
    setSyncMessage(null);
    try {
      const provider = new GoogleAuthProvider();
      // Add required scopes
      provider.addScope('https://www.googleapis.com/auth/spreadsheets');
      provider.addScope('https://www.googleapis.com/auth/drive.file');

      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('Could not retrieve Google OAuth Access Token.');
      }

      onAccessTokenAcquired(credential.accessToken);
      
      // Send token and email to server to complete the link
      const email = result.user.email || 'Connected Google User';
      const linkRes = await fetch('/api/google-sheets/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: credential.accessToken, email })
      });

      if (!linkRes.ok) {
        const errData = await linkRes.json();
        throw new Error(errData.error || 'Server failed to link the Google Sheet.');
      }

      const linkData = await linkRes.json();
      setConfig(linkData.config);
      setSyncMessage({
        type: 'success',
        text: linkData.message || 'Successfully connected Google Sheets!'
      });
      onStateUpdated(); // Reload master app state
    } catch (error: any) {
      console.error('Google Sheets linking error:', error);
      setSyncMessage({
        type: 'error',
        text: error.message || 'Failed to authenticate and link Google Sheets.'
      });
    } finally {
      setIsConnecting(false);
    }
  };

  // 4. Manual Sync (Push or Pull)
  const handleManualSync = async (direction: 'push' | 'pull') => {
    if (!accessToken) {
      setSyncMessage({
        type: 'error',
        text: 'Session expired or unauthorized. Please re-authenticate using the "Sign in with Google" button.'
      });
      return;
    }

    setIsSyncing(true);
    setSyncMessage({
      type: 'info',
      text: direction === 'push' 
        ? 'Uploading local database state to Google Sheet tabs...' 
        : 'Downloading row values from Google Sheets into local project database...'
    });

    try {
      const res = await fetch('/api/google-sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, direction })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to complete synchronization.');
      }

      const data = await res.json();
      setConfig(prev => ({ ...prev, lastSyncedAt: data.lastSyncedAt }));
      setSyncMessage({
        type: 'success',
        text: data.message || 'Sync operation completed successfully.'
      });
      onStateUpdated();
    } catch (error: any) {
      console.error('Sync error:', error);
      setSyncMessage({
        type: 'error',
        text: error.message || 'Sync failed.'
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // 5. Disconnect Google Sheets
  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect Google Sheets? Your local database state will remain intact.')) {
      return;
    }

    try {
      const res = await fetch('/api/google-sheets/disconnect', { method: 'POST' });
      if (res.ok) {
        setConfig({
          spreadsheetId: null,
          spreadsheetName: null,
          spreadsheetUrl: null,
          linkedEmail: null,
          lastSyncedAt: null
        });
        onAccessTokenAcquired(null);
        await auth.signOut();
        setSyncMessage({
          type: 'success',
          text: 'Google Sheets integration disconnected successfully.'
        });
        onStateUpdated();
      }
    } catch (e) {
      console.error('Failed to disconnect:', e);
    }
  };

  // Translate helper
  const t = (en: string, km: string) => language === 'km' ? km : en;

  // Filter logs related to Google Sheets
  const sheetLogs = auditLogs.filter(log => log.action.startsWith('GS_'));

  return (
    <div id="google-sheets-view" className="space-y-6">
      {/* Banner / Explanation Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#C5A059]/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[10px] bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/20 px-2.5 py-1 rounded-full font-mono font-semibold uppercase tracking-wider">
              {t('Google Sheets Database Integration', 'ការរួមបញ្ចូលទិន្នន័យ Google Sheets')}
            </span>
            <h1 className="text-2xl font-bold text-slate-800 font-sans tracking-tight">
              {t('Use Google Sheets as a Live Cloud Database', 'ប្រើប្រាស់ Google Sheets ជាមូលដ្ឋានទិន្នន័យ Cloud Live')}
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              {t(
                'Replace local storage with a central spreadsheet. Every single user action—entering takeoffs, modifying material prices, creating progress claims—automatically syncs to Google Sheets in real-time, serving as a transparent single source of truth.',
                'ជំនួសការផ្ទុកទិន្នន័យក្នុងម៉ាស៊ីនដោយសន្លឹកកិច្ចការរួម។ រាល់សកម្មភាពរបស់អ្នកប្រើប្រាស់—ការបញ្ចូលរង្វាស់រង្វាល់, ការកែប្រែតម្លៃសម្ភារៈ, ការបង្កើតការទាមទារការទូទាត់—នឹងធ្វើសមកាលកម្មដោយស្វ័យប្រវត្តទៅកាន់ Google Sheets ក្នុងពេលជាក់ស្តែង។'
              )}
            </p>
          </div>
          <div className="shrink-0 flex items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <FileSpreadsheet size={48} className="text-[#C5A059]" />
          </div>
        </div>
      </div>

      {/* Main Grid: Control Panel & Status cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Connection & Sync Status */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card: Auth / Control States */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative">
            <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2 font-sans border-b border-slate-100 pb-3">
              <Cloud size={18} className="text-[#C5A059]" />
              {t('Integration Connection Manager', 'កម្មវិធីគ្រប់គ្រងការភ្ជាប់រួមបញ្ចូលគ្នា')}
            </h3>

            {isInitializing ? (
              <div className="flex items-center justify-center py-12 gap-3">
                <RefreshCw size={20} className="text-[#C5A059] animate-spin" />
                <span className="text-xs font-mono text-slate-500">Initializing Workspace Authentication...</span>
              </div>
            ) : !accessToken ? (
              /* State 1: NOT AUTHENTICATED OR RE-AUTH REQUIRED */
              <div className="space-y-6 py-4 font-sans">
                <div className="flex items-start gap-3.5 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <ShieldAlert className="text-amber-600 shrink-0 mt-0.5" size={20} />
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-amber-800">
                      {t('Google Authentication Required', 'តម្រូវឱ្យផ្ទៀងផ្ទាត់គណនី Google')}
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      {t(
                        'To read, write and persist records on Google Drive/Sheets, the application needs a secure session access token. Sign in with Google to grant permission to spreadsheets you create.',
                        'ដើម្បីអាន សរសេរ និងរក្សាទុកទិន្នន័យលើ Google Drive/Sheets កម្មវិធីត្រូវការកូដសម្ងាត់សម័យសុវត្ថិភាព។ ចូលគណនី Google ដើម្បីផ្តល់ការអនុញ្ញាត។'
                      )}
                    </p>
                  </div>
                </div>

                {/* CRITICAL IFRAME TROUBLESHOOTING BOX */}
                <div className="p-4 bg-slate-100 border border-slate-200 rounded-xl space-y-3 text-xs leading-relaxed">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Info size={14} className="text-[#C5A059]" />
                    {t('⚠️ IMPORTANT: Browser Popup & Sandbox Notice', '⚠️ ចំណាំសំខាន់អំពីការបើកផ្ទាំងថ្មី')}
                  </p>
                  <p className="text-slate-600">
                    {t(
                      'Because this platform runs inside an iframe sandbox, Google Auth popups may get blocked by your browser or fail to save credentials. To link your account successfully:',
                      'ដោយសារកម្មវិធីនេះដំណើរការនៅក្នុង iframe ប្រព័ន្ធ សំណើផ្ទៀងផ្ទាត់ Google អាចនឹងត្រូវរារាំង ឬមិនអាចរក្សាទុកបាន។ ដើម្បីភ្ជាប់គណនីបានជោគជ័យ៖'
                    )}
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-slate-600">
                    <li>
                      <strong>{t('Open App in a New Tab:', 'បើកកម្មវិធីក្នុងផ្ទាំងថ្មី៖')}</strong>{' '}
                      <a 
                        href={window.location.origin} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[#C5A059] font-bold underline hover:text-[#b08d4b]"
                      >
                        {t('Click here to open app in new tab ↗', 'ចុចទីនេះដើម្បីបើកក្នុងផ្ទាំងថ្មី ↗')}
                      </a>
                    </li>
                    <li>{t('Navigate back to the "Google Sheets DB" view inside that new tab.', 'ចូលទៅកាន់ទំព័រ "Google Sheets DB" ក្នុងផ្ទាំងថ្មីនោះ។')}</li>
                    <li>{t('Click the "Authenticate with Google Account" button below.', 'ចុចប៊ូតុង "Authenticate with Google Account" ខាងក្រោម។')}</li>
                    <li>{t('Allow Google access to create the spreadsheet.', 'អនុញ្ញាតឱ្យ Google បង្កើតសន្លឹកកិច្ចការ។')}</li>
                  </ol>
                </div>

                <div className="flex flex-col items-center justify-center py-4 space-y-4">
                  {/* Google Custom Button */}
                  <button 
                    onClick={handleConnectGoogle}
                    disabled={isConnecting}
                    className="flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-800 font-bold px-6 py-3 rounded-xl border border-slate-200 transition-all duration-200 shadow-xs transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                  >
                    {isConnecting ? (
                      <RefreshCw size={18} className="animate-spin text-slate-600" />
                    ) : (
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                      </svg>
                    )}
                    <span className="text-sm tracking-tight">{t('Authenticate with Google Account', 'ភ្ជាប់ផ្ទៀងផ្ទាត់ជាមួយគណនី Google')}</span>
                  </button>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Scopes: sheets, drive.file
                  </p>
                </div>
              </div>
            ) : (
              /* State 2: AUTHENTICATED & READY */
              <div className="space-y-6">
                {/* User Detail block */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-slate-50 border border-slate-200 rounded-xl gap-4">
                  <div className="flex items-center gap-3">
                    <img 
                      src={user?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} 
                      alt="User Avatar" 
                      className="w-10 h-10 rounded-full border border-slate-200"
                    />
                    <div>
                      <span className="text-xs text-slate-400 block font-mono">{t('Authenticated Session Active', 'សម័យប្រជុំផ្ទៀងផ្ទាត់សកម្ម')}</span>
                      <span className="text-sm font-bold text-slate-800 block">{user?.displayName || 'Authorized Google User'}</span>
                      <span className="text-xs text-[#C5A059] font-mono block">{user?.email}</span>
                    </div>
                  </div>
                  <button 
                    onClick={handleDisconnect}
                    className="flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 px-3 py-1.5 rounded-lg border border-rose-500/20 transition-all text-xs font-semibold cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>{t('Sever Connection', 'ផ្តាច់ការតភ្ជាប់')}</span>
                  </button>
                </div>

                {/* Database Actions */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
                    {t('Manual Database Sync & Operations', 'ការធ្វើសមកាលកម្មនិងប្រតិបត្តិការទិន្នន័យដោយដៃ')}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Push Button */}
                    <button
                      onClick={() => handleManualSync('push')}
                      disabled={isSyncing}
                      className="flex flex-col items-center justify-center p-5 bg-[#C5A059]/5 hover:bg-[#C5A059]/10 border border-[#C5A059]/25 hover:border-[#C5A059]/40 rounded-xl transition-all duration-200 text-left group cursor-pointer"
                    >
                      <ArrowUp className="text-[#C5A059] group-hover:scale-110 transition-transform mb-2.5" size={24} />
                      <span className="text-sm font-bold text-slate-800 mb-1">{t('Push Local State', 'រុញទិន្នន័យក្នុងម៉ាស៊ីន')}</span>
                      <span className="text-[10px] text-slate-500 text-center leading-normal">
                        {t('Overwrite current spreadsheet tabs with local DB content', 'ជំនួសទិន្នន័យលើសន្លឹកកិច្ចការដោយទិន្នន័យបច្ចុប្បន្ន')}
                      </span>
                    </button>

                    {/* Pull Button */}
                    <button
                      onClick={() => handleManualSync('pull')}
                      disabled={isSyncing}
                      className="flex flex-col items-center justify-center p-5 bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/25 hover:border-blue-500/40 rounded-xl transition-all duration-200 text-left group cursor-pointer"
                    >
                      <ArrowDown className="text-blue-500 group-hover:scale-110 transition-transform mb-2.5" size={24} />
                      <span className="text-sm font-bold text-slate-800 mb-1">{t('Pull Google Sheet State', 'ទាញទិន្នន័យពី Sheet')}</span>
                      <span className="text-[10px] text-slate-500 text-center leading-normal">
                        {t('Fetch and populate local memory state from Sheet columns', 'ធ្វើបច្ចុប្បន្នភាពទិន្នន័យក្នុងម៉ាស៊ីនពីសន្លឹកកិច្ចការ')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Sync feedback notification */}
            {syncMessage && (
              <div className={`mt-5 p-4 rounded-xl border flex gap-3 text-xs leading-relaxed transition-all duration-300 ${
                syncMessage.type === 'success' 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600' 
                  : syncMessage.type === 'error'
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-600'
                  : 'bg-blue-500/10 border-blue-500/20 text-blue-600 animate-pulse'
              }`}>
                {syncMessage.type === 'success' ? (
                  <CheckCircle size={18} className="shrink-0 mt-0.5 text-emerald-500" />
                ) : syncMessage.type === 'error' ? (
                  <XCircle size={18} className="shrink-0 mt-0.5 text-rose-500" />
                ) : (
                  <RefreshCw size={18} className="shrink-0 mt-0.5 text-blue-500 animate-spin" />
                )}
                <span>{syncMessage.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Column: Cloud Configuration Status */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs h-full flex flex-col justify-between">
            <div className="space-y-5">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3 font-sans">
                <Database size={18} className="text-[#C5A059]" />
                {t('Cloud Database Status', 'ស្ថានភាពមូលដ្ឋានទិន្នន័យ Cloud')}
              </h3>

              {config.spreadsheetId ? (
                <div className="space-y-4">
                  {/* Realtime Active badge or error alert */}
                  {config.lastSyncError ? (
                    <div className="flex items-start gap-2.5 p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-800 text-xs leading-relaxed">
                      <ShieldAlert className="text-red-600 shrink-0 mt-0.5" size={16} />
                      <div>
                        <p className="font-bold">{t('Google Sheets Sync Interrupted', 'ការសមកាលកម្មត្រូវបានរំខាន')}</p>
                        <p className="font-mono text-[10px] text-red-700/90 mt-1 break-all bg-white/60 p-1.5 rounded">{config.lastSyncError}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shrink-0"></span>
                      <span className="text-xs font-bold text-emerald-600 uppercase tracking-wide font-mono">
                        {t('Live Auto-Sync Active', 'សមកាលកម្មស្វ័យប្រវត្តសកម្ម')}
                      </span>
                    </div>
                  )}

                  <div className="space-y-3 font-sans text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 font-mono block uppercase">{t('Spreadsheet Name', 'ឈ្មោះសន្លឹកកិច្ចការ')}</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                        <FileSpreadsheet size={14} className="text-emerald-500" />
                        {config.spreadsheetName}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-mono block uppercase">{t('Spreadsheet Key ID', 'កូដសម្ងាត់សន្លឹកកិច្ចការ')}</span>
                      <span className="font-mono text-slate-500 bg-slate-50 px-2 py-1 rounded block mt-1 truncate select-all" title={config.spreadsheetId}>
                        {config.spreadsheetId}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-mono block uppercase">{t('Last Synchronized', 'សមកាលកម្មចុងក្រោយ')}</span>
                      <span className="font-semibold text-slate-700 block mt-0.5">
                        {config.lastSyncedAt ? new Date(config.lastSyncedAt).toLocaleString() : 'Never'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-mono block uppercase">{t('Owner Permission Account', 'គណនីមានការអនុញ្ញាត')}</span>
                      <span className="font-semibold text-slate-700 block mt-0.5">
                        {config.linkedEmail}
                      </span>
                    </div>
                  </div>

                  <a 
                    href={config.spreadsheetUrl || '#'} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 w-full bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 py-2.5 rounded-xl text-xs font-bold mt-4 transition-all hover:text-[#C5A059] hover:border-[#C5A059]/30"
                  >
                    <span>{t('Open Google Sheet', 'បើកសន្លឹកកិច្ចការ Google Sheet')}</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-full">
                    <Database size={28} className="text-slate-400" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-slate-700">{t('No Database Linked', 'មិនទាន់មានការភ្ជាប់មូលដ្ឋានទិន្នន័យ')}</p>
                    <p className="text-slate-500 leading-normal max-w-[200px] mx-auto">
                      {t('Connect Google account to deploy a live Google Sheets backend database.', 'ភ្ជាប់គណនី Google ដើម្បីបង្កើតមូលដ្ឋានទិន្នន័យ Google Sheets។')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Explainer note */}
            <div className="mt-6 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] leading-relaxed text-slate-500 flex gap-2.5">
              <Info size={16} className="shrink-0 text-[#C5A059] mt-0.5" />
              <p>
                {t(
                  'Auto-Sync operates dynamically. The frontend session token validates each Express API operation to seamlessly serialize and sync state tables.',
                  'សមកាលកម្មស្វ័យប្រវត្តដំណើរការយ៉ាងសកម្ម។ កូដសម្ងាត់សម័យនឹងផ្ទៀងផ្ទាត់រាល់ប្រតិបត្តិការ Express API ដើម្បីធ្វើសមកាលកម្មតារាងទិន្នន័យ។'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sync Logging & Audit Trails */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2 font-sans border-b border-slate-100 pb-3">
          <Activity size={18} className="text-[#C5A059]" />
          {t('Google Sheets Sync Audit Trails', 'កំណត់ហេតុសវនកម្មសមកាលកម្ម Google Sheets')}
        </h3>

        {sheetLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
            <List size={24} className="mb-2 text-slate-400" />
            <p className="text-xs">{t('No sync operations logged in current audit session.', 'មិនទាន់មានកំណត់ត្រាប្រតិបត្តិការសមកាលកម្មក្នុងវគ្គសវនកម្មនេះទេ។')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-sans text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-150 text-slate-500 font-mono">
                  <th className="py-2.5 font-semibold uppercase">{t('Timestamp', 'ពេលវេលា')}</th>
                  <th className="py-2.5 font-semibold uppercase pl-4">{t('Event Type', 'ប្រភេទព្រឹត្តិការណ៍')}</th>
                  <th className="py-2.5 font-semibold uppercase pl-4">{t('Details', 'ព័ត៌មានលម្អិត')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sheetLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50 font-mono">
                    <td className="py-3 text-slate-400 text-[10px] shrink-0 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 pl-4 shrink-0 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.action.includes('INIT') 
                          ? 'bg-[#C5A059]/10 text-[#C5A059] border border-[#C5A059]/10' 
                          : 'bg-blue-500/10 text-blue-600 border border-blue-500/10'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-xs font-sans text-slate-700 leading-relaxed">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
