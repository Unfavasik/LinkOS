import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from 'lucide-react';

export type UploadProgressStatus = 'idle' | 'processing' | 'done' | 'error';

type ProgressState = {
  active: boolean;
  pct: number;
  label: string;
  fileName: string;
  status: UploadProgressStatus;
};

const INITIAL_STATE: ProgressState = {
  active: false,
  pct: 0,
  label: '',
  fileName: '',
  status: 'idle',
};

/**
 * Shared file upload / processing progress state + bar used across every
 * file/image/video/CSV/attachment upload surface in Linkos.
 *
 * - `run(label, fn, fileName?)`: drives the bar during async uploads/conversions
 *   (WebP/WebM conversion + storage transfer).
 * - `runFile(file, label, processor)`: drives the bar with smooth real progress
 *   while reading/validating local files (screenshots, attachments, CSVs).
 */
export function useUploadProgress() {
  const [state, setState] = useState<ProgressState>(INITIAL_STATE);
  const timer = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timer.current !== null) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const run = useCallback(
    async <T,>(
      label: string,
      fn: (report: (pct: number) => void) => Promise<T>,
      fileName = '',
    ): Promise<T> => {
      clearTimers();
      setState({ active: true, pct: 8, label, fileName, status: 'processing' });
      // Smooth creep while converting/encoding — real transfer progress overtakes it.
      timer.current = window.setInterval(() => {
        setState((s) =>
          s.active && s.status === 'processing' && s.pct < 68
            ? { ...s, pct: Math.min(68, s.pct + 3) }
            : s,
        );
      }, 180);

      try {
        const result = await fn((pct) =>
          setState((s) =>
            s.active && s.status === 'processing'
              ? { ...s, pct: Math.max(s.pct, Math.min(99, Math.round(pct))) }
              : s,
          ),
        );
        clearTimers();
        setState({
          active: true,
          pct: 100,
          label: 'Upload complete',
          fileName,
          status: 'done',
        });
        hideTimer.current = window.setTimeout(() => setState(INITIAL_STATE), 950);
        return result;
      } catch (err) {
        clearTimers();
        setState({
          active: true,
          pct: 100,
          label: 'Upload failed',
          fileName,
          status: 'error',
        });
        hideTimer.current = window.setTimeout(() => setState(INITIAL_STATE), 1800);
        throw err;
      }
    },
    [clearTimers],
  );

  const runFile = useCallback(
    async <T,>(
      file: File,
      label: string,
      processor: (report: (pct: number) => void) => Promise<T> | T,
    ): Promise<T> => {
      return run(
        label,
        async (report) => {
          report(24);
          await new Promise((r) => window.setTimeout(r, 110));
          report(62);
          const out = await processor(report);
          report(94);
          await new Promise((r) => window.setTimeout(r, 90));
          return out;
        },
        file.name,
      );
    },
    [run],
  );

  return {
    active: state.active,
    pct: state.pct,
    label: state.label,
    fileName: state.fileName,
    status: state.status,
    run,
    runFile,
  };
}

export function UploadProgressBar({
  active,
  pct,
  label,
  fileName = '',
  status = 'processing',
  className = '',
  tone = 'dark',
}: {
  active: boolean;
  pct: number;
  label: string;
  fileName?: string;
  status?: UploadProgressStatus;
  className?: string;
  tone?: 'dark' | 'light';
}) {
  if (!active) return null;

  const isLight = tone === 'light';
  const isDone = status === 'done' || pct >= 100;
  const isError = status === 'error';

  const containerCls = isLight
    ? 'rounded-xl border border-[#E5E5EA] bg-[#F8FAFC] px-3.5 py-2.5'
    : 'rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5';

  const labelCls = isError
    ? 'text-[#FF3B30]'
    : isDone
      ? isLight
        ? 'text-[#15803D]'
        : 'text-[#4ADE80]'
      : isLight
        ? 'text-[#1C1C1E]'
        : 'text-slate-200';

  const subCls = isLight ? 'text-[#6B7280]' : 'text-slate-400';
  const trackCls = isLight ? 'bg-[#E5E5EA]' : 'bg-white/12';
  const fillCls = isError
    ? 'ios-upload-bar-fill--error'
    : isDone
      ? 'ios-upload-bar-fill--done'
      : 'ios-upload-bar-fill';

  return (
    <div
      className={`${containerCls} space-y-2 ${className}`}
      role="status"
      aria-live="polite"
      aria-label={`${label} ${pct}%`}
    >
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 min-w-0">
          {isError ? (
            <AlertCircle className="w-3.5 h-3.5 text-[#FF3B30] shrink-0" aria-hidden="true" />
          ) : isDone ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#34C759] shrink-0" aria-hidden="true" />
          ) : (
            <Loader2 className="w-3.5 h-3.5 text-[#007AFF] animate-spin shrink-0" aria-hidden="true" />
          )}
          <span className={`font-semibold truncate ${labelCls}`}>{label}</span>
          {fileName && (
            <span className={`hidden sm:inline-flex items-center gap-1 text-[11px] truncate max-w-[160px] ${subCls}`}>
              <FileUp className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{fileName}</span>
            </span>
          )}
        </div>
        <span className={`text-[11.5px] font-bold tabular-nums shrink-0 ${labelCls}`}>
          {isError ? 'Failed' : `${pct}%`}
        </span>
      </div>

      <div className={`h-2 w-full overflow-hidden rounded-full ${trackCls}`}>
        <div
          className={`h-full rounded-full transition-[width] duration-200 ease-out ${fillCls}`}
          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
        />
      </div>
    </div>
  );
}
