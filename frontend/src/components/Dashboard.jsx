import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Download,
  Phone,
  Mail,
  ExternalLink,
  Trash2,
  Edit3,
  Users,
  Building,
  MapPin,
  Columns2,
  LayoutGrid,
  Plus,
  Copy,
  Check,
  RefreshCw,
  X,
  Globe,
  Link as LinkIcon,
  FileText,
  Camera,
  Upload,
  GitMerge,
  FileSpreadsheet,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  Briefcase,
  Calendar,
} from 'lucide-react';
import {
  fetchContacts,
  updateContact,
  deleteContact,
  resetContactsSheet,
  saveContact,
  fetchDuplicates,
  BACKEND_URL,
} from '../services/api';
import SmartMerge from './SmartMerge';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';

function getInitials(name, company) {
  const src = (name || company || 'CS').trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

function normalizeExternalUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function downloadSingleVCard(contact) {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${contact.name || ''}`,
    contact.company ? `ORG:${contact.company}` : '',
    contact.job_title ? `TITLE:${contact.job_title}` : '',
    contact.phone ? `TEL;TYPE=CELL:${contact.phone}` : '',
    contact.email ? `EMAIL:${contact.email}` : '',
    contact.website ? `URL:${normalizeExternalUrl(contact.website)}` : '',
    contact.address ? `ADR:;;${contact.address};;;;` : '',
    contact.notes ? `NOTE:${contact.notes}` : '',
    'END:VCARD',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(contact.name || 'contact').replace(/[^a-z0-9]/gi, '_')}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const EMPTY_CONTACT = {
  name: '',
  job_title: '',
  company: '',
  phone: '',
  email: '',
  website: '',
  linkedin: '',
  address: '',
  notes: '',
};

export default function Dashboard({
  initialContacts = [],
  onScanNew,
  onTakePhoto,
  onContactsChanged,
  googleSheetsConfigured,
  spreadsheetId,
  activeLedgerName = 'Active Contacts',
}) {
  const [contacts, setContacts] = useState(initialContacts);
  const [loading, setLoading] = useState(initialContacts.length === 0);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('split');
  const [selectedId, setSelectedId] = useState(initialContacts[0]?.id ?? null);
  const [mobileDetailContact, setMobileDetailContact] = useState(null);
  const [copiedEmails, setCopiedEmails] = useState(false);

  const [editingContact, setEditingContact] = useState(null);
  const [newContact, setNewContact] = useState(null);
  const [deletingContact, setDeletingContact] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [savingAction, setSavingAction] = useState(false);

  const [duplicateClusters, setDuplicateClusters] = useState([]);
  const [showMergeWizard, setShowMergeWizard] = useState(false);

  useBodyScrollLock(Boolean(mobileDetailContact || deletingContact || showResetConfirm));

  const loadDuplicates = async () => {
    try {
      const data = await fetchDuplicates();
      setDuplicateClusters(data.duplicates || []);
    } catch (err) {
      console.error('Failed to load duplicates:', err);
    }
  };

  const loadContacts = async () => {
    setLoading(true);
    try {
      const data = await fetchContacts();
      const list = data.contacts || [];
      setContacts(list);
      if (list.length > 0) {
        setSelectedId((prev) => (list.some((c) => c.id === prev) ? prev : list[0].id));
      } else {
        setSelectedId(null);
      }
      await loadDuplicates();
    } catch (err) {
      console.error('Failed to load contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) =>
      [c.name, c.company, c.job_title, c.email, c.phone, c.address, c.notes].some((field) =>
        (field || '').toLowerCase().includes(q)
      )
    );
  }, [contacts, search]);

  const activeContact = useMemo(() => {
    if (filteredContacts.length === 0) return null;
    return filteredContacts.find((c) => c.id === selectedId) || filteredContacts[0];
  }, [filteredContacts, selectedId]);

  const uniqueCompanies = useMemo(() => {
    const set = new Set();
    contacts.forEach((c) => {
      if (c.company && c.company.trim()) set.add(c.company.trim().toLowerCase());
    });
    return set.size;
  }, [contacts]);

  const handleCopyEmails = () => {
    const emails = filteredContacts
      .map((c) => c.email)
      .filter(Boolean)
      .join(', ');
    if (!emails) {
      alert('No email addresses found in the current view.');
      return;
    }
    navigator.clipboard.writeText(emails);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 2000);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingContact) return;
    setSavingAction(true);
    try {
      await updateContact(editingContact.id, editingContact);
      setEditingContact(null);
      setMobileDetailContact(null);
      await loadContacts();
      if (onContactsChanged) onContactsChanged();
    } catch (err) {
      alert(err.message || 'Failed to update contact.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleAddManual = async (e) => {
    e.preventDefault();
    if (!newContact) return;
    setSavingAction(true);
    try {
      await saveContact(newContact);
      setNewContact(null);
      await loadContacts();
      if (onContactsChanged) onContactsChanged();
    } catch (err) {
      alert(err.message || 'Failed to add contact.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingContact) return;
    setSavingAction(true);
    try {
      await deleteContact(deletingContact.id);
      setDeletingContact(null);
      setMobileDetailContact(null);
      await loadContacts();
      if (onContactsChanged) onContactsChanged();
    } catch (err) {
      alert(err.message || 'Failed to delete contact.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleResetSheet = async () => {
    setSavingAction(true);
    try {
      await resetContactsSheet();
      setShowResetConfirm(false);
      await loadContacts();
      if (onContactsChanged) onContactsChanged();
    } catch (err) {
      alert(err.message || 'Failed to archive and reset sheet.');
    } finally {
      setSavingAction(false);
    }
  };

  const sheetUrl =
    googleSheetsConfigured && spreadsheetId
      ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
      : null;

  const renderDossierContent = (contact, isModal = false) => {
    if (!contact) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-10 text-[#78716C] space-y-2">
          <Users className="w-8 h-8 text-[#D6D0C6]" />
          <p className="text-sm font-semibold text-[#57534E]">Select a contact to view details</p>
          <p className="text-xs text-[#78716C]">
            Click any record on the left to inspect phone, email, address, and quick actions.
          </p>
        </div>
      );
    }

    return (
      <div className="flex flex-col justify-between h-full">
        <div className="space-y-6">
          {/* Eyebrow + Identity Header */}
          <div className="space-y-3 pb-5 border-b border-[#E6E2DC]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716C]">
                Contact Dossier
              </span>
              <div className="flex items-center gap-2">
                {contact.date_added && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-white border border-[#E6E2DC] text-[#57534E]">
                    <Calendar className="w-3 h-3 text-[#78716C]" />
                    <span>Added {contact.date_added}</span>
                  </span>
                )}
                {isModal && (
                  <button
                    onClick={() => setMobileDetailContact(null)}
                    aria-label="Close contact details"
                    className="p-1.5 rounded-lg text-[#78716C] hover:text-[#18181B] hover:bg-[#E6E2DC]/60 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 min-w-0">
              <div className="w-13 h-13 rounded-xl bg-[#18181B] text-white font-serif-brand font-bold text-lg flex items-center justify-center shrink-0 shadow-xs">
                {getInitials(contact.name, contact.company)}
              </div>
              <div className="min-w-0">
                <h2 className="font-serif-brand text-2xl font-bold text-[#18181B] truncate leading-tight">
                  {contact.name || 'Unnamed Contact'}
                </h2>
                <p className="text-xs text-[#57534E] mt-1 flex flex-wrap items-center gap-1.5">
                  {contact.job_title && <span>{contact.job_title}</span>}
                  {contact.job_title && contact.company && <span className="text-[#D6D0C6]">•</span>}
                  {contact.company && (
                    <span className="font-semibold text-[#18181B]">{contact.company}</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Structured Contact Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-white border border-[#E6E2DC]">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C] flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-[#A8A29E]" /> Direct Phone
              </div>
              {contact.phone ? (
                <a
                  href={`tel:${contact.phone}`}
                  className="font-mono font-semibold text-[#18181B] hover:text-[#7F1D3A] mt-1.5 block truncate"
                >
                  {contact.phone}
                </a>
              ) : (
                <p className="text-[#A8A29E] mt-1.5 italic">Not recorded</p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E6E2DC]">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C] flex items-center gap-1.5">
                <Mail className="w-3 h-3 text-[#A8A29E]" /> Work Email
              </div>
              {contact.email ? (
                <a
                  href={`mailto:${contact.email}`}
                  className="font-semibold text-[#7F1D3A] hover:underline mt-1.5 block truncate"
                >
                  {contact.email}
                </a>
              ) : (
                <p className="text-[#A8A29E] mt-1.5 italic">Not recorded</p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E6E2DC]">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C] flex items-center gap-1.5">
                <Globe className="w-3 h-3 text-[#A8A29E]" /> Website
              </div>
              {contact.website ? (
                <a
                  href={normalizeExternalUrl(contact.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#18181B] hover:text-[#7F1D3A] mt-1.5 inline-flex items-center gap-1 truncate max-w-full"
                >
                  <span className="truncate">{contact.website}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 text-[#A8A29E]" />
                </a>
              ) : (
                <p className="text-[#A8A29E] mt-1.5 italic">Not recorded</p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E6E2DC]">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C] flex items-center gap-1.5">
                <LinkIcon className="w-3 h-3 text-[#A8A29E]" /> LinkedIn
              </div>
              {contact.linkedin ? (
                <a
                  href={normalizeExternalUrl(contact.linkedin)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#18181B] hover:text-[#7F1D3A] mt-1.5 inline-flex items-center gap-1 truncate max-w-full"
                >
                  <span className="truncate">{contact.linkedin}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 text-[#A8A29E]" />
                </a>
              ) : (
                <p className="text-[#A8A29E] mt-1.5 italic">Not recorded</p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E6E2DC] sm:col-span-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C] flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-[#A8A29E]" /> Office Address
              </div>
              <p
                className={`mt-1.5 leading-relaxed ${
                  contact.address ? 'text-[#18181B] font-medium' : 'text-[#A8A29E] italic'
                }`}
              >
                {contact.address || 'No address recorded'}
              </p>
            </div>

            {contact.notes && (
              <div className="p-3.5 rounded-xl bg-white border border-[#E6E2DC] sm:col-span-2">
                <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C] flex items-center gap-1.5">
                  <FileText className="w-3 h-3 text-[#A8A29E]" /> Notes
                </div>
                <p className="mt-1.5 text-[#57534E] leading-relaxed">{contact.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom 1-Click Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-5 mt-6 border-t border-[#E6E2DC] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {contact.phone && (
              <a
                href={`tel:${contact.phone}`}
                className="btn-charcoal px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call</span>
              </a>
            )}
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#18181B] font-semibold inline-flex items-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5 text-[#78716C]" />
                <span>Email</span>
              </a>
            )}
            <button
              onClick={() => downloadSingleVCard(contact)}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#18181B] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#78716C]" />
              <span>vCard</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditingContact({ ...contact })}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#18181B] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#78716C]" />
              <span>Edit</span>
            </button>
            <button
              onClick={() => setDeletingContact(contact)}
              className="px-3.5 py-2 rounded-lg bg-[#FDF2F4] hover:bg-[#FCE7EB] border border-[#F2CCD5] text-[#7F1D3A] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Connected Unified Executive Workspace Card (Action Strip + Directory Seamlessly Joined) */}
      <section className="exec-surface rounded-2xl overflow-hidden">
        {/* Top Segmented Quick Action Strip (2x2 on tablet/laptop, 4-col on wide desktop — never cramped) */}
        <div
          aria-label="Quick actions"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border-b border-[#E6E2DC] bg-white"
        >
          {/* Action 1: Take Photo */}
          <button
            onClick={onTakePhoto}
            className="text-left px-5 py-4 hover:bg-[#FDF2F4]/60 transition group cursor-pointer flex items-center justify-between gap-3 border-b sm:border-r xl:border-b-0 border-[#E6E2DC]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#7F1D3A]">Take Photo</div>
                <p className="text-[11px] text-[#57534E] mt-0.5 leading-snug">
                  Click a picture for instant OCR
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#7F1D3A] shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Action 2: Upload Card Image */}
          <button
            onClick={onScanNew}
            className="text-left px-5 py-4 hover:bg-[#FAF9F6] transition group cursor-pointer flex items-center justify-between gap-3 border-b xl:border-b-0 xl:border-r border-[#E6E2DC]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#FAF9F6] border border-[#E6E2DC] text-[#18181B] flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#18181B]">Upload Card Image</div>
                <p className="text-[11px] text-[#57534E] mt-0.5 leading-snug">
                  JPG, PNG, WEBP, HEIC or webcam
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#A8A29E] shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Action 3: Review Duplicates */}
          <button
            onClick={() => setShowMergeWizard(true)}
            className={`text-left px-5 py-4 transition group cursor-pointer flex items-center justify-between gap-3 border-b sm:border-b-0 sm:border-r border-[#E6E2DC] ${
              duplicateClusters.length > 0
                ? 'bg-[#FDF8EC]/70 hover:bg-[#FDF8EC]'
                : 'hover:bg-[#FAF9F6]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                  duplicateClusters.length > 0
                    ? 'bg-white border-[#EAD5A2] text-[#92400E]'
                    : 'bg-[#FAF9F6] border-[#E6E2DC] text-[#57534E]'
                }`}
              >
                <GitMerge className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div
                  className={`text-xs font-bold flex items-center gap-1.5 ${
                    duplicateClusters.length > 0 ? 'text-[#92400E]' : 'text-[#18181B]'
                  }`}
                >
                  <span>Review Duplicates</span>
                  {duplicateClusters.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#EAD5A2]/70 text-[#78350F]">
                      {duplicateClusters.length}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#57534E] mt-0.5 leading-snug">
                  {duplicateClusters.length > 0
                    ? `${duplicateClusters.length} group${duplicateClusters.length > 1 ? 's' : ''} ready to merge`
                    : 'No duplicates detected'}
                </p>
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform ${
                duplicateClusters.length > 0 ? 'text-[#B45309]' : 'text-[#A8A29E]'
              }`}
            />
          </button>

          {/* Action 4: Sheet & Exports */}
          <div className="px-5 py-4 bg-white flex flex-col justify-center gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#18181B] flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#57534E]" />
                <span>Sheet &amp; Exports</span>
              </span>
              <span className="text-[11px] text-[#78716C] font-mono">{contacts.length} rows</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold flex-wrap">
              {sheetUrl && (
                <a
                  href={sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-[#FAF9F6] hover:bg-[#F3F0EA] text-[#18181B] border border-[#D6D0C6] inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2F6B4F]" />
                  <span>Sheet</span>
                  <ExternalLink className="w-3 h-3 text-[#78716C]" />
                </a>
              )}
              <a
                href={`${BACKEND_URL}/api/download-excel`}
                download
                className="px-2.5 py-1 rounded-md bg-[#FAF9F6] hover:bg-[#F3F0EA] text-[#18181B] border border-[#E6E2DC] inline-flex items-center gap-1 transition whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[#78716C]" />
                <span>Excel</span>
              </a>
              <a
                href={`${BACKEND_URL}/api/download-vcard`}
                download
                className="px-2.5 py-1 rounded-md bg-[#FAF9F6] hover:bg-[#F3F0EA] text-[#18181B] border border-[#E6E2DC] inline-flex items-center gap-1 transition whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[#78716C]" />
                <span>vCard</span>
              </a>
            </div>
          </div>
        </div>

        {/* Directory Command Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#E6E2DC] bg-[#FAF9F6]/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${contacts.length} contacts, companies, cities...`}
                className="w-full pl-9 pr-8 py-2 text-xs rounded-lg bg-white border border-[#D6D0C6] text-[#18181B] placeholder-[#A8A29E] focus:outline-none focus:border-[#7F1D3A] transition"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#57534E] pl-3 border-l border-[#E6E2DC]">
              <Building className="w-3.5 h-3.5 text-[#78716C]" />
              <span>
                <strong className="text-[#18181B]">{uniqueCompanies}</strong> organizations in{' '}
                <strong className="text-[#18181B]">{activeLedgerName}</strong>
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setNewContact({ ...EMPTY_CONTACT })}
              className="px-3 py-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#18181B] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Manual</span>
            </button>

            <button
              onClick={handleCopyEmails}
              className="px-3 py-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#57534E] font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedEmails ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#2F6B4F]" />
                  <span className="text-[#18181B] font-semibold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#78716C]" />
                  <span>Copy Emails</span>
                </>
              )}
            </button>

            <button
              onClick={() => setShowResetConfirm(true)}
              className="px-3 py-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#57534E] font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
              title="Archive current active sheet and start fresh"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#78716C]" />
              <span className="hidden sm:inline">New Sheet</span>
            </button>

            <button
              onClick={loadContacts}
              aria-label="Refresh contacts"
              className="p-2 rounded-lg bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#57534E] transition cursor-pointer"
              title="Refresh contacts"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {/* Split / Cards View Switcher */}
            <div className="flex items-center bg-[#EDEAE4] p-0.5 rounded-lg border border-[#E6E2DC]">
              <button
                onClick={() => setViewMode('split')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#78716C] hover:text-[#18181B]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-[#78716C] hover:text-[#18181B]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        {loading && contacts.length === 0 ? (
          <div className="py-24 text-center space-y-3 bg-white">
            <div className="w-8 h-8 border-2 border-[#7F1D3A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-medium text-[#78716C]">Loading your contact directory...</p>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="py-20 px-6 text-center space-y-4 bg-white">
            <div className="w-12 h-12 rounded-xl bg-[#FAF9F6] border border-[#E6E2DC] flex items-center justify-center mx-auto text-[#78716C]">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif-brand text-lg font-bold text-[#18181B]">
                {search ? 'No matching contacts' : 'Your contact directory is empty'}
              </h3>
              <p className="text-xs text-[#57534E] max-w-sm mx-auto">
                {search
                  ? `No records matched "${search}". Try another name, company, or phone number.`
                  : 'Click a picture of a business card or upload an image to populate your spreadsheet automatically.'}
              </p>
            </div>
            {!search && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  onClick={onTakePhoto}
                  className="btn-burgundy px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Take Photo</span>
                </button>
                <button
                  onClick={onScanNew}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#FAF9F6] border border-[#D6D0C6] text-[#18181B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Card Image</span>
                </button>
              </div>
            )}
          </div>
        ) : viewMode === 'split' ? (
          /* SWISS CORPORATE MASTER-DETAIL SPLIT VIEW */
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px] bg-white">
            {/* Left Contact List (5 cols) */}
            <div className="lg:col-span-5 lg:border-r border-[#E6E2DC] flex flex-col">
              <div className="px-5 py-2.5 bg-[#FAF9F6]/60 border-b border-[#E6E2DC] flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-[#78716C]">
                <span>
                  {filteredContacts.length} {filteredContacts.length === 1 ? 'Contact' : 'Contacts'}
                </span>
                <span>{activeLedgerName}</span>
              </div>

              <div className="divide-y divide-[#F0EDE6] lg:max-h-[600px] lg:overflow-y-auto flex-1">
                {filteredContacts.map((contact) => {
                  const isSelected = activeContact?.id === contact.id;
                  return (
                    <button
                      key={contact.id}
                      onClick={() => {
                        setSelectedId(contact.id);
                        if (window.innerWidth < 1024) {
                          setMobileDetailContact(contact);
                        }
                      }}
                      className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition cursor-pointer border-l-[3px] ${
                        isSelected
                          ? 'bg-[#FAF9F6] border-l-[#7F1D3A]'
                          : 'border-l-transparent hover:bg-[#FAF9F6]/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? 'bg-[#18181B] text-white border-[#18181B]'
                              : 'bg-[#F6F5F2] text-[#57534E] border-[#E6E2DC]'
                          }`}
                        >
                          {getInitials(contact.name, contact.company)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#18181B] truncate">
                            {contact.name || 'Unnamed Contact'}
                          </p>
                          <p className="text-xs text-[#78716C] truncate mt-0.5">
                            {[contact.company, contact.job_title].filter(Boolean).join(' • ') ||
                              contact.email ||
                              contact.phone ||
                              'No organization'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#7F1D3A]' : 'text-[#D6D0C6]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Executive Dossier (7 cols — Desktop) */}
            <div className="hidden lg:block lg:col-span-7 p-6 sm:p-7 bg-[#FAF9F6]">
              {renderDossierContent(activeContact, false)}
            </div>
          </div>
        ) : (
          /* EXECUTIVE BUSINESS CARD GRID VIEW */
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 bg-[#FAF9F6]">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className="exec-card rounded-xl p-4.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#18181B] text-white font-serif-brand font-bold text-sm flex items-center justify-center shrink-0">
                        {getInitials(contact.name, contact.company)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif-brand text-base font-bold text-[#18181B] truncate">
                          {contact.name || 'Unnamed Contact'}
                        </h3>
                        <p className="text-xs text-[#78716C] truncate">
                          {contact.job_title || 'Contact'}
                        </p>
                      </div>
                    </div>
                    {contact.company && (
                      <span className="px-2 py-0.5 rounded-md bg-[#F6F5F2] border border-[#E6E2DC] text-[#57534E] text-[11px] font-medium max-w-[120px] truncate shrink-0">
                        {contact.company}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-[#57534E] pt-2.5 border-t border-[#F0EDE6]">
                    {contact.phone && (
                      <div className="flex items-center gap-2 font-mono text-[#18181B] truncate">
                        <Phone className="w-3.5 h-3.5 text-[#A8A29E] shrink-0" />
                        <span className="truncate">{contact.phone}</span>
                      </div>
                    )}
                    {contact.email && (
                      <div className="flex items-center gap-2 text-[#7F1D3A] font-medium truncate">
                        <Mail className="w-3.5 h-3.5 text-[#A8A29E] shrink-0" />
                        <span className="truncate">{contact.email}</span>
                      </div>
                    )}
                    {contact.address && (
                      <div className="flex items-center gap-2 text-[#78716C] truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#A8A29E] shrink-0" />
                        <span className="truncate">{contact.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#F0EDE6] text-xs">
                  <span className="text-[11px] text-[#A8A29E]">{contact.date_added || ''}</span>
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => downloadSingleVCard(contact)}
                      className="text-[#57534E] hover:text-[#18181B] font-medium cursor-pointer"
                    >
                      vCard
                    </button>
                    <button
                      onClick={() => setEditingContact({ ...contact })}
                      className="text-[#7F1D3A] hover:underline font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeletingContact(contact)}
                      className="text-[#991B1B] hover:underline font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MOBILE CONTACT DOSSIER MODAL */}
      {mobileDetailContact && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailContact(null);
          }}
          className="lg:hidden fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Contact details"
            className="bg-[#FAF9F6] border border-[#E6E2DC] rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain shadow-2xl"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {renderDossierContent(mobileDetailContact, true)}
          </div>
        </div>
      )}

      {/* EDIT CONTACT MODAL */}
      {editingContact && (
        <ContactFormModal
          title="Edit Contact Record"
          subtitle="Changes are saved directly to your active Google Sheet."
          contact={editingContact}
          onChange={setEditingContact}
          onSubmit={handleSaveEdit}
          onClose={() => setEditingContact(null)}
          saving={savingAction}
          submitLabel="Save Changes"
        />
      )}

      {/* ADD MANUAL CONTACT MODAL */}
      {newContact && (
        <ContactFormModal
          title="Add Contact Manually"
          subtitle="Enter business card details directly into your active ledger."
          contact={newContact}
          onChange={setNewContact}
          onSubmit={handleAddManual}
          onClose={() => setNewContact(null)}
          saving={savingAction}
          submitLabel="Save Contact"
        />
      )}

      {/* DELETE CONFIRM MODAL */}
      {deletingContact && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E2DC] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif-brand text-lg font-bold text-[#18181B]">Delete Contact?</h3>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Are you sure you want to remove{' '}
                <strong className="text-[#18181B]">{deletingContact.name || 'this contact'}</strong>{' '}
                from your active Google Sheet? This cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                disabled={savingAction}
                onClick={() => setDeletingContact(null)}
                className="px-4 py-2 rounded-lg border border-[#D6D0C6] bg-white text-[#57534E] text-xs font-semibold hover:bg-[#FAF9F6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={savingAction}
                onClick={handleConfirmDelete}
                className="btn-burgundy px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {savingAction ? 'Deleting...' : 'Delete Contact'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVE & START FRESH SHEET CONFIRM MODAL */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E2DC] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#FAF9F6] border border-[#E6E2DC] text-[#18181B] flex items-center justify-center">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif-brand text-lg font-bold text-[#18181B]">
                Archive &amp; Start Fresh Sheet?
              </h3>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Your current active contacts will be safely archived as a separate worksheet tab in
                Google Sheets, and a clean blank <strong>Active Contacts</strong> tab will be
                created.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                disabled={savingAction}
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-[#D6D0C6] bg-white text-[#57534E] text-xs font-semibold hover:bg-[#FAF9F6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={savingAction}
                onClick={handleResetSheet}
                className="btn-burgundy px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {savingAction ? 'Archiving...' : 'Start Fresh Sheet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMART DUPLICATE MERGE WIZARD */}
      <SmartMerge
        isOpen={showMergeWizard}
        onClose={() => setShowMergeWizard(false)}
        onMerged={() => {
          loadContacts();
          if (onContactsChanged) onContactsChanged();
        }}
      />
    </div>
  );
}

function ContactFormModal({
  title,
  subtitle,
  contact,
  onChange,
  onSubmit,
  onClose,
  saving,
  submitLabel,
}) {
  useBodyScrollLock(true);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const fields = [
    { key: 'name', label: 'Full Name', placeholder: 'e.g. Aarav Mehta', icon: Users },
    { key: 'job_title', label: 'Job Title', placeholder: 'e.g. Managing Director', icon: Briefcase },
    { key: 'company', label: 'Company', placeholder: 'e.g. Apex Solutions', icon: Building },
    { key: 'phone', label: 'Phone', placeholder: 'e.g. +91 98765 43210', icon: Phone },
    { key: 'email', label: 'Email', placeholder: 'e.g. aarav@company.com', icon: Mail },
    { key: 'website', label: 'Website', placeholder: 'e.g. www.company.com', icon: Globe },
    { key: 'linkedin', label: 'LinkedIn', placeholder: 'e.g. linkedin.com/in/aarav', icon: LinkIcon },
    { key: 'address', label: 'Office Address', placeholder: 'City, State, Postal Code', icon: MapPin, full: true },
    { key: 'notes', label: 'Notes', placeholder: 'Conference met at, follow-up items...', icon: FileText, full: true },
  ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <form
        onSubmit={onSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-white border border-[#E6E2DC] rounded-t-2xl sm:rounded-2xl max-w-xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="shrink-0 flex items-start justify-between border-b border-[#E6E2DC] px-5 sm:px-6 py-4 bg-white">
          <div>
            <h3 className="font-serif-brand text-xl font-bold text-[#18181B]">{title}</h3>
            <p className="text-xs text-[#57534E] mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#78716C] hover:text-[#18181B] hover:bg-[#FAF9F6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {fields.map(({ key, label, placeholder, full }) => (
            <div key={key} className={`space-y-1 ${full ? 'sm:col-span-2' : ''}`}>
              <label className="text-[11px] font-semibold text-[#57534E] block">{label}</label>
              <input
                type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                value={contact[key] || ''}
                onChange={(e) => onChange({ ...contact, [key]: e.target.value })}
                placeholder={placeholder}
                className="exec-input w-full px-3 py-2 rounded-lg text-base sm:text-xs placeholder-[#A8A29E]"
              />
            </div>
          ))}
        </div>

        <div className="shrink-0 flex items-center justify-end gap-2 px-5 sm:px-6 py-3.5 border-t border-[#E6E2DC] bg-[#FAF9F6]">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D6D0C6] bg-white text-[#57534E] text-xs font-semibold hover:bg-[#F3F0EA] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-burgundy px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            {saving ? 'Saving...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
