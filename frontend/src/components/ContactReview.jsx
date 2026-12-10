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
  Image as ImageIcon,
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
  const [showMobilePhoto, setShowMobilePhoto] = useState(true);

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
      {/* Compact Collapsible Card Reference on Mobile (< lg) */}
      {cardPreviewSrc && (
        <div className="lg:hidden bg-[#FAF9F6] border border-[#E6E2DC] rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMobilePhoto((prev) => !prev)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#18181B] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ImageIcon className="w-3.5 h-3.5 text-[#7F1D3A]" />
              <span>Original Card Photo</span>
            </span>
            {showMobilePhoto ? (
              <ChevronUp className="w-4 h-4 text-[#78716C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#78716C]" />
            )}
          </button>
          {showMobilePhoto && (
            <div className="px-3 pb-3">
              <div className="bg-white rounded-lg border border-[#E6E2DC] p-2 flex items-center justify-center">
                <img
                  src={cardPreviewSrc}
                  alt="Scanned Business Card"
                  className="max-h-44 w-auto object-contain rounded"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 ${cardPreviewSrc ? 'lg:grid-cols-12' : ''} gap-5 items-start`}>
        {/* Left: Verification Form */}
        <form
          onSubmit={handleSubmit}
          className={`${cardPreviewSrc ? 'lg:col-span-7' : ''} bg-[#FAF9F6] border border-[#E6E2DC] rounded-2xl p-4 sm:p-5 space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-[#E6E2DC] pb-3.5">
            <div>
              <h3 className="font-serif-brand text-base sm:text-lg font-bold text-[#18181B]">
                Extracted Details
              </h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Confirm or adjust any field before saving.
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="p-2 rounded-lg text-[#78716C] hover:text-[#18181B] hover:bg-[#EDEAE4] transition cursor-pointer"
              title="Scan another card"
              aria-label="Scan another card"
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
                    <label className="text-[11px] font-semibold text-[#57534E] flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-[#78716C]" />
                      {label}
                    </label>

                    {isLowConfidence ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#92400E] bg-[#FDF8EC] border border-[#EAD5A2] px-1.5 py-0.5 rounded">
                        <AlertTriangle className="w-3 h-3" /> Check
                      </span>
                    ) : val ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#57534E]">
                        <CheckCircle2 className="w-3 h-3 text-[#2F6B4F]" /> Verified
                      </span>
                    ) : null}
                  </div>

                  <input
                    type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                    value={val}
                    onChange={(e) => handleChange(key, e.target.value)}
                    placeholder={placeholder}
                    className={`w-full bg-white border text-[#18181B] placeholder-[#A8A29E] rounded-lg px-3 py-2 text-base sm:text-xs focus:outline-none transition ${
                      isLowConfidence
                        ? 'border-[#D9B86C] focus:border-[#92400E]'
                        : 'border-[#D6D0C6] focus:border-[#7F1D3A]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Raw OCR Debug Toggle */}
          {scanData?.raw_ocr && scanData.raw_ocr.length > 0 && (
            <div className="border-t border-[#E6E2DC] pt-3">
              <button
                type="button"
                onClick={() => setShowRawOcr(!showRawOcr)}
                className="text-xs text-[#57534E] hover:text-[#18181B] flex items-center gap-1.5 transition py-1 font-medium cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-[#78716C]" />
                <span>{showRawOcr ? 'Hide detected OCR text' : 'View detected OCR text'}</span>
                {showRawOcr ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showRawOcr && (
                <div className="mt-2 p-3 rounded-lg bg-white border border-[#E6E2DC] font-mono text-xs text-[#57534E] max-h-40 overflow-y-auto space-y-1 text-left">
                  {scanData.raw_ocr.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between gap-2 border-b border-[#F0EDE6] pb-1 last:border-b-0"
                    >
                      <span className="break-words">{item.text}</span>
                      <span className="text-[#78716C] text-[10px] shrink-0">
                        {(item.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Sticky Footer Actions inside Scrollable Container */}
          <div className="sticky -bottom-4 sm:-bottom-5 -mx-4 sm:-mx-5 px-4 sm:px-5 py-3.5 bg-[#FAF9F6]/95 backdrop-blur-xs border-t border-[#E6E2DC] flex items-center justify-between gap-3 rounded-b-2xl">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 bg-white hover:bg-[#F3F0EA] border border-[#D6D0C6] text-[#57534E] font-semibold text-xs rounded-lg transition cursor-pointer"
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

        {/* Right: Scanned Card Reference Image (Desktop lg+) */}
        {cardPreviewSrc && (
          <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-0 bg-[#FAF9F6] border border-[#E6E2DC] rounded-2xl p-4 space-y-3">
            <div className="text-left">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#78716C]">
                Original Card Photo
              </h4>
              <p className="text-xs text-[#57534E] mt-0.5">
                Compare extracted fields against your photo before saving.
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E6E2DC] p-2.5 flex items-center justify-center min-h-[220px]">
              <img
                src={cardPreviewSrc}
                alt="Scanned Business Card"
                className="max-h-[320px] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
