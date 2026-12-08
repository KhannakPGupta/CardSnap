import React from 'react';
import { Loader2, FileSpreadsheet } from 'lucide-react';

export default function SaveState() {
  return (
    <div className="max-w-md mx-auto my-10 bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mx-auto">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>

      <div className="space-y-1">
        <h3 className="font-serif-brand text-lg font-bold text-[#111827] flex items-center justify-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
          <span>Saving to Google Sheets</span>
        </h3>
        <p className="text-xs text-slate-500">
          Appending the verified contact row to your active spreadsheet...
        </p>
      </div>
    </div>
  );
}
