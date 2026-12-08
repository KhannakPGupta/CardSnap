import React, { useState, useEffect } from 'react';
import { Loader2, CheckCircle2, ScanLine } from 'lucide-react';

export default function ProcessingState() {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    'Uploading optimized business card image',
    'Reading printed text via OCR engine',
    'Identifying name, company, phone, and email',
    'Preparing structured contact record',
  ];

  useEffect(() => {
    const timer1 = setTimeout(() => setCurrentStep(1), 600);
    const timer2 = setTimeout(() => setCurrentStep(2), 1600);
    const timer3 = setTimeout(() => setCurrentStep(3), 2600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <div className="max-w-md mx-auto my-6 bg-slate-50 border border-slate-200 rounded-2xl p-7 text-center space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-[#881337] mx-auto">
        <ScanLine className="w-7 h-7 animate-pulse" />
      </div>

      <div className="space-y-1">
        <h3 className="font-serif-brand text-xl font-bold text-[#111827]">
          Scanning Business Card
        </h3>
        <p className="text-xs text-slate-500">
          Extracting contact details automatically...
        </p>
      </div>

      <div className="bg-white rounded-xl p-4 border border-slate-200 text-left space-y-2.5 text-xs">
        {steps.map((stepName, idx) => {
          const isDone = idx < currentStep;
          const isCurrent = idx === currentStep;

          return (
            <div key={idx} className="flex items-center gap-2.5">
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-[#881337] animate-spin shrink-0" />
              ) : (
                <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
              )}

              <span
                className={
                  isDone
                    ? 'text-emerald-800 font-medium'
                    : isCurrent
                    ? 'text-[#111827] font-semibold'
                    : 'text-slate-400'
                }
              >
                {stepName}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
