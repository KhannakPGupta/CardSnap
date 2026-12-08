import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Building,
  Briefcase,
  Phone,
  Mail,
  Globe,
  Link,
  MapPin,
  FileText,
  Check,
  ArrowRight,
  GitMerge,
  User,
} from 'lucide-react';
import { fetchDuplicates, mergeDuplicates } from '../services/api';

export default function SmartMerge({ isOpen, onClose, onMerged }) {
  const [clusters, setClusters] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedFields, setSelectedFields] = useState({
    name: '',
    job_title: '',
    company: '',
    phone: '',
    email: '',
    website: '',
    linkedin: '',
    address: '',
    notes: '',
    image_path: '',
  });

  const [fieldSource, setFieldSource] = useState({});

  const loadClusters = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDuplicates();
      setClusters(data.duplicates || []);
      setCurrentIndex(0);
    } catch (err) {
      setError('Failed to check for duplicate contacts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadClusters();
    }
  }, [isOpen]);

  const currentCluster = clusters[currentIndex];

  useEffect(() => {
    if (currentCluster && currentCluster.contacts && currentCluster.contacts.length > 0) {
      const primary = currentCluster.contacts[0];
      const initialFields = {};
      const initialSource = {};

      const keys = [
        'name',
        'job_title',
        'company',
        'phone',
        'email',
        'website',
        'linkedin',
        'address',
        'notes',
        'image_path',
      ];
      keys.forEach((key) => {
        const contactWithValue = currentCluster.contacts.find((c) => c[key]);
        const bestValue = contactWithValue ? contactWithValue[key] : primary[key] || '';
        const bestSourceId = contactWithValue ? contactWithValue.id : primary.id;

        initialFields[key] = bestValue;
        initialSource[key] = bestSourceId;
      });

      setSelectedFields(initialFields);
      setFieldSource(initialSource);
    }
  }, [currentCluster]);

  if (!isOpen) return null;

  const handleSelectFieldVal = (key, val, contactId) => {
    setSelectedFields((prev) => ({ ...prev, [key]: val }));
    setFieldSource((prev) => ({ ...prev, [key]: contactId }));
  };

  const handleFieldChange = (key, val) => {
    setSelectedFields((prev) => ({ ...prev, [key]: val }));
    setFieldSource((prev) => ({ ...prev, [key]: 'custom' }));
  };

  const handleMerge = async () => {
    if (!currentCluster) return;

    const targetContact = currentCluster.contacts[0];
    const targetRowId = targetContact.id;
    const duplicateRowIds = currentCluster.contacts
      .map((c) => c.id)
      .filter((id) => id !== targetRowId);

    try {
      setLoading(true);
      await mergeDuplicates(targetRowId, duplicateRowIds, selectedFields);

      const newClusters = [...clusters];
      newClusters.splice(currentIndex, 1);
      setClusters(newClusters);

      if (currentIndex >= newClusters.length && newClusters.length > 0) {
        setCurrentIndex(newClusters.length - 1);
      }

      onMerged();
    } catch (err) {
      alert('Merge failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-brand text-xl font-bold text-[#111827] flex items-center gap-2">
                <span>Smart Duplicate Merge</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-sans font-semibold">
                  {clusters.length} group{clusters.length === 1 ? '' : 's'}
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Consolidate overlapping contacts sharing the same phone, email, or similar name.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading && clusters.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#881337] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500">Checking directory for duplicate contacts...</p>
          </div>
        ) : error ? (
          <div className="py-12 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
            <p className="text-sm text-slate-700">{error}</p>
            <button
              onClick={loadClusters}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : clusters.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif-brand text-lg font-bold text-[#111827]">
                Directory Is Clean
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No duplicate contacts were found in your active ledger.
              </p>
            </div>
            <button
              onClick={onClose}
              className="btn-charcoal px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Return to Directory
            </button>
          </div>
        ) : (
          <div className="flex-1 space-y-5">
            {/* Cluster Nav */}
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#881337]">
                  Group {currentIndex + 1} of {clusters.length}
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-600">
                  Matched by <strong>{currentCluster.type}</strong>: "{currentCluster.value}"
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex(currentIndex - 1)}
                  className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-700" />
                </button>
                <button
                  disabled={currentIndex === clusters.length - 1}
                  onClick={() => setCurrentIndex(currentIndex + 1)}
                  className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 text-slate-700" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Candidates */}
              <div className="lg:col-span-8 space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Duplicate Records
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any field below to select which value to keep in the merged contact.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {currentCluster.contacts.map((contact, idx) => (
                    <div
                      key={contact.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center font-mono font-bold text-xs">
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-[#111827] text-sm truncate">
                            {contact.name || 'Unnamed'}
                          </h4>
                          <p className="text-[10px] text-slate-500 font-mono">Row {contact.id}</p>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs">
                        {[
                          { key: 'name', label: 'Name', icon: User },
                          { key: 'job_title', label: 'Job Title', icon: Briefcase },
                          { key: 'company', label: 'Company', icon: Building },
                          { key: 'phone', label: 'Phone', icon: Phone },
                          { key: 'email', label: 'Email', icon: Mail },
                          { key: 'website', label: 'Website', icon: Globe },
                          { key: 'linkedin', label: 'LinkedIn', icon: Link },
                          { key: 'address', label: 'Address', icon: MapPin },
                          { key: 'notes', label: 'Notes', icon: FileText },
                        ].map(({ key, label, icon: Icon }) => {
                          const val = contact[key] || '';
                          const isSelected =
                            selectedFields[key] === val && fieldSource[key] === contact.id;

                          return (
                            <div key={key} className="space-y-0.5 text-left">
                              <span className="text-[10px] font-semibold text-slate-400 uppercase">
                                {label}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleSelectFieldVal(key, val, contact.id)}
                                disabled={!val}
                                className={`w-full p-2 rounded-lg border text-left flex items-center gap-2 transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-rose-50 border-[#881337] text-[#881337] font-medium'
                                    : val
                                    ? 'bg-white border-slate-200 hover:border-slate-400 text-slate-700'
                                    : 'bg-slate-100/60 border-dashed border-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5 shrink-0 opacity-70" />
                                <span className="truncate flex-1">{val || 'Empty'}</span>
                                {isSelected && (
                                  <span className="w-4 h-4 rounded-full bg-[#881337] text-white flex items-center justify-center shrink-0">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Consolidated Preview */}
              <div className="lg:col-span-4 bg-slate-50 border border-slate-200 p-5 rounded-xl space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#881337]">
                    Final Merged Record
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Fine-tune any field before consolidating into one row.
                  </p>
                </div>

                <div className="space-y-2.5 text-xs">
                  {[
                    { key: 'name', label: 'Name' },
                    { key: 'job_title', label: 'Job Title' },
                    { key: 'company', label: 'Company' },
                    { key: 'phone', label: 'Phone' },
                    { key: 'email', label: 'Email' },
                    { key: 'website', label: 'Website' },
                    { key: 'linkedin', label: 'LinkedIn' },
                    { key: 'address', label: 'Address' },
                  ].map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <label className="text-[10px] font-semibold text-slate-500 uppercase">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={selectedFields[key]}
                        onChange={(e) => handleFieldChange(key, e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-[#111827] focus:outline-none focus:border-[#881337] transition"
                      />
                    </div>
                  ))}

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500 uppercase">
                      Notes
                    </label>
                    <textarea
                      value={selectedFields.notes}
                      onChange={(e) => handleFieldChange('notes', e.target.value)}
                      rows={2}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-[#111827] focus:outline-none focus:border-[#881337] transition resize-none"
                    />
                  </div>
                </div>

                <button
                  onClick={handleMerge}
                  disabled={loading}
                  className="btn-burgundy w-full py-2.5 font-semibold text-xs rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Merge Into One Contact</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
