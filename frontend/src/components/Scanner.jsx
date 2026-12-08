import React, { useState, useRef } from 'react';
import { Upload, Camera, FileImage, ShieldCheck, Smartphone, CheckCircle2 } from 'lucide-react';
import ImagePreview from './ImagePreview';
import { normalizeCardImage } from '../utils/imageNormalize';

export default function Scanner({
  onSelectFile,
  onOpenCamera,
  selectedFile,
  previewUrl,
  onClearFile,
  onStartScan,
}) {
  const fileInputRef = useRef(null);
  const mobileCameraInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleFileSelected = async (rawFile) => {
    const mime = (rawFile.type || '').toLowerCase();
    const validTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif',
    ];
    const hasValidType = validTypes.includes(mime) || mime.startsWith('image/');
    const hasValidExt = Boolean(
      rawFile.name && rawFile.name.match(/\.(jpg|jpeg|png|webp|heic|heif)$/i)
    );

    if (!hasValidType && !hasValidExt) {
      alert('Please upload a valid image file (JPG, PNG, WEBP, or HEIC).');
      return;
    }

    const processedFile = await normalizeCardImage(rawFile, { maxDim: 1600, quality: 0.9 });

    if (processedFile.size > 15 * 1024 * 1024) {
      alert('Image is too large. Please upload an image under 15 MB.');
      return;
    }

    const url = URL.createObjectURL(processedFile);
    onSelectFile(processedFile, url);
  };

  return (
    <div className="max-w-2xl mx-auto text-center py-2">
      {selectedFile ? (
        <ImagePreview
          file={selectedFile}
          previewUrl={previewUrl}
          onRemove={onClearFile}
          onScan={onStartScan}
        />
      ) : (
        <div className="space-y-5">
          {/* Clean Swiss Dropzone */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl p-8 sm:p-10 transition-all border-2 border-dashed ${
              dragActive
                ? 'border-[#7F1D3A] bg-[#FDF2F4]/60'
                : 'border-[#D6D0C6] bg-[#FAF9F6] hover:border-[#7F1D3A]/60 hover:bg-[#F6F5F2]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <input
              ref={mobileCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-col items-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-[#E6E2DC] flex items-center justify-center text-[#7F1D3A] shadow-xs">
                <Upload className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-[#18181B]">
                  Drop a business card image here
                </p>
                <p className="text-xs text-[#57534E]">
                  Or click to browse from your device (JPG, PNG, WEBP, HEIC)
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#78716C] pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2F6B4F]" /> Auto-optimized images
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#7F1D3A]" /> Automatic OCR extraction
                </span>
              </div>
            </div>
          </div>

          {/* Clear Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => mobileCameraInputRef.current?.click()}
              className="btn-burgundy px-5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Take Photo</span>
            </button>

            <button
              onClick={onOpenCamera}
              className="px-5 py-2.5 bg-white hover:bg-[#FAF9F6] text-[#18181B] font-semibold text-xs rounded-lg border border-[#D6D0C6] flex items-center gap-2 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#78716C]" />
              <span>Live Viewfinder</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn-charcoal px-5 py-2.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <FileImage className="w-4 h-4" />
              <span>Browse Files</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
