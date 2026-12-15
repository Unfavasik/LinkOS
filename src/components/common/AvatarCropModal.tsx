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
  confirmLabel = 'Crop & Upload',
  onCancel,
  onConfirm,
}) => {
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

  const modalContent = (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-crop-modal-title"
      data-testid="avatar-crop-modal"
      onClick={() => {
        if (!processing) onCancel();
      }}
    >
      <div
        className="w-full h-[100dvh] sm:h-auto sm:max-w-[460px] flex flex-col bg-white sm:rounded-[24px] sm:border sm:border-[#E5E5EA] sm:shadow-[0_24px_60px_rgba(0,0,0,0.28)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E5E5EA] bg-white shrink-0">
          <div className="min-w-0">
            <h2
              id="avatar-crop-modal-title"
              className="text-[17px] font-bold tracking-[-0.015em] text-[#111827] leading-tight truncate"
            >
              {title}
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5 truncate">
              Drag to position · Zoom or rotate to frame
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            aria-label="Close cropper"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F2F7] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div
          data-testid="avatar-crop-stage"
          className="relative flex-1 min-h-[280px] sm:flex-none sm:h-[340px] bg-[#111317] select-none touch-none"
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
        </div>

        {/* Controls & Actions */}
        <div className="px-5 pt-4 pb-6 sm:pb-5 space-y-4 bg-white border-t border-[#E5E5EA] shrink-0">
          {/* Zoom Slider Row */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setZoom((z) => stepZoom(z, -AVATAR_ZOOM_STEP))}
              disabled={processing || zoom <= AVATAR_MIN_ZOOM}
              aria-label="Zoom out"
              className="w-9 h-9 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] disabled:opacity-40 flex items-center justify-center text-[#1C1C1E] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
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
              className="flex-1 h-1.5 rounded-full appearance-none bg-[#E5E5EA] accent-[#007AFF] cursor-pointer disabled:opacity-50"
            />

            <button
              type="button"
              onClick={() => setZoom((z) => stepZoom(z, AVATAR_ZOOM_STEP))}
              disabled={processing || zoom >= AVATAR_MAX_ZOOM}
              aria-label="Zoom in"
              className="w-9 h-9 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] disabled:opacity-40 flex items-center justify-center text-[#1C1C1E] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="w-11 text-right text-[12.5px] font-semibold text-[#6B7280] tabular-nums shrink-0">
              {zoom.toFixed(1)}×
            </span>
          </div>

          {/* Rotate & Reset Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setRotation((r) => rotateClockwise90(r))}
              disabled={processing}
              data-testid="avatar-crop-rotate-btn"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCw className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
              Rotate 90°
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={processing || !isAdjusted}
              data-testid="avatar-crop-reset-btn"
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] disabled:opacity-40 text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[#FF3B30] text-center">
              {error}
            </p>
          )}

          {/* Primary Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={processing}
              data-testid="avatar-crop-cancel-btn"
              className="flex-1 h-11 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] disabled:opacity-60 text-[14.5px] font-semibold text-[#1C1C1E] whitespace-nowrap transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={processing || !croppedAreaPixels}
              data-testid="avatar-crop-confirm-btn"
              className="flex-1 h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.99] disabled:opacity-60 text-[14.5px] font-semibold text-white whitespace-nowrap flex items-center justify-center gap-2 shadow-sm shadow-[#007AFF]/25 transition-all cursor-pointer"
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
              ) : (
                <Check className="w-4 h-4 stroke-[2.5] text-white" aria-hidden="true" />
              )}
              {processing ? 'Cropping…' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
