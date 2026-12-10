import React, { useState, useEffect } from 'react';
import {
  Database,
  Trash2,
  Download,
  RefreshCw,
  AlertTriangle,
  Check,
  FileSpreadsheet,
  Clock,
  HardDrive,
  ShieldAlert,
  Plus,
  Edit3,
} from 'lucide-react';
import {
  fetchLedgers,
  activateLedger,
  deleteLedger,
  resetContactsSheet,
  renameLedger,
  BACKEND_URL,
} from '../services/api';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';

export default function LedgerHistory({ onLedgerChanged }) {
  const [ledgers, setLedgers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [deletingFilename, setDeletingFilename] = useState(null);
  const [activatingFilename, setActivatingFilename] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [renamingFile, setRenamingFile] = useState(null);
  const [newLabel, setNewLabel] = useState('');

  useBodyScrollLock(Boolean(deletingFilename || activatingFilename || showResetConfirm || renamingFile));

  const loadLedgers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLedgers();
      setLedgers(res.ledgers || []);
    } catch (err) {
      console.error('Failed to load ledgers:', err);
      setError('Unable to load ledger archives. Check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedgers();
  }, []);

  const handleActivateConfirm = async () => {
    if (!activatingFilename) return;
    setActionLoading(true);
    try {
      await activateLedger(activatingFilename);
      setActivatingFilename(null);
      await loadLedgers();
      if (onLedgerChanged) onLedgerChanged();
    } catch (err) {
      alert(err.message || 'Failed to activate ledger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingFilename) return;
    setActionLoading(true);
    try {
      await deleteLedger(deletingFilename);
      setDeletingFilename(null);
      await loadLedgers();
    } catch (err) {
      alert(err.message || 'Failed to delete ledger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetLedger = async () => {
    setActionLoading(true);
    try {
      await resetContactsSheet();
      setShowResetConfirm(false);
      await loadLedgers();
      if (onLedgerChanged) onLedgerChanged();
    } catch (err) {
      alert(err.message || 'Failed to reset current ledger');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRenameConfirm = async () => {
    if (!renamingFile || !newLabel.trim()) return;
    setActionLoading(true);
    try {
      await renameLedger(renamingFile, newLabel.trim());
      setRenamingFile(null);
      setNewLabel('');
      await loadLedgers();
      if (onLedgerChanged) onLedgerChanged();
    } catch (err) {
      alert(err.message || 'Failed to rename ledger');
    } finally {
      setActionLoading(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  };

  const totalContactsBackup = ledgers.reduce((acc, l) => acc + (l.contact_count || 0), 0);
  const activeLedgerFile = ledgers.find((l) => l.is_active);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="exec-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif-brand text-2xl font-bold text-[#18181B] tracking-tight">
              Spreadsheets &amp; Ledger Archives
            </h1>
            <p className="text-xs text-[#57534E] mt-0.5">
              Switch between Google Sheets tabs, rename archived books, or export any historical spreadsheet.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadLedgers}
            className="p-2.5 bg-white hover:bg-slate-50 text-slate-600 rounded-lg border border-slate-300 transition cursor-pointer"
            title="Refresh ledgers"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowResetConfirm(true)}
            className="btn-burgundy px-4 py-2.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Start New Sheet</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="exec-surface rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2DC]">
        <div className="p-5 space-y-1.5 bg-white">
          <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
            <span>Total Ledgers</span>
            <Database className="w-4 h-4 text-[#7F1D3A]" />
          </div>
          <p className="text-3xl font-bold text-[#18181B] font-mono">{ledgers.length}</p>
          <p className="text-xs text-[#78716C]">Active &amp; archived worksheet tabs</p>
        </div>

        <div className="p-5 space-y-1.5 bg-white">
          <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
            <span>Total Records</span>
            <FileSpreadsheet className="w-4 h-4 text-[#57534E]" />
          </div>
          <p className="text-3xl font-bold text-[#18181B] font-mono">{totalContactsBackup}</p>
          <p className="text-xs text-[#57534E]">Across all ledgers</p>
        </div>

        <div className="p-5 space-y-1.5 bg-white">
          <div className="flex items-center justify-between text-[#78716C] text-[11px] font-semibold uppercase tracking-[0.08em]">
            <span>Active Sheet Size</span>
            <HardDrive className="w-4 h-4 text-[#57534E]" />
          </div>
          <p className="text-3xl font-bold text-[#18181B] font-mono">
            {formatSize(activeLedgerFile?.size_bytes)}
          </p>
          <p className="text-xs text-[#78716C]">
            {activeLedgerFile?.contact_count || 0} active contacts
          </p>
        </div>
      </div>

      {/* Ledger Table */}
      {loading && ledgers.length === 0 ? (
        <div className="py-20 text-center space-y-3 exec-surface rounded-2xl">
          <div className="w-8 h-8 border-2 border-[#881337] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Loading spreadsheet archives...</p>
        </div>
      ) : error ? (
        <div className="exec-surface rounded-2xl p-12 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
          <h3 className="text-base font-bold text-[#111827]">{error}</h3>
          <button
            onClick={loadLedgers}
            className="btn-burgundy px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : ledgers.length === 0 ? (
        <div className="exec-surface rounded-2xl p-12 text-center space-y-3">
          <Database className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="font-serif-brand text-lg font-bold text-[#111827]">No Ledgers Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Save a contact to initialize your first active Google Sheets ledger automatically.
          </p>
        </div>
      ) : (
        <div className="exec-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-5">Ledger File</th>
                  <th className="py-3.5 px-5">Last Synced</th>
                  <th className="py-3.5 px-5">Contacts</th>
                  <th className="py-3.5 px-5">Size</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {ledgers.map((l) => (
                  <tr
                    key={l.filename}
                    className={`hover:bg-slate-50 transition ${l.is_active ? 'bg-rose-50/30' : ''
                      }`}
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center border ${l.is_active
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-100 border-slate-200 text-slate-500'
                            }`}
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-[#111827] text-sm">{l.filename}</div>
                          {l.is_active && (
                            <div className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider">
                              Current Active Ledger
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-5 font-mono text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {l.modified_time}
                      </span>
                    </td>

                    <td className="py-3.5 px-5">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono font-semibold text-[#111827]">
                        {l.contact_count}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 font-mono text-slate-500">
                      {formatSize(l.size_bytes)}
                    </td>

                    <td className="py-3.5 px-5">
                      {l.is_active ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FAF9F6] border border-[#D6D0C6] text-[#18181B] text-[11px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2F6B4F]" />
                          Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#F6F5F2] border border-[#E6E2DC] text-[#78716C] text-[11px] font-medium">
                          Archived
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={`${BACKEND_URL}/api/download-excel/${l.filename}`}
                          download
                          className="p-2 text-slate-500 hover:text-[#111827] hover:bg-slate-100 rounded-lg transition"
                          title="Download Excel (.xlsx)"
                        >
                          <Download className="w-4 h-4" />
                        </a>

                        {!l.is_active && (
                          <button
                            onClick={() => {
                              setRenamingFile(l.filename);
                              setNewLabel(
                                l.filename
                                  .replace('CardSnap_Contacts_', '')
                                  .replace('.xlsx', '')
                                  .replace('CardSnap_Contacts', '')
                              );
                            }}
                            className="p-2 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                            title="Rename Ledger"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}

                        {!l.is_active && (
                          <button
                            onClick={() => setActivatingFilename(l.filename)}
                            className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                            title="Activate as Current Directory"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}

                        {!l.is_active && (
                          <button
                            onClick={() => setDeletingFilename(l.filename)}
                            className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Delete Archived Ledger"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTIVATE MODAL */}
      {activatingFilename && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-serif-brand font-bold text-[#111827] text-lg">
              Activate Archived Ledger?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Setting <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-[#881337] break-all">{activatingFilename}</code> as active will automatically back up your current active sheet so no data is lost.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={actionLoading}
                onClick={() => setActivatingFilename(null)}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading}
                onClick={handleActivateConfirm}
                className="btn-burgundy px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
              >
                {actionLoading ? 'Activating...' : 'Activate Ledger'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deletingFilename && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif-brand font-bold text-[#111827] text-lg">
                Delete Archived Ledger?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                This will permanently remove{' '}
                <code className="bg-rose-50 px-1.5 py-0.5 rounded font-mono text-rose-800 break-all">
                  {deletingFilename}
                </code>{' '}
                from Google Sheets.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={actionLoading}
                onClick={() => setDeletingFilename(null)}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {actionLoading ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* START NEW SHEET MODAL */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-serif-brand font-bold text-[#111827] text-lg">
              Start Fresh Ledger?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your current active sheet will be archived as a separate worksheet tab, and a fresh blank <strong>Active Contacts</strong> tab will be initialized.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={actionLoading}
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading}
                onClick={handleResetLedger}
                className="btn-burgundy px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
              >
                {actionLoading ? 'Creating...' : 'Create Fresh Sheet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RENAME MODAL */}
      {renamingFile && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setRenamingFile(null);
          }}
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E6E2DC] rounded-2xl p-6 max-w-sm w-full max-h-[90dvh] overflow-y-auto overscroll-contain space-y-4 shadow-2xl">
            <div>
              <h3 className="font-serif-brand font-bold text-[#18181B] text-lg">Rename Ledger</h3>
              <p className="text-xs text-[#57534E] mt-0.5 break-all">Original: {renamingFile}</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#57534E] block">New Ledger Label</label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Delhi_Expo_2026"
                className="exec-input w-full rounded-lg px-3 py-2 text-base sm:text-xs"
              />
              <p className="text-[11px] text-[#78716C] font-mono">
                Saved as: CardSnap_Contacts_{newLabel || 'Label'}.xlsx
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={actionLoading}
                onClick={() => setRenamingFile(null)}
                className="px-4 py-2 bg-white border border-[#D6D0C6] text-[#57534E] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading || !newLabel.trim()}
                onClick={handleRenameConfirm}
                className="btn-burgundy px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? 'Renaming...' : 'Rename Ledger'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
