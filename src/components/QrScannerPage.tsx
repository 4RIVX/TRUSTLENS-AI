import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  QrCode,
  ScanSearch,
  ShieldAlert,
  StopCircle,
  Upload,
} from 'lucide-react';
import type {
  PrivacySettings,
  ScanReport,
  UpiParsedInfo,
  WebsiteTechnicalInfo,
} from '../types/trustlens';
import { inspectUrlLexically, parseUpiUri } from '../utils/scamRules';
import { ApiRequestError, runUniversalAnalysis } from '../utils/api';
import { GeminiSetupNotice } from './RiskVisuals';

export function QrScannerPage({
  privacySettings,
  onScanComplete,
  onOpenSampleReport,
}: {
  privacySettings: PrivacySettings;
  onScanComplete: (report: ScanReport, snippet: string) => void;
  onOpenSampleReport: () => void;
}) {
  const [decodedText, setDecodedText] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const decodeImageFile = (file: File) => {
    setErrorMsg(null);
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('QR image exceeds 8 MB limit. Please upload a smaller PNG, JPG, or WEBP file.');
      return;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setErrorMsg('Could not read the selected file. Please choose a valid image.');
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setErrorMsg('Unsupported or corrupted image file. Upload a valid PNG, JPG, or WEBP QR screenshot.');
      };
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height);
        if (qr?.data) {
          setDecodedText(qr.data);
        } else {
          setErrorMsg(
            'Could not detect a readable QR code in this image. Ensure the QR code is sharp and cropped clearly, or paste the QR payload below.'
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code?.data) {
              setDecodedText(code.data);
              stopCamera();
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError(
        'Camera permission was denied or no camera device is available. Upload a QR screenshot instead.'
      );
    }
  };

  const upiInfo: UpiParsedInfo | null = decodedText
    ? parseUpiUri(decodedText)
    : null;
  const urlInfo: WebsiteTechnicalInfo | null =
    decodedText && !upiInfo ? inspectUrlLexically(decodedText) : null;

  const handleAnalyzeDecoded = async () => {
    if (!decodedText?.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setGeminiMissing(false);
    try {
      const report = await runUniversalAnalysis({
        category: 'qr_code',
        content: decodedText,
        allowExternalIntel: privacySettings.defaultExternalIntelConsent,
      });
      onScanComplete(report, decodedText);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'QR analysis failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[var(--tl-text)]">
              QR Code Scanner
            </h1>
            <p className="text-xs text-[var(--tl-text-secondary)] mt-0.5">
              Safely decode QR images or camera feeds before opening links or authorizing UPI payments. Never auto-navigates.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="px-3.5 py-1.5 rounded-md bg-[var(--tl-critical)] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>Stop Camera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="px-3.5 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:bg-[var(--tl-surface)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Use Camera</span>
              </button>
            )}
          </div>
        </div>

        {cameraError && (
          <div className="rounded-md border border-[var(--tl-warning)]/35 bg-[var(--tl-warning-soft)] p-3 text-xs text-[var(--tl-warning)]">
            {cameraError}
          </div>
        )}

        {cameraActive && (
          <div className="rounded-md overflow-hidden border border-[var(--tl-border)] bg-black max-w-md mx-auto">
            <video ref={videoRef} className="w-full" muted playsInline />
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) decodeImageFile(f);
          }}
          className="rounded-md border border-dashed border-[var(--tl-border-strong)] p-7 text-center space-y-3 bg-[var(--tl-bg)]"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) decodeImageFile(f);
            }}
            className="hidden"
          />
          <QrCode className="w-7 h-7 text-[var(--tl-accent)] mx-auto" />
          <div className="text-xs text-[var(--tl-text-secondary)]">
            Drop a QR screenshot or image here, or{' '}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[var(--tl-accent)] font-medium hover:underline inline-flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>upload QR image</span>
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                setDecodedText(
                  'upi://pay?pa=refund-desk99@ybl&pn=Claim%20Cashback&am=2999&tn=Receive%20Refund'
                )
              }
              className="px-3 py-1.5 rounded border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] text-xs text-[var(--tl-text-secondary)] hover:border-[var(--tl-accent)] hover:text-[var(--tl-text)]"
            >
              Test UPI Refund QR Payload
            </button>
            <button
              type="button"
              onClick={() =>
                setDecodedText('https://sbi-kyc-update.xyz/reward-claim')
              }
              className="px-3 py-1.5 rounded border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] text-xs text-[var(--tl-text-secondary)] hover:border-[var(--tl-accent)] hover:text-[var(--tl-text)]"
            >
              Test Phishing Link QR Payload
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="qr-decoded-input"
            className="block text-xs font-medium text-[var(--tl-text-secondary)] mb-1.5"
          >
            Decoded QR Destination (Inspected Safely Before Navigation)
          </label>
          <textarea
            id="qr-decoded-input"
            rows={3}
            value={decodedText ?? ''}
            onChange={(e) => setDecodedText(e.target.value)}
            placeholder="Decoded QR link or payment URI appears here..."
            className="w-full rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3 text-xs font-mono text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
          />
        </div>

        {upiInfo && (
          <div className="rounded-md border border-[var(--tl-warning)]/35 bg-[var(--tl-warning-soft)] p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--tl-text)]">
              <AlertTriangle className="w-4 h-4 text-[var(--tl-warning)]" />
              <span>UPI Payment Instruction Decoded</span>
            </div>
            <div className="font-mono text-[11px] grid sm:grid-cols-2 gap-1.5 text-[var(--tl-text)]">
              <div>Payee VPA: {upiInfo.pa || '—'}</div>
              <div>Payee Name: {upiInfo.pn || '—'}</div>
              <div>
                Requested Amount: {upiInfo.am ? `₹${upiInfo.am}` : 'User-entered'}
              </div>
              <div>Note: {upiInfo.tn || '—'}</div>
            </div>
            <ul className="space-y-1 text-[var(--tl-text-secondary)] pt-1">
              {upiInfo.warnings.map((w, i) => (
                <li key={i}>• {w}</li>
              ))}
            </ul>
          </div>
        )}

        {urlInfo && (
          <div className="rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] p-3.5 space-y-1 text-xs">
            <div className="font-medium flex items-center gap-2 text-[var(--tl-text)]">
              <ShieldAlert className="w-4 h-4 text-[var(--tl-accent)]" />
              <span>Website Link Decoded: {urlInfo.hostname}</span>
            </div>
            <div className="text-[var(--tl-text-secondary)]">
              {urlInfo.lookalikeTarget
                ? `Warning: Potential ${urlInfo.lookalikeTarget} lookalike domain.`
                : 'Inspect full URL reputation before visiting.'}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] p-3 text-xs text-[var(--tl-critical)]">
            {errorMsg}
          </div>
        )}

        {geminiMissing && (
          <GeminiSetupNotice
            message="Full AI risk scoring for this QR payload requires GEMINI_API_KEY. Decoded payload inspection is shown above."
            onViewSample={onOpenSampleReport}
          />
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={loading || !decodedText?.trim()}
            onClick={handleAnalyzeDecoded}
            className="px-4 py-2 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            <span>{loading ? 'Evaluating...' : 'Assess QR Destination'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
