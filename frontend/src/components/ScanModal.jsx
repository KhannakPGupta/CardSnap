import React, { useState, useEffect, useCallback } from 'react';
import Scanner from './Scanner';
import CameraCapture from './CameraCapture';
import ProcessingState from './ProcessingState';
import ContactReview from './ContactReview';
import SaveState from './SaveState';
import SuccessState from './SuccessState';
import { scanCard, saveContact } from '../services/api';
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

  // Automatically scan when launched directly from the 1-tap "Take Phone Photo" tile
  useEffect(() => {
    if (isOpen && initialFile) {
      const url = URL.createObjectURL(initialFile);
      setSelectedFile(initialFile);
      setPreviewUrl(url);
      setError(null);
      runScan(initialFile);
    }
  }, [isOpen, initialFile, runScan]);

  if (!isOpen) return null;

  const handleSelectFile = (file, url) => {
    setSelectedFile(file);
    setPreviewUrl(url);
    setError(null);
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setScanData(null);
    setStep('idle');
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

  const handleClose = () => {
    handleClearFile();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 sm:p-7 relative shadow-2xl space-y-5 my-8">
        {/* Clean Executive Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-[#881337] flex items-center justify-center">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-brand font-bold text-[#111827] text-lg tracking-tight">
                Scan Business Card
              </h2>
              <p className="text-xs text-slate-500">
                Capture or upload a card to extract contact details into Google Sheets
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error notification banner */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-rose-950">Scan Could Not Complete</p>
                <p className="text-rose-800 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-rose-500 hover:text-rose-800 cursor-pointer"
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
