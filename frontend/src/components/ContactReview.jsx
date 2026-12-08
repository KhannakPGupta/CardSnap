import React, { useState } from 'react';
import { BACKEND_URL } from '../services/api';
import {
  User,
  Briefcase,
  Building,
  Phone,
  Mail,
  Globe,
  Link,
  MapPin,
  FileText,
  AlertTriangle,
  Save,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Terminal,
  CheckCircle2,
} from 'lucide-react';

export default function ContactReview({ scanData, previewUrl, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: scanData?.name?.value || '',
    job_title: scanData?.job_title?.value || '',
    company: scanData?.company?.value || '',
    phone: scanData?.phone?.value || '',
    email: scanData?.email?.value || '',
    website: scanData?.website?.value || '',
    linkedin: scanData?.linkedin?.value || '',
    address: scanData?.address?.value || '',
    notes: scanData?.notes?.value || '',
    image_path: scanData?.card_image_filename || '',
  });

  const [showRawOcr, setShowRawOcr] = useState(false);

  const confidences = {
    name: scanData?.name?.confidence ?? 1,
    job_title: scanData?.job_title?.confidence ?? 1,
    company: scanData?.company?.confidence ?? 1,
    phone: scanData?.phone?.confidence ?? 1,
    email: scanData?.email?.confidence ?? 1,
    website: scanData?.website?.confidence ?? 1,
    linkedin: scanData?.linkedin?.confidence ?? 1,
    address: scanData?.address?.confidence ?? 1,
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const fieldsConfig = [
    { key: 'name', label: 'Full Name', icon: User, placeholder: 'e.g. Aarav Mehta' },
    { key: 'job_title', label: 'Job Title', icon: Briefcase, placeholder: 'e.g. Founder & CEO' },
    { key: 'company', label: 'Company', icon: Building, placeholder: 'e.g. Apex Solutions' },
    { key: 'phone', label: 'Phone Number', icon: Phone, placeholder: 'e.g. +91 98765 43210' },
    { key: 'email', label: 'Work Email', icon: Mail, placeholder: 'e.g. aarav@company.com' },
    { key: 'website', label: 'Website', icon: Globe, placeholder: 'e.g. www.company.com' },
    { key: 'linkedin', label: 'LinkedIn', icon: Link, placeholder: 'e.g. linkedin.com/in/aarav' },
    { key: 'address', label: 'Office Address', icon: MapPin, placeholder: 'e.g. New Delhi, India' },
    { key: 'notes', label: 'Notes', icon: FileText, placeholder: 'Add meeting context or follow-up details...' },
  ];

  const cardPreviewSrc =
    previewUrl ||
    (scanData?.card_image_filename
      ? `${BACKEND_URL}/api/card-image/${scanData.card_image_filename}`
      : null);

  return (
    <div className="space-y-4">
      <div className={`grid grid-cols-1 ${cardPreviewSrc ? 'lg:grid-cols-12' : ''} gap-5 items-start`}>
        {/* Left: Verification Form */}
        <form
          onSubmit={handleSubmit}
          className={`${cardPreviewSrc ? 'lg:col-span-7' : ''} bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-5`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-serif-brand text-lg font-bold text-[#111827]">
                Review Extracted Details
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify or edit fields before saving to your Google Sheet.
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
              title="Scan another card"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {fieldsConfig.map(({ key, label, icon: Icon, placeholder }) => {
              const val = formData[key];
              const conf = confidences[key];
              const isLowConfidence = val && conf !== undefined && conf < 0.85;

              return (
                <div
                  key={key}
                  className={`space-y-1 text-left ${
                    key === 'notes' || key === 'address' ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-slate-400" />
                      {label}
                    </label>

                    {isLowConfidence ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        <AlertTriangle className="w-3 h-3" /> Check
                      </span>
                    ) : val ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified
                      </span>
                    ) : null}
                  </div>

                  <input
                    type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                    value={val}
                    onChange={(e) => handleChange(key, e.target.value)}
                    placeholder={placeholder}
                    className={`w-full bg-white border text-[#111827] placeholder-slate-400 rounded-lg px-3 py-2 text-xs focus:outline-none transition ${
                      isLowConfidence
                        ? 'border-amber-400 focus:border-amber-600'
                        : 'border-slate-300 focus:border-[#881337]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Raw OCR Debug Toggle */}
          {scanData?.raw_ocr && scanData.raw_ocr.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setShowRawOcr(!showRawOcr)}
                className="text-xs text-slate-500 hover:text-[#111827] flex items-center gap-1.5 transition py-1 font-medium cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-slate-400" />
                <span>{showRawOcr ? 'Hide detected OCR text' : 'View detected OCR text'}</span>
                {showRawOcr ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showRawOcr && (
                <div className="mt-2 p-3 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-700 max-h-40 overflow-y-auto space-y-1 text-left">
                  {scanData.raw_ocr.map((item, idx) => (
                    <div key={idx} className="flex justify-between border-b border-slate-100 pb-1 last:border-b-0">
                      <span>{item.text}</span>
                      <span className="text-slate-400 text-[10px]">
                        {(item.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs rounded-lg transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn-burgundy px-5 py-2.5 font-semibold rounded-lg text-xs flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Contact</span>
            </button>
          </div>
        </form>

        {/* Right: Scanned Card Reference Image */}
        {cardPreviewSrc && (
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="text-left">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Original Card Photo
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare extracted fields against your photo before saving.
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-2 flex items-center justify-center min-h-[220px]">
              <img
                src={cardPreviewSrc}
                alt="Scanned Business Card"
                className="max-h-[300px] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
