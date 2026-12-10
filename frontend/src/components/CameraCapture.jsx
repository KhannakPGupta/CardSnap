import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, CheckCircle2, AlertTriangle, X, Smartphone } from 'lucide-react';
import { normalizeCardImage } from '../utils/imageNormalize';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';

export default function CameraCapture({ onCapture, onClose }) {
  useBodyScrollLock(true);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const nativeCameraInputRef = useRef(null);

  const [capturedImage, setCapturedImage] = useState(null);
  const [error, setError] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setVideoReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setError(null);
    setCapturedImage(null);
    setVideoReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Live camera preview is not supported on this browser. Tap Click Picture below instead.');
      return;
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      const videoTrack = mediaStream.getVideoTracks()[0];
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        try {
          const caps = videoTrack.getCapabilities();
          if (caps.focusMode && caps.focusMode.includes('continuous')) {
            await videoTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
          }
        } catch {
          // Ignore unsupported camera constraints
        }
      }

      streamRef.current = mediaStream;
      setCameraActive(true);
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Could not access live camera stream. Check permissions or tap Click Picture below.');
      setCameraActive(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  useEffect(() => {
    const videoEl = videoRef.current;
    const activeStream = streamRef.current;
    if (!cameraActive || capturedImage || !videoEl || !activeStream) return;

    videoEl.srcObject = activeStream;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.warn('Video autoplay warning:', err);
      });
    }
  }, [cameraActive, capturedImage]);

  const handleVideoReady = () => {
    const video = videoRef.current;
    if (video && video.videoWidth > 0 && video.videoHeight > 0 && video.readyState >= 2) {
      setVideoReady(true);
    }
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight || video.readyState < 2) {
      setError('Camera feed is still initializing. Wait a moment and try again, or tap Click Picture.');
      return;
    }

    const maxDim = 1600;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const scale = Math.max(srcW, srcH) > maxDim ? maxDim / Math.max(srcW, srcH) : 1;

    canvas.width = Math.max(1, Math.round(srcW * scale));
    canvas.height = Math.max(1, Math.round(srcH * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size === 0) {
          setError('Failed to capture image frame. Try again or use Phone Camera App.');
          return;
        }
        const file = new File([blob], `card_camera_${Date.now()}.jpg`, { type: 'image/jpeg' });
        const previewUrl = URL.createObjectURL(file);
        setCapturedImage({ file, previewUrl });
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleNativeCameraChange = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    stopCamera();
    const normalizedFile = await normalizeCardImage(rawFile, { maxDim: 1600, quality: 0.9 });
    const previewUrl = URL.createObjectURL(normalizedFile);
    setError(null);
    setCapturedImage({ file: normalizedFile, previewUrl });
  };

  const handleRetake = () => {
    if (capturedImage?.previewUrl && capturedImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(capturedImage.previewUrl);
    }
    startCamera();
  };

  const handleConfirmScan = () => {
    if (capturedImage?.file) {
      onCapture(capturedImage.file, capturedImage.previewUrl);
    }
  };

  const handleClose = () => {
    if (capturedImage?.previewUrl && capturedImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(capturedImage.previewUrl);
    }
    stopCamera();
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 bg-stone-950/70 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Camera Capture"
        className="bg-white border border-[#E6E2DC] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-hidden shadow-2xl flex flex-col"
      >
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleNativeCameraChange}
          className="hidden"
        />

        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 border-b border-[#E6E2DC] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2 text-[#18181B]">
            <Camera className="w-5 h-5 text-[#7F1D3A]" />
            <span className="font-serif-brand font-bold text-base">Camera Capture</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close camera"
            className="p-1.5 rounded-lg text-[#78716C] hover:text-[#18181B] hover:bg-[#FAF9F6] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative bg-stone-950 flex-1 min-h-[260px] sm:min-h-[380px] flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="p-8 text-center max-w-md space-y-4">
              <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-slate-200 text-sm">{error}</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="btn-burgundy px-4 py-2.5 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Click Picture</span>
                </button>
                <button
                  onClick={handleClose}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-lg border border-white/20 cursor-pointer"
                >
                  Use File Upload
                </button>
              </div>
            </div>
          ) : capturedImage ? (
            <div className="relative w-full h-full flex items-center justify-center p-4 bg-slate-100">
              <img
                src={capturedImage.previewUrl}
                alt="Captured business card"
                className="max-h-[370px] w-auto rounded-xl shadow-md border border-slate-200 object-contain"
              />
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={handleVideoReady}
                onPlaying={handleVideoReady}
                className="w-full h-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Clean Framing Guide */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
                <div className="w-full max-w-sm aspect-[1.75/1] border-2 border-white/90 rounded-xl relative shadow-[0_0_0_9999px_rgba(15,23,42,0.55)] flex items-end justify-center pb-3">
                  <span className="text-[11px] font-medium tracking-wide text-white bg-slate-900/80 px-3 py-1 rounded-full border border-white/20">
                    {videoReady ? 'Align business card inside frame' : 'Starting camera...'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="shrink-0 p-4 border-t border-[#E6E2DC] bg-white flex flex-wrap items-center justify-center gap-3">
          {!capturedImage && cameraActive && (
            <>
              <button
                onClick={handleCapture}
                disabled={!videoReady}
                className="btn-burgundy px-6 py-2.5 font-semibold text-xs rounded-lg flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-4 h-4" />
                <span>{videoReady ? 'Capture Photo' : 'Starting Camera...'}</span>
              </button>

              <button
                onClick={() => nativeCameraInputRef.current?.click()}
                className="px-4 py-2.5 bg-white hover:bg-[#FAF9F6] text-[#18181B] font-semibold text-xs rounded-lg flex items-center gap-2 border border-[#D6D0C6] transition cursor-pointer"
                title="Use your device camera to click a sharp picture"
              >
                <Smartphone className="w-4 h-4 text-[#78716C]" />
                <span>Click Picture</span>
              </button>
            </>
          )}

          {capturedImage && (
            <>
              <button
                onClick={handleRetake}
                className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-lg flex items-center gap-2 border border-slate-300 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retake</span>
              </button>

              <button
                onClick={handleConfirmScan}
                className="btn-burgundy px-6 py-2.5 font-semibold text-xs rounded-lg flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Use Photo &amp; Scan</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
