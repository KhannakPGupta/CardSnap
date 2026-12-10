import React, { useState, useEffect, useCallback, useRef } from 'react';
import Scanner from './Scanner';
import CameraCapture from './CameraCapture';
import ProcessingState from './ProcessingState';
import ContactReview from './ContactReview';
import SaveState from './SaveState';
import SuccessState from './SuccessState';
import { scanCard, saveContact } from '../services/api';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { X, AlertCircle, ScanLine } from 'lucide-react';

export default function ScanModal({
  isOpen,
  onClose,
  onContactSaved,
  googleSheetsConfigured,
  spreadsheetId,
  initialFile = null,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Scan workflow steps: 'idle' | 'processing' | 'review' | 'saving' | 'success'
  const [step, setStep] = useState('idle');
  const [scanData, setScanData] = useState(null);
  const [savedContact, setSavedContact] = useState(null);
  const [error, setError] = useState(null);

  const bodyRef = useRef(null);

  useBodyScrollLock(isOpen);

  const runScan = useCallback(async (fileToScan) => {
    if (!fileToScan) return;
    setStep('processing');
    setError(null);

    try {
      const data = await scanCard(fileToScan);
      setScanData(data);
      setStep('review');
    } catch (err) {
      console.error('Scan error:', err);
      setError(
        err.message ||
          'Could not extract card data clearly. Please ensure the photo is well-lit and sharp.'
      );
      setStep('idle');
    }
  }, []);

  // Automatically scan when launched directly from the 1-tap "Take Photo" tile
  useEffect(() => {
    if (isOpen && initialFile) {
      const url = URL.createObjectURL(initialFile);
      setSelectedFile(initialFile);
      setPreviewUrl(url);
      setError(null);
      runScan(initialFile);
    }
  }, [isOpen, initialFile, runScan]);

  // Reset modal scroll to top whenever workflow step changes (e.g., processing -> review)
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [step]);

  const handleClearFile = useCallback(() => {
    setSelectedFile(null);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
    setScanData(null);
    setStep('idle');
    setError(null);
  }, []);

  const handleClose = useCallback(() => {
    if (step === 'processing' || step === 'saving') return;
    handleClearFile();
    onClose();
  }, [step, handleClearFile, onClose]);

  // Close on Escape key when no nested camera modal is open
  useEffect(() => {
    if (!isOpen || cameraOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, cameraOpen, handleClose]);

  if (!isOpen) return null;

  const handleSelectFile = (file, url) => {
    setSelectedFile(file);
    setPreviewUrl(url);
    setError(null);
  };

  const handleCameraCapture = (file, url) => {
    setCameraOpen(false);
    setSelectedFile(file);
    setPreviewUrl(url);
    setError(null);
    runScan(file);
  };

  const handleStartScan = async () => {
    await runScan(selectedFile);
  };

  const handleSaveContact = async (formData) => {
    setStep('saving');
    setError(null);

    try {
      await saveContact(formData);
      setSavedContact(formData);
      setStep('success');
      if (onContactSaved) onContactSaved();
    } catch (err) {
      console.error('Save contact error:', err);
      setError(err.message || 'Extracted details successfully, but saving to Google Sheets failed.');
      setStep('review');
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scan Business Card"
        className="bg-white border border-[#E6E2DC] rounded-t-2xl sm:rounded-2xl max-w-4xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Pinned Executive Modal Header (Always Visible While Scrolling) */}
        <div className="shrink-0 flex items-center justify-between border-b border-[#E6E2DC] px-5 sm:px-6 py-4 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-brand font-bold text-[#18181B] text-lg tracking-tight truncate">
                {step === 'review' ? 'Review Scanned Contact' : 'Scan Business Card'}
              </h2>
              <p className="text-xs text-[#57534E] truncate">
                {step === 'review'
                  ? 'Scroll to verify or edit fields before saving to Google Sheets'
                  : 'Capture or upload a card to extract contact details into Google Sheets'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close scan dialog"
            disabled={step === 'processing' || step === 'saving'}
            className="p-2 text-[#78716C] hover:text-[#18181B] hover:bg-[#FAF9F6] rounded-lg transition cursor-pointer disabled:opacity-40 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dedicated Smooth-Scrollable Modal Body */}
        <div
          ref={bodyRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5 space-y-4"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* Error notification banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] text-xs flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#7F1D3A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#18181B]">Scan Could Not Complete</p>
                  <p className="text-[#57534E] mt-0.5">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="text-[#7F1D3A] hover:text-[#18181B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Content Body */}
          {step === 'idle' && (
            <Scanner
              onSelectFile={handleSelectFile}
              onOpenCamera={() => setCameraOpen(true)}
              selectedFile={selectedFile}
              previewUrl={previewUrl}
              onClearFile={handleClearFile}
              onStartScan={handleStartScan}
              googleSheetsConfigured={googleSheetsConfigured}
            />
          )}

          {step === 'processing' && <ProcessingState />}

          {step === 'review' && (
            <ContactReview
              scanData={scanData}
              previewUrl={previewUrl}
              onSave={handleSaveContact}
              onCancel={handleClearFile}
            />
          )}

          {step === 'saving' && <SaveState />}

          {step === 'success' && (
            <SuccessState
              savedContact={savedContact}
              spreadsheetId={spreadsheetId}
              totalCount={null}
              onScanAnother={handleClearFile}
            />
          )}
        </div>

        {/* Camera Modal inside Scan Modal */}
        {cameraOpen && (
          <CameraCapture
            onCapture={handleCameraCapture}
            onClose={() => setCameraOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
