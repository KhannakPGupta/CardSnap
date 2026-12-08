import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, CheckCircle2, AlertTriangle, X, Sparkles, Smartphone } from 'lucide-react';
import { normalizeCardImage } from '../utils/imageNormalize';

export default function CameraCapture({ onCapture, onClose }) {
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
      setError('Live camera viewfinder is not supported on this browser. Use the Native Phone Camera button below instead.');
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

      // Attempt continuous autofocus on supported mobile devices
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
      setError('Could not access live camera stream. Check browser permissions or use the Native Phone Camera button below.');
      setCameraActive(false);
    }
  }, [stopCamera]);

  // Start camera on mount and guarantee track cleanup on unmount
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  // Attach stream to <video> whenever the video element mounts (fixes Retake black screen)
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
      setError('Camera feed is still initializing. Please wait a second and try again, or use Native Phone Camera.');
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
          setError('Failed to capture image frame. Try again or use Native Phone Camera.');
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
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="cyber-panel-glow rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl relative flex flex-col hud-corner">

        {/* Hidden native phone camera input (uses hardware autofocus & HDR on mobile) */}
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleNativeCameraChange}
          className="hidden"
        />

        {/* Header bar */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-heading">
            <Camera className="w-5 h-5 text-cyan-400" />
            <span className="font-bold text-base">Optic Viewfinder Core</span>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative bg-black flex-1 min-h-[360px] sm:min-h-[440px] flex items-center justify-center overflow-hidden">

          {error ? (
            <div className="p-8 text-center max-w-md space-y-4">
              <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
              <p className="text-slate-300 text-sm">{error}</p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="px-5 py-2.5 neon-btn-primary text-black font-extrabold text-xs rounded-xl font-heading flex items-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-black" />
                  <span>Native Phone Camera</span>
                </button>
                <button
                  onClick={handleClose}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 cursor-pointer"
                >
                  Use File Upload Instead
                </button>
              </div>
            </div>
          ) : capturedImage ? (
            /* Preview Captured Photo */
            <div className="relative w-full h-full flex items-center justify-center p-4">
              <img
                src={capturedImage.previewUrl}
                alt="Captured business card"
                className="max-h-[380px] w-auto rounded-xl shadow-2xl border border-cyan-500/40 object-contain"
              />
            </div>
          ) : (
            /* Live Camera View */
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

              {/* Sci-Fi Targeting Frame Guide */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
                <div className="w-full max-w-sm aspect-[1.75/1] border-2 border-cyan-400 rounded-2xl relative shadow-[0_0_0_9999px_rgba(5,7,13,0.7)] flex items-center justify-center">
                  <div className="absolute top-2 left-2 w-5 h-5 border-t-4 border-l-4 border-cyan-400"></div>
                  <div className="absolute top-2 right-2 w-5 h-5 border-t-4 border-r-4 border-cyan-400"></div>
                  <div className="absolute bottom-2 left-2 w-5 h-5 border-b-4 border-l-4 border-cyan-400"></div>
                  <div className="absolute bottom-2 right-2 w-5 h-5 border-b-4 border-r-4 border-cyan-400"></div>

                  <span className="text-[11px] font-mono font-bold tracking-widest text-cyan-300 bg-slate-950/90 px-4 py-1.5 rounded-full border border-cyan-500/40 flex items-center gap-1.5 uppercase">
                    <Sparkles className="w-3 h-3 text-cyan-400 animate-spin" />
                    {videoReady ? 'ALIGN CARD INSIDE RETICLE' : 'INITIALIZING OPTICS...'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-center gap-3">
          {!capturedImage && cameraActive && (
            <>
              <button
                onClick={handleCapture}
                disabled={!videoReady}
                className="px-7 py-3 neon-btn-primary text-black font-extrabold text-xs rounded-xl flex items-center gap-2 font-heading uppercase tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-4 h-4 text-black" />
                <span>{videoReady ? 'Capture Frame' : 'Starting Camera...'}</span>
              </button>

              <button
                onClick={() => nativeCameraInputRef.current?.click()}
                className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-cyan-300 font-bold text-xs rounded-xl flex items-center gap-2 border border-cyan-500/30 transition cursor-pointer"
                title="Use your phone's built-in camera app for sharper autofocus"
              >
                <Smartphone className="w-4 h-4 text-cyan-400" />
                <span>Phone Camera App</span>
              </button>
            </>
          )}

          {capturedImage && (
            <>
              <button
                onClick={handleRetake}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs rounded-xl flex items-center gap-2 border border-slate-800 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retake</span>
              </button>

              <button
                onClick={handleConfirmScan}
                className="px-7 py-2.5 neon-btn-primary text-black font-extrabold text-xs rounded-xl flex items-center gap-2 font-heading uppercase tracking-wider cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-black" />
                <span>Execute Scan</span>
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
