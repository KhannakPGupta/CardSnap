import React from 'react';
import { Trash2, ScanLine, FileText, ArrowRight } from 'lucide-react';

export default function ImagePreview({ file, previewUrl, onRemove, onScan }) {
  const formatSize = (bytes) => {
    if (!bytes) return '';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-xl mx-auto space-y-5">
      {/* Header info */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-white text-[#881337] border border-slate-200">
            <FileText className="w-4 h-4" />
          </div>
          <div className="text-left min-w-0">
            <p className="text-sm font-semibold text-[#111827] truncate max-w-[220px] sm:max-w-[300px]">
              {file?.name || 'Captured Business Card'}
            </p>
            <p className="text-xs text-slate-500">{formatSize(file?.size)}</p>
          </div>
        </div>

        <button
          onClick={onRemove}
          className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
          title="Remove Image"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Image container */}
      <div className="rounded-xl overflow-hidden bg-white border border-slate-200 flex items-center justify-center p-3 min-h-[200px] max-h-[340px]">
        <img
          src={previewUrl}
          alt="Business card preview"
          className="max-h-[310px] w-auto object-contain rounded-lg"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-1">
        <button
          onClick={onRemove}
          className="px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs transition cursor-pointer"
        >
          Replace Image
        </button>

        <button
          onClick={onScan}
          className="btn-burgundy px-5 py-2.5 font-semibold rounded-lg text-xs flex items-center gap-2 cursor-pointer"
        >
          <ScanLine className="w-4 h-4" />
          <span>Extract Contact Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
