import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudUpload, FileText, FileVideo, Paperclip, Plus, X } from 'lucide-react';
import { useUploadProgress, UploadProgressBar } from '../UploadProgressBar';
import UploadThumb from '../UploadThumb';
import { ensureWebp, isSupportedImageFile, getMaxRawImageBytes } from '../../lib/imageConvert';

const MAX_SIZE = 5 * 1024 * 1024; // 5MB per non-image file
const MAX_FILES = 10;
const BLOCKED_EXT_RE = /\.(svg|html?|xhtml|m?js|cjs|ts|tsx|jsx|php|phtml|py|rb|sh|bash|exe|msi|bat|cmd|ps1|vbs|dll|scr|xml)$/i;
const ALLOWED_DOC_EXT_RE = /\.(pdf|docx?|txt|csv|rtf|jpe?g|png|webp|gif|bmp|avif|mp4|webm|mov|mkv|ogg)$/i;

const FILE_TYPES = [
  { label: 'Images', accept: '.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif', icon: FileText },
  { label: 'Documents', accept: '.pdf,.doc,.docx,.txt,.csv', icon: FileText },
  { label: 'Videos', accept: '.mp4,.webm,.mov,.mkv,.ogg', icon: FileVideo },
];

export const formatSize = (bytes: number) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
};

interface ModalFileItem {
  id: string;
  file: File;
  rawFile: File;
  progress: number;
  error: boolean;
}

const makeModalFileId = (f: File) => `${f.name}:${f.size}:${f.lastModified}`;

/**
 * "Add Attachment" dialog for the ticket reply box — drag & drop or pick a
 * file type, review selected files, then confirm with Done.
 */
