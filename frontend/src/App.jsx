import React, { useState, useEffect, useRef } from 'react';
import Dashboard from './components/Dashboard';
import NetworkAnalytics from './components/NetworkAnalytics';
import LedgerHistory from './components/LedgerHistory';
import ContactGeoMap from './components/ContactGeoMap';
import ScanModal from './components/ScanModal';
import {
  fetchConfigStatus,
  fetchContacts,
  fetchLedgers,
  activateLedger,
  IS_LOCAL_ENV,
} from './services/api';
import { normalizeCardImage } from './utils/imageNormalize';
import {
  Users,
  BarChart3,
  Map,
  Database,
  Plus,
  RefreshCw,
  ShieldAlert,
  ChevronDown,
  FileSpreadsheet,
} from 'lucide-react';

function formatLedgerDisplayName(filename, isActive) {
  if (isActive || filename === 'CardSnap_Contacts.xlsx') return 'Active Contacts';
  return filename
    .replace(/^CardSnap_Contacts_/, '')
    .replace(/^CardSnap_/, '')
    .replace(/\.xlsx$/i, '')
    .replace(/_/g, ' ');
}

export default function App() {
  const [configStatus, setConfigStatus] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [ledgers, setLedgers] = useState([]);
  const [switchingLedger, setSwitchingLedger] = useState(false);
  const [activeView, setActiveView] = useState('contacts');
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [pendingQuickFile, setPendingQuickFile] = useState(null);
  const [backendStatus, setBackendStatus] = useState('connecting');
  const [dataVersion, setDataVersion] = useState(0);

  const quickCameraInputRef = useRef(null);

  const loadData = async () => {
    setBackendStatus((prev) => (prev === 'online' ? 'online' : 'connecting'));
    let isOnline = true;

    try {
      const statusRes = await fetchConfigStatus();
      setConfigStatus(statusRes);
      if (statusRes && statusRes.offline) {
        isOnline = false;
      }
    } catch (err) {
      console.error('Failed to load config status:', err);
      isOnline = false;
    }

    if (isOnline) {
      try {
        const [contactsRes, ledgersRes] = await Promise.all([
          fetchContacts(),
          fetchLedgers().catch(() => ({ ledgers: [] })),
        ]);
        setContacts(contactsRes.contacts || []);
        setLedgers(ledgersRes.ledgers || []);
        setDataVersion((v) => v + 1);
      } catch (err) {
        console.error('Failed to load contacts:', err);
        isOnline = false;
      }
    }

    setBackendStatus(isOnline ? 'online' : 'offline');
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLedgerSwitch = async (e) => {
    const filename = e.target.value;
    const active = ledgers.find((l) => l.is_active);
    if (!filename || (active && active.filename === filename)) return;

    setSwitchingLedger(true);
    try {
      await activateLedger(filename);
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to switch ledger');
    } finally {
      setSwitchingLedger(false);
    }
  };

  const handleTriggerPhotoCapture = () => {
    quickCameraInputRef.current?.click();
  };

  const handleQuickCameraChange = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    const normalized = await normalizeCardImage(rawFile, { maxDim: 1600, quality: 0.9 });
    setPendingQuickFile(normalized);
    setScanModalOpen(true);
  };

  const handleCloseScanModal = () => {
    setScanModalOpen(false);
    setPendingQuickFile(null);
  };

  const activeLedger = ledgers.find((l) => l.is_active);
  const navItems = [
    { key: 'contacts', label: 'Directory', icon: Users, count: contacts.length },
    { key: 'analytics', label: 'Analytics', icon: BarChart3 },
    { key: 'geomap', label: 'Map', icon: Map },
    { key: 'history', label: 'Ledgers', icon: Database },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#18181B] selection:bg-[#7F1D3A] selection:text-white">
      {/* Hidden 1-tap camera input */}
      <input
        ref={quickCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleQuickCameraChange}
        className="hidden"
      />

      {/* Clean 2-Tier Sticky Executive Header — Zero Overlap on Any Screen Width */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E6E2DC] shadow-[0_1px_3px_rgba(24,24,27,0.04)]">
        {/* Subtle 2px Swiss Burgundy Top Hairline */}
        <div className="h-[2px] w-full bg-[#7F1D3A]" />

        {/* Tier 1: Brand + Global Status & Scan CTA */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <button
            onClick={() => setActiveView('contacts')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 group focus:outline-none"
          >
            <div className="w-8 h-8 rounded-lg bg-[#18181B] text-white flex items-center justify-center font-serif-brand font-bold text-sm tracking-tight group-hover:bg-[#7F1D3A] transition-colors">
              CS
            </div>
            <div className="leading-tight">
              <span className="font-serif-brand font-bold text-lg tracking-tight text-[#18181B] block">
                CardSnap<span className="text-[#7F1D3A]">.</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-[0.14em] text-[#78716C]">
                Executive Contact Desk
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Harmonized Warm-Stone Status Indicator */}
            {backendStatus === 'online' ? (
              <span className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#FAF9F6] text-[#18181B] border border-[#E6E2DC] whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-[#2F6B4F] ring-2 ring-[#2F6B4F]/20 shrink-0" />
                <span className="hidden sm:inline">
                  {configStatus?.google_sheets_configured ? 'Sheets Synced' : 'Connected'}
                </span>
                <span className="sm:hidden">Synced</span>
              </span>
            ) : backendStatus === 'connecting' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#FAF9F6] text-[#57534E] border border-[#E6E2DC] whitespace-nowrap">
                <RefreshCw className="w-3 h-3 animate-spin text-[#92400E]" />
                <span>Connecting...</span>
              </span>
            ) : (
              <button
                onClick={loadData}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#FDF2F4] text-[#7F1D3A] border border-[#F2CCD5] hover:bg-[#FCE7EB] transition cursor-pointer whitespace-nowrap"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-[#7F1D3A]" />
                <span>Offline • Retry</span>
              </button>
            )}

            {/* Primary Scan CTA */}
            <button
              onClick={() => {
                setPendingQuickFile(null);
                setScanModalOpen(true);
              }}
              className="btn-burgundy px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Scan Card</span>
            </button>
          </div>
        </div>

        {/* Tier 2: Dedicated Full-Width Navigation Tabs + Active Ledger Selector */}
        <div className="border-t border-[#E6E2DC] bg-[#FAF9F6]/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px"
            >
              {navItems.map(({ key, label, icon: Icon, count }) => {
                const isActive = activeView === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveView(key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[#7F1D3A] text-[#7F1D3A] bg-white/70'
                        : 'border-transparent text-[#57534E] hover:text-[#18181B] hover:border-[#D6D0C6]'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#7F1D3A]' : 'text-[#78716C]'
                      }`}
                    />
                    <span>{label}</span>
                    {typeof count === 'number' && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold leading-none ${
                          isActive
                            ? 'bg-[#FDF2F4] text-[#7F1D3A] border border-[#F2CCD5]'
                            : 'bg-[#EDEAE4] text-[#57534E]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Active Ledger Switcher cleanly aligned on desktop/tablet, compact row on small phones */}
            {ledgers.length > 0 && (
              <div className="flex items-center py-1.5 relative shrink-0 w-full sm:w-auto border-t sm:border-t-0 border-[#E6E2DC]/80">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 pointer-events-none" />
                <select
                  value={activeLedger?.filename || ''}
                  onChange={handleLedgerSwitch}
                  disabled={switchingLedger}
                  aria-label="Switch active ledger"
                  className="w-full sm:w-auto appearance-none pl-8 pr-7 py-1 rounded-md border border-[#D6D0C6] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#18181B] cursor-pointer focus:outline-none focus:border-[#7F1D3A] transition sm:max-w-[210px] truncate"
                >
                  {ledgers.map((l) => (
                    <option key={l.filename} value={l.filename}>
                      {formatLedgerDisplayName(l.filename, l.is_active)} ({l.contact_count})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#78716C] absolute right-2 pointer-events-none" />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Connection Offline Warning Banner */}
      {backendStatus === 'offline' && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5">
          <div className="p-4 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#7F1D3A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#18181B]">Backend Connection Unavailable</p>
                <p className="text-[#57534E] mt-0.5 leading-relaxed">
                  {IS_LOCAL_ENV
                    ? 'The local FastAPI server is not running. Start it with uvicorn main:app --reload in backend/ or run run-project.bat.'
                    : 'The cloud OCR backend is temporarily unreachable or waking up. Scanning and syncing are briefly paused.'}
                </p>
              </div>
            </div>
            <button
              onClick={loadData}
              className="shrink-0 px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#FAF9F6] border border-[#F2CCD5] text-[#7F1D3A] font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeView === 'contacts' && (
          <Dashboard
            key={`dash-${dataVersion}`}
            initialContacts={contacts}
            onScanNew={() => {
              setPendingQuickFile(null);
              setScanModalOpen(true);
            }}
            onTakePhoto={handleTriggerPhotoCapture}
            onContactsChanged={loadData}
            googleSheetsConfigured={configStatus?.google_sheets_configured}
            spreadsheetId={configStatus?.spreadsheet_id}
            activeLedgerName={
              activeLedger
                ? formatLedgerDisplayName(activeLedger.filename, activeLedger.is_active)
                : 'Active Contacts'
            }
          />
        )}

        {activeView === 'analytics' && <NetworkAnalytics contacts={contacts} />}

        {activeView === 'geomap' && <ContactGeoMap contacts={contacts} />}

        {activeView === 'history' && <LedgerHistory onLedgerChanged={loadData} />}
      </main>

      {/* Clean Corporate Footer */}
      <footer className="border-t border-[#E6E2DC] bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#78716C]">
          <div className="flex items-center gap-2">
            <span className="font-serif-brand font-bold text-[#18181B]">
              CardSnap<span className="text-[#7F1D3A]">.</span>
            </span>
            <span>•</span>
            <span>Executive Business Card Intelligence &amp; Contact Ledger</span>
          </div>
          <p className="text-[11px] text-[#A8A29E]">
            Synced continuously with Google Sheets &amp; Excel Export
          </p>
        </div>
      </footer>

      {/* Card Scan Modal */}
      <ScanModal
        isOpen={scanModalOpen}
        onClose={handleCloseScanModal}
        onContactSaved={loadData}
        googleSheetsConfigured={configStatus?.google_sheets_configured}
        spreadsheetId={configStatus?.spreadsheet_id}
        initialFile={pendingQuickFile}
      />
    </div>
  );
}
