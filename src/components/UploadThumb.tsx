import { useEffect, useState } from 'react';
import { FileText, Image as ImageIcon, RotateCcw, X } from 'lucide-react';

export interface UploadThumbProps {
  file: File;
  /** Upload progress between 0 and 1. */
  progress: number;
  /** Whether this attachment failed to upload/process. */
  error?: boolean;
  /** Called when the user clicks Retry after a failure. */
  onRetry?: () => void;
  /** Called when the user clicks the round × remove button. */
  onRemove?: () => void;
  /** Optional size preset to fit compact modal rows vs chat input slots. */
  size?: 'sm' | 'md';
  /** Optional rounded-full mode for avatars. */
  rounded?: '2xl' | 'xl' | 'full';
  className?: string;
}

/**
 * Shared image/file attachment thumbnail with a 3-stage attach animation:
 * 1. Cream placeholder with an image icon pops out from the attach (+) button
 *    and grows into the thumbnail slot (300ms).
 * 2. The photo renders under a soft-edged cream veil that recedes from bottom
 *    to top as upload progress moves from 0 -> 1.
 * 3. On completion (progress >= 1 && !error) the veil fades out in 200ms.
 *
 * Includes a round × remove button, error retry overlay, and full
 * prefers-reduced-motion support.
 */
export default function UploadThumb({
  file,
  progress,
  error = false,
  onRetry,
  onRemove,
  size = 'md',
  rounded = '2xl',
  className = '',
}: UploadThumbProps) {
  const [url, setUrl] = useState('');
  const [imgLoaded, setImgLoaded] = useState(false);

  const isImage = file.type.startsWith('image/');

  useEffect(() => {
    setImgLoaded(false);
    if (!isImage) {
      setUrl('');
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file, isImage]);

  const clamped = Math.max(0, Math.min(progress, 1));
  const done = clamped >= 1 && !error;

  // Veil height recedes from bottom to top with a feathered lower edge.
  // At 0 -> 128% (full veil), at 1 -> 0% (completely cleared).
  const veilHeight = done ? 0 : Math.max(0, 128 - clamped * 128);

  const sizeCls = size === 'sm' ? 'size-14' : 'size-24';
  const radiusCls =
    rounded === 'full' ? 'rounded-full' : rounded === 'xl' ? 'rounded-xl' : 'rounded-2xl';
  const removeBtnCls =
    size === 'sm'
      ? 'right-0.5 top-0.5 size-5'
      : 'right-1 top-1 size-6';
  const removeIconCls = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div
      className={`thumb-pop relative shrink-0 ${sizeCls} ${className}`}
      data-testid="upload-thumb"
      data-status={error ? 'error' : done ? 'done' : 'uploading'}
    >
      <div
        className={`relative size-full overflow-hidden ${radiusCls} bg-[#F3E4D8] text-neutral-800 ring-1 ring-black/[0.06]`}
      >
        {/* Cream placeholder shown until image decodes (or for non-image files) */}
        {isImage ? (
          <>
            {!imgLoaded && (
              <div
                className="flex size-full items-center justify-center bg-[#F3E4D8] text-[#9A7B62]"
                aria-hidden="true"
              >
                <ImageIcon className={size === 'sm' ? 'w-5 h-5' : 'w-7 h-7'} strokeWidth={1.75} />
              </div>
            )}
            {url && (
              <img
                src={url}
                alt={file.name}
                onLoad={() => setImgLoaded(true)}
                className={`absolute inset-0 size-full object-cover transition-opacity duration-200 motion-reduce:transition-none ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
          </>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-[#6F543F]">
            <FileText className={size === 'sm' ? 'w-5 h-5' : 'w-7 h-7'} strokeWidth={1.75} aria-hidden="true" />
            <span className="w-full truncate text-center text-[10.5px] font-medium leading-tight">
              {file.name}
            </span>
          </div>
        )}

        {/* Soft-edged cream veil receding upward as color fills in from bottom to top */}
        <div
          aria-hidden="true"
          data-testid="upload-thumb-veil"
          className="pointer-events-none absolute inset-x-0 top-0"
          style={{
            height: `${veilHeight}%`,
            opacity: done ? 0 : 1,
            background:
              'linear-gradient(to bottom, rgba(243,228,216,0.92) 0%, rgba(243,228,216,0.82) 68%, rgba(243,228,216,0) 100%)',
            transition: done
              ? 'opacity 200ms ease-out, height 220ms ease-out'
              : 'height 220ms ease-out, opacity 200ms ease-out',
          }}
        />

        {/* Upload error state with Retry action */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-1.5 backdrop-blur-[1px]">
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                aria-label={`Retry uploading ${file.name}`}
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.96)', color: '#171717' }}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm hover:opacity-100 opacity-95 transition-opacity"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Retry
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-white">Failed</span>
            )}
          </div>
        )}
      </div>

      {/* Round × remove button */}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${file.name}`}
          className={`absolute flex items-center justify-center rounded-full bg-neutral-900/90 text-white shadow-sm hover:bg-black active:scale-95 transition-transform motion-reduce:transition-none ${removeBtnCls}`}
        >
          <X className={removeIconCls} strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
