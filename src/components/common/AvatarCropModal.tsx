import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Cropper, { type Area } from 'react-easy-crop';
import {
  Check,
  Loader2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cropToWebp } from '../../lib/imageConvert';
import {
  AVATAR_MAX_ZOOM,
  AVATAR_MIN_ZOOM,
  AVATAR_ZOOM_STEP,
  clampZoom,
  rotateClockwise90,
  stepZoom,
} from '../../lib/avatarCropMath';
import { useAppTheme } from '../../lib/appTheme';

interface AvatarCropModalProps {
  file: File;
  title?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  file,
  title = 'Crop Profile Photo',
  confirmLabel = 'Save Photo',
  onCancel,
  onConfirm,
}) => {
  const { isDark } = useAppTheme();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(AVATAR_MIN_ZOOM);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setCrop({ x: 0, y: 0 });
    setZoom(AVATAR_MIN_ZOOM);
    setRotation(0);
    setCroppedAreaPixels(null);
    setError('');
    setProcessing(false);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onCancel, processing]);

  const isAdjusted =
    zoom > AVATAR_MIN_ZOOM || rotation !== 0 || Math.abs(crop.x) > 0.5 || Math.abs(crop.y) > 0.5;

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(AVATAR_MIN_ZOOM);
    setRotation(0);
    setError('');
  };

  const handleConfirm = async () => {
    if (!croppedAreaPixels || processing) return;
    setProcessing(true);
    setError('');
    try {
      const croppedFile = await cropToWebp(file, croppedAreaPixels, {
        maxSize: 512,
        rotation,
      });
      onConfirm(croppedFile);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not crop this photo.');
      setProcessing(false);
    }
  };

  const sheetClass = isDark
    ? 'bg-[#161618] border-white/[0.08] text-white'
    : 'bg-white border-black/[0.08] text-[#111113]';
  const headerBorderClass = isDark ? 'border-white/[0.08]' : 'border-black/[0.07]';
  const mutedTextClass = isDark ? 'text-[#8E8E93]' : 'text-[#6E6E73]';
  const subtleBtnClass = isDark
    ? 'bg-white/[0.07] hover:bg-white/[0.12] text-white/90'
    : 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E]';
  const controlStripClass = isDark
    ? 'bg-[#1E1E21] border-white/[0.06]'
    : 'bg-[#F5F5F7] border-black/[0.05]';
  const cancelBtnClass = isDark
    ? 'bg-white/[0.08] hover:bg-white/[0.13] text-white'
    : 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#111113]';

  const modalContent = (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-6 bg-black/60 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-crop-modal-title"
      data-testid="avatar-crop-modal"
      onClick={() => {
        if (!processing) onCancel();
      }}
    >
      <div
        className={`ios-modal-solid w-full h-[100dvh] sm:h-auto sm:max-w-[440px] flex flex-col sm:rounded-[28px] border shadow-[0_28px_70px_rgba(0,0,0,0.38)] overflow-hidden transition-colors ${sheetClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className={`flex items-center justify-between gap-3 px-5 py-4 border-b shrink-0 ${headerBorderClass}`}>
          <div className="min-w-0">
            <h2
              id="avatar-crop-modal-title"
              className="text-[16px] font-semibold tracking-[-0.015em] leading-tight truncate"
            >
              {title}
            </h2>
            <p className={`text-[12px] mt-0.5 truncate ${mutedTextClass}`}>
              Drag to frame · Pinch or slide to zoom
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              disabled={processing || !isAdjusted}
              data-testid="avatar-crop-reset-btn"
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed ${subtleBtnClass}`}
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={processing}
              aria-label="Close cropper"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${subtleBtnClass}`}
            >
              <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Precision Crop Stage */}
        <div
          data-testid="avatar-crop-stage"
          className="relative flex-1 min-h-[280px] sm:flex-none sm:h-[340px] bg-[#0B0B0D] select-none touch-none"
        >
          {imageUrl && (
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={1}
              cropShape="round"
              showGrid={false}
              restrictPosition
              objectFit="cover"
              onCropChange={setCrop}
              onZoomChange={(next) => setZoom(clampZoom(next))}
              onRotationChange={setRotation}
              onCropComplete={(_area, areaPixels) => setCroppedAreaPixels(areaPixels)}
              classes={{ containerClassName: 'bg-transparent' }}
            />
          )}

          {/* Live Zoom Badge */}
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11.5px] font-medium text-white/90 tabular-nums backdrop-blur-md">
            {zoom.toFixed(1)}×
          </div>
        </div>

        {/* Bottom Controls */}
        <div className={`px-5 pt-4 pb-6 sm:pb-5 space-y-3.5 border-t shrink-0 ${headerBorderClass}`}>
          {/* Unified Zoom & Rotate Control Strip */}
          <div className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${controlStripClass}`}>
            <button
              type="button"
              onClick={() => setZoom((z) => stepZoom(z, -AVATAR_ZOOM_STEP))}
              disabled={processing || zoom <= AVATAR_MIN_ZOOM}
              aria-label="Zoom out"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed ${
                isDark ? 'text-white/80 hover:bg-white/10' : 'text-[#3F3F46] hover:bg-black/5'
              }`}
            >
              <ZoomOut className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <input
              type="range"
              min={AVATAR_MIN_ZOOM}
              max={AVATAR_MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
              disabled={processing}
              aria-label="Zoom level"
              className="flex-1 h-1.5 rounded-full appearance-none bg-black/15 dark:bg-white/20 accent-[#007AFF] cursor-pointer disabled:opacity-50"
            />

            <button
              type="button"
              onClick={() => setZoom((z) => stepZoom(z, AVATAR_ZOOM_STEP))}
              disabled={processing || zoom >= AVATAR_MAX_ZOOM}
              aria-label="Zoom in"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed ${
                isDark ? 'text-white/80 hover:bg-white/10' : 'text-[#3F3F46] hover:bg-black/5'
              }`}
            >
              <ZoomIn className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <div className={`h-5 w-px mx-0.5 ${isDark ? 'bg-white/10' : 'bg-black/10'}`} aria-hidden="true" />

            <button
              type="button"
              onClick={() => setRotation((r) => rotateClockwise90(r))}
              disabled={processing}
              data-testid="avatar-crop-rotate-btn"
              aria-label="Rotate 90 degrees"
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 ${
                isDark ? 'text-white/90 hover:bg-white/10' : 'text-[#111113] hover:bg-black/5'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5 text-[#007AFF]" strokeWidth={1.85} aria-hidden="true" />
              <span>Rotate</span>
            </button>
          </div>

          {error && (
            <p role="alert" className="text-[12.5px] font-medium text-[#FF453A] text-center">
              {error}
            </p>
          )}

          {/* Primary Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              disabled={processing}
              data-testid="avatar-crop-cancel-btn"
              className={`flex-1 h-11 rounded-full text-[14.5px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60 cursor-pointer ${cancelBtnClass}`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={processing || !croppedAreaPixels}
              data-testid="avatar-crop-confirm-btn"
              className="d21-btn-primary flex-1 h-11 rounded-full text-[14.5px] font-semibold text-white whitespace-nowrap flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 transition-[transform,opacity] cursor-pointer"
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
              ) : (
                <Check className="w-4 h-4 stroke-[2.25] text-white" aria-hidden="true" />
              )}
              <span>{processing ? 'Saving…' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