export const AttachmentModal: React.FC<{
  open: boolean;
  initialFiles: File[];
  onDone: (files: File[]) => void;
  onClose: () => void;
}> = ({ open, initialFiles, onDone, onClose }) => {
  const [items, setItems] = useState<ModalFileItem[]>(() =>
    initialFiles.map((f) => ({ id: makeModalFileId(f), file: f, rawFile: f, progress: 1, error: false })),
  );
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [accept, setAccept] = useState<string>('');
  const up = useUploadProgress();

  // Reset state when opening
  useEffect(() => {
    if (open) {
      setItems(
        initialFiles.map((f) => ({
          id: makeModalFileId(f),
          file: f,
          rawFile: f,
          progress: 1,
          error: false,
        })),
      );
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const processModalItem = async (itemId: string, rawFile: File) => {
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, progress: 0.12, error: false } : it)),
    );
    if (isSupportedImageFile(rawFile)) {
      try {
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, progress: 0.55 } : it)),
        );
        const webpFile = await ensureWebp(rawFile);
        setItems((prev) =>
          prev.map((it) =>
            it.id === itemId ? { ...it, file: webpFile, progress: 1, error: false } : it,
          ),
        );
      } catch (err: any) {
        setError(err?.message || `Could not process "${rawFile.name}".`);
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, error: true } : it)),
        );
      }
      return;
    }

    await new Promise<void>((resolve) => {
      const reader = new FileReader();
      reader.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          const p = Math.min(0.95, ev.loaded / ev.total);
          setItems((prev) =>
            prev.map((it) => (it.id === itemId ? { ...it, progress: Math.max(it.progress, p) } : it)),
          );
        }
      };
      reader.onload = () => {
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, progress: 1, error: false } : it)),
        );
        resolve();
      };
      reader.onerror = () => {
        setError(`Could not read "${rawFile.name}".`);
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, error: true } : it)),
        );
        resolve();
      };
      reader.readAsArrayBuffer(rawFile);
    });
  };

  const addFiles = async (incoming: FileList | File[] | null) => {
    if (!incoming) return;
    const rawFiles: File[] = [];
    let count = items.length;
    for (const f of Array.from(incoming)) {
      if (count >= MAX_FILES) {
        setError(`You can attach up to ${MAX_FILES} files at a time.`);
        break;
      }
      if (BLOCKED_EXT_RE.test(f.name) || !ALLOWED_DOC_EXT_RE.test(f.name)) {
        setError(`"${f.name}" is not an allowed file type.`);
        continue;
      }
      const isImage = isSupportedImageFile(f);
      const limit = isImage ? getMaxRawImageBytes() : MAX_SIZE;
      if (f.size > limit) {
        setError(`"${f.name}" is larger than ${isImage ? '20MB' : '5MB'}. Please choose a smaller file.`);
        continue;
      }
      rawFiles.push(f);
      count++;
    }
    if (rawFiles.length) {
      setError('');
      const pending: ModalFileItem[] = rawFiles.map((f) => ({
        id: makeModalFileId(f),
        file: f,
        rawFile: f,
        progress: 0,
        error: false,
      }));
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...pending.filter((n) => !seen.has(n.id))];
      });
      await up.run(
        `Processing ${rawFiles.length} file${rawFiles.length === 1 ? '' : 's'}…`,
        async (report) => {
          for (let i = 0; i < pending.length; i++) {
            await processModalItem(pending[i].id, pending[i].rawFile);
            report(Math.round(((i + 1) / pending.length) * 95));
          }
        },
        rawFiles.length === 1 ? rawFiles[0].name : `${rawFiles.length} files`,
      );
    }
  };

  const pickType = (type: (typeof FILE_TYPES)[number]) => {
    setAccept(type.accept);
    // Reset so picking the same file twice still fires onChange.
    if (inputRef.current) inputRef.current.value = '';
    requestAnimationFrame(() => inputRef.current?.click());
  };

  const files = items.filter((it) => !it.error).map((it) => it.file);
  const totalSize = items.reduce((sum, it) => sum + it.file.size, 0);
  const hasUploading = items.some((it) => !it.error && it.progress < 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1526]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Add attachment"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start gap-3.5 p-5 pb-4">
          <span className="flex w-11 h-11 rounded-xl bg-blue-50 items-center justify-center shrink-0">
            <Paperclip className="w-5 h-5 text-blue-600" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[19px] font-bold text-slate-900">Add Attachment</h2>
            <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
              Upload files, images or screenshots to help us understand your issue better.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors shrink-0"
          >
            <X className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 pb-5">
          {items.length === 0 ? (
            /* Empty state — drop zone + file type shortcuts */
            <>
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload files"
                onClick={() => pickType(FILE_TYPES[0])}
                onKeyDown={(e) => e.key === 'Enter' && pickType(FILE_TYPES[0])}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  addFiles(e.dataTransfer.files);
                }}
                className={`rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer ${
                  dragOver ? 'border-blue-500 bg-blue-50' : 'border-blue-200 bg-blue-50/50 hover:bg-blue-50'
                }`}
              >
                <span className="mx-auto flex w-12 h-12 rounded-full bg-white shadow-sm items-center justify-center">
                  <CloudUpload className="w-6 h-6 text-blue-500" aria-hidden="true" />
                </span>
                <p className="mt-3 text-[14px] font-bold text-slate-900">Drag &amp; drop files here</p>
                <p className="text-[12.5px] text-slate-500">
                  or <span className="text-blue-600 font-semibold">click to browse</span>
                </p>
                <p className="mt-2 text-[11.5px] text-slate-400">Supports images, videos, PDF, and documents</p>
                <p className="text-[11.5px] text-slate-400">Max file size: 5MB per file</p>
              </div>

              <div className="my-4 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-[11.5px] text-slate-400">Or choose a file</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {FILE_TYPES.map((type) => (
                  <button
                    key={type.label}
                    type="button"
                    onClick={() => pickType(type)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-4 flex flex-col items-center gap-2 text-slate-600 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-600 transition-colors"
                  >
                    <type.icon className="w-5 h-5" aria-hidden="true" />
                    <span className="text-[12px] font-semibold">{type.label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            /* Files selected — list + add more */
            <>
              <ul className="space-y-2.5">
                {items.map((it) => (
                  <li
                    key={it.id}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <UploadThumb
                      file={it.file}
                      progress={it.progress}
                      error={it.error}
                      size="sm"
                      rounded="xl"
                      onRetry={() => void processModalItem(it.id, it.rawFile)}
                      onRemove={() => setItems((prev) => prev.filter((item) => item.id !== it.id))}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-slate-900 truncate">{it.file.name}</p>
                      <p className="text-[11.5px] text-slate-400">
                        {it.error ? 'Failed — tap Retry' : formatSize(it.file.size)}
                      </p>
                    </div>
                    {it.progress >= 1 && !it.error && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ul>

              <div
                role="button"
                tabIndex={0}
                aria-label="Add more files"
                onClick={() => pickType(FILE_TYPES[0])}
                onKeyDown={(e) => e.key === 'Enter' && pickType(FILE_TYPES[0])}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  addFiles(e.dataTransfer.files);
                }}
                className={`mt-3 rounded-xl border-2 border-dashed px-6 py-5 text-center transition-colors cursor-pointer ${
                  dragOver ? 'border-blue-500 bg-blue-50' : 'border-blue-200 bg-blue-50/50 hover:bg-blue-50'
                }`}
              >
                <span className="mx-auto flex w-9 h-9 rounded-full bg-white shadow-sm items-center justify-center">
                  <Plus className="w-5 h-5 text-blue-500" aria-hidden="true" />
                </span>
                <p className="mt-2 text-[13px] font-bold text-slate-900">Add More Files</p>
                <p className="text-[11.5px] text-slate-400">You can upload multiple files (Max 5MB each)</p>
              </div>
            </>
          )}

          <UploadProgressBar {...up} tone="light" className="mt-3" />

          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[12px] font-medium text-red-600">
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-[12px] text-slate-500">
              {items.length > 0 && (
                <>
                  {items.length} file{items.length > 1 ? 's' : ''} selected
                  {totalSize > 0 && ` (${formatSize(totalSize)})`}
                </>
              )}
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 rounded-xl border border-slate-200 bg-white text-[12.5px] font-bold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={up.active || hasUploading}
                onClick={() => {
                  onDone(files);
                  onClose();
                }}
                className="h-10 px-6 rounded-xl bg-blue-600 hover:bg-blue-500 transition text-[12.5px] font-bold text-white disabled:opacity-50"
              >
                Done
              </button>
            </div>
          </div>
        </div>

        {/* Hidden input shared by the drop zone and type shortcuts */}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept === '*' ? undefined : accept}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>
    </div>
  );
};
