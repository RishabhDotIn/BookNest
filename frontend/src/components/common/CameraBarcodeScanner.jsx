import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Upload,
  Volume2,
  VolumeX,
  AlertCircle,
  CheckCircle2,
  FlipHorizontal,
} from 'lucide-react';
import { Button } from './Button';

export const CameraBarcodeScanner = ({ onScan, isProcessing = false }) => {
  const scannerRef = useRef(null);
  const isCooldownRef = useRef(false);
  const fileInputRef = useRef(null);

  // Keep callback and processing state in refs to prevent camera stream restarts
  const onScanRef = useRef(onScan);
  const isProcessingRef = useRef(isProcessing);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [cameraError, setCameraError] = useState(null);
  const [lastScannedCode, setLastScannedCode] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const [isFileScanning, setIsFileScanning] = useState(false);
  const [isMirrored, setIsMirrored] = useState(true);

  // Play subtle feedback chime on successful barcode detection
  const playBeep = useCallback(() => {
    if (!soundEnabledRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch (_) {
      // AudioContext policy suppression fallback
    }
  }, []);

  // Handle successful barcode read without breaking camera stream
  const handleScanSuccess = useCallback(
    (decodedText) => {
      if (isCooldownRef.current || isProcessingRef.current) return;
      isCooldownRef.current = true;

      playBeep();
      setLastScannedCode(decodedText);
      setCameraError(null);

      if (onScanRef.current) {
        onScanRef.current(decodedText);
      }

      // Continuous scanning cooldown
      setTimeout(() => {
        isCooldownRef.current = false;
      }, 1600);
    },
    [playBeep]
  );

  // Initialize and start scanner stream
  const startCameraStream = useCallback(
    async (cameraId = null) => {
      setIsInitializing(true);
      setCameraError(null);

      try {
        if (!scannerRef.current) {
          scannerRef.current = new Html5Qrcode('booknest-camera-viewport');
        }

        // Stop active stream if already running
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }

        const scanConfig = {
          fps: 15,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const width = Math.min(Math.floor(viewfinderWidth * 0.85), 280);
            const height = Math.min(Math.floor(viewfinderHeight * 0.65), 100);
            return { width, height };
          },
          aspectRatio: 1.777778,
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        };

        const cameraSource = cameraId
          ? { deviceId: { exact: cameraId } }
          : { facingMode: 'environment' };

        await scannerRef.current.start(
          cameraSource,
          scanConfig,
          handleScanSuccess,
          () => {
            // Unrecognized video frames are dropped silently
          }
        );

        setIsCameraActive(true);
      } catch (err) {
        setIsCameraActive(false);
        const name = err.name || '';
        if (name === 'NotAllowedError' || err.message?.includes('Permission denied')) {
          setCameraError(
            'Camera access was denied. Please allow camera permissions in your browser address bar.'
          );
        } else if (name === 'NotFoundError' || err.message?.includes('Requested device not found')) {
          setCameraError(
            'No optical camera device found on this system. You can upload a barcode image or use USB input.'
          );
        } else {
          setCameraError(
            err.message || 'Failed to start camera scanner. Try reloading or switching camera source.'
          );
        }
      } finally {
        setIsInitializing(false);
      }
    },
    [handleScanSuccess]
  );

  // Stop camera stream cleanly
  const stopCameraStream = useCallback(async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        setIsCameraActive(false);
      } catch (_) {
        // Stream release fallback
      }
    }
  }, []);

  // Enumerate cameras and auto-start on mount
  useEffect(() => {
    let isMounted = true;

    const setupDevices = async () => {
      try {
        const availableDevices = await Html5Qrcode.getCameras();
        if (!isMounted) return;

        if (availableDevices && availableDevices.length > 0) {
          setCameras(availableDevices);
          // Prefer back/rear camera on mobile devices if available
          const backCam = availableDevices.find((dev) =>
            dev.label.toLowerCase().includes('back') ||
            dev.label.toLowerCase().includes('rear') ||
            dev.label.toLowerCase().includes('environment')
          );
          const initialCamId = backCam ? backCam.id : availableDevices[0].id;
          setSelectedCameraId(initialCamId);
          startCameraStream(initialCamId);
        } else {
          startCameraStream(null);
        }
      } catch (err) {
        if (!isMounted) return;
        // Proceed with standard constraint fallback
        startCameraStream(null);
      }
    };

    setupDevices();

    return () => {
      isMounted = false;
      if (scannerRef.current) {
        if (scannerRef.current.isScanning) {
          scannerRef.current
            .stop()
            .then(() => {
              try {
                scannerRef.current.clear();
              } catch (_) {}
            })
            .catch(() => {});
        } else {
          try {
            scannerRef.current.clear();
          } catch (_) {}
        }
      }
    };
  }, []);

  // Handle switching camera selection
  const handleCameraChange = async (e) => {
    const newId = e.target.value;
    setSelectedCameraId(newId);
    await startCameraStream(newId);
  };

  // Handle direct barcode image file scan (for test images or saved files)
  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsFileScanning(true);
    setCameraError(null);

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('booknest-camera-viewport');
      }

      if (scannerRef.current.isScanning) {
        await scannerRef.current.stop();
        setIsCameraActive(false);
      }

      const decodedText = await scannerRef.current.scanFile(file, true);
      playBeep();
      setLastScannedCode(decodedText);
      onScan(decodedText);
    } catch (err) {
      setCameraError(
        'Could not decode a clear barcode from this file. Ensure the image is well-lit and not blurry.'
      );
    } finally {
      setIsFileScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Compact Viewfinder Window */}
      <div className="relative w-full h-40 sm:h-44 bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-inner flex flex-col items-center justify-center">
        {/* DOM node where html5-qrcode attaches video stream */}
        <div
          id="booknest-camera-viewport"
          className="w-full h-full object-cover [&_video]:!object-cover [&_video]:!w-full [&_video]:!h-full transition-transform duration-200"
          style={{
            transform: isMirrored ? 'scaleX(-1)' : 'none',
          }}
        />

        {/* Viewfinder Targeting Reticle */}
        {isCameraActive && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {/* Guide rectangle */}
            <div className="w-[82%] max-w-[280px] h-[60%] max-h-[96px] border-2 border-dashed border-blue-400/80 rounded-lg relative overflow-hidden bg-blue-500/5">
              {/* Animated laser scan indicator */}
              <div className="w-full h-0.5 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)] animate-pulse absolute top-1/2 -translate-y-1/2" />
            </div>

            {/* Corner Bracket Accents */}
            <div className="absolute w-[82%] max-w-[280px] h-[60%] max-h-[96px]">
              <div className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-blue-400" />
              <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-blue-400" />
              <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-blue-400" />
              <div className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-blue-400" />
            </div>
          </div>
        )}

        {/* Status Overlay during Loading or Stopped */}
        {isInitializing && (
          <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-4 text-center z-10">
            <RefreshCw className="w-6 h-6 text-blue-400 animate-spin mb-2" />
            <p className="text-xs font-semibold text-slate-200">
              Initializing optical camera...
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Please grant camera permissions when prompted.
            </p>
          </div>
        )}

        {!isCameraActive && !isInitializing && (
          <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-4 text-center z-10">
            <CameraOff className="w-8 h-8 text-slate-400 mb-2" />
            <p className="text-xs font-semibold text-slate-200">
              Camera is currently inactive
            </p>
            <p className="text-[11px] text-slate-400 mt-1 mb-3">
              Click Start Camera to re-engage optical scanning.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => startCameraStream(selectedCameraId)}
              className="text-xs"
            >
              Start Camera
            </Button>
          </div>
        )}

        {/* Active Badge */}
        {isCameraActive && (
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 backdrop-blur-xs border border-slate-700 text-[11px] font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>LIVE SCANNER ACTIVE</span>
          </div>
        )}

        {/* Mirrored Mode Indicator */}
        {isCameraActive && isMirrored && (
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs border border-slate-700 text-[10px] font-mono text-slate-300">
            <FlipHorizontal className="w-3 h-3 text-blue-400" />
            <span>MIRRORED</span>
          </div>
        )}
      </div>

      {/* Target Framing Guidance */}
      <p className="text-[11px] text-center text-slate-500">
        Align book ISBN barcode or patron card within the guide box. Detection is automatic.
      </p>

      {/* Camera and Scanner Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-2">
          {/* Camera device selection dropdown (if multiple inputs exist) */}
          {cameras.length > 1 && (
            <select
              value={selectedCameraId}
              onChange={handleCameraChange}
              disabled={isInitializing}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600 max-w-[170px] truncate"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label || `Camera ${c.id.slice(0, 6)}`}
                </option>
              ))}
            </select>
          )}

          {/* Toggle Stream Button */}
          {isCameraActive ? (
            <button
              type="button"
              onClick={stopCameraStream}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startCameraStream(selectedCameraId)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Resume</span>
            </button>
          )}

          {/* Mirror Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMirrored((prev) => !prev)}
            title={isMirrored ? 'Switch to unmirrored feed' : 'Switch to mirrored feed'}
            className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              isMirrored
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span>{isMirrored ? 'Mirrored' : 'Normal'}</span>
          </button>

          {/* Audio Chime Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            title={soundEnabled ? 'Mute scan audio beep' : 'Enable scan audio beep'}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-blue-600" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
        </div>

        {/* Upload Barcode Image Button (Fallback / Direct Testing) */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            disabled={isFileScanning}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isFileScanning ? 'Scanning File...' : 'Upload Image'}</span>
          </button>
        </div>
      </div>

      {/* Error Feedback */}
      {cameraError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Scanner Alert</p>
            <p className="mt-0.5">{cameraError}</p>
          </div>
        </div>
      )}

      {/* Last Detected Code Display */}
      {lastScannedCode && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <span className="text-slate-500">Last Scanned:</span>{' '}
              <span className="font-mono font-bold text-slate-900">
                {lastScannedCode}
              </span>
            </div>
          </div>
          {isProcessing && (
            <span className="text-[11px] font-medium text-blue-600 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Processing...
            </span>
          )}
        </div>
      )}
    </div>
  );
};
