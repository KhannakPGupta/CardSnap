import React from 'react';
import { CheckCircle2, ExternalLink, PlusCircle, Building, User, Phone, Mail } from 'lucide-react';
import { BACKEND_URL } from '../services/api';

export default function SuccessState({ savedContact, spreadsheetId, totalCount, onScanAnother }) {
  const sheetUrl = spreadsheetId
    ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    : null;

  return (
    <div className="max-w-md mx-auto my-6 bg-slate-50 border border-slate-200 rounded-2xl p-7 text-center space-y-5">
      <div className="w-13 h-13 rounded-full bg-[#FAF9F6] border border-[#D6D0C6] text-[#2F6B4F] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6" />
      </div>

      <div className="space-y-1">
        <h2 className="font-serif-brand text-xl font-bold text-[#18181B]">Contact Saved</h2>
        <p className="text-xs text-[#57534E] font-medium inline-flex items-center justify-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2F6B4F]" />
          <span>Successfully synced to your active Google Sheet</span>
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 text-left space-y-2.5">
        {savedContact?.name && (
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#881337] shrink-0" />
            <span className="font-bold text-[#111827] text-sm">{savedContact.name}</span>
          </div>
        )}
        {savedContact?.company && (
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{savedContact.company}</span>
            {savedContact.job_title && (
              <span className="text-slate-400">({savedContact.job_title})</span>
            )}
          </div>
        )}
        {savedContact?.email && (
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{savedContact.email}</span>
          </div>
        )}
        {savedContact?.phone && (
          <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{savedContact.phone}</span>
          </div>
        )}

        {totalCount !== undefined && totalCount !== null && (
          <div className="border-t border-slate-100 pt-2 mt-2 text-right">
            <span className="text-xs text-slate-500">
              Total stored: <strong className="text-[#111827]">{totalCount}</strong>
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2.5 pt-1">
        {sheetUrl ? (
          <a
            href={sheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-lg text-xs flex items-center justify-center gap-2 border border-slate-300 transition"
          >
            <span>Open Google Sheet</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </a>
        ) : (
          <a
            href={`${BACKEND_URL}/api/download-excel`}
            download
            className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-lg text-xs flex items-center justify-center gap-2 border border-slate-300 transition"
          >
            <span>Download Excel (.xlsx)</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </a>
        )}

        <button
          onClick={onScanAnother}
          className="btn-burgundy w-full py-2.5 font-semibold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Scan Another Card</span>
        </button>
      </div>
    </div>
  );
}
