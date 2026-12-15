import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  AlertCircle,
  Bell,
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Save,
  Send,
  SignalLow,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from './IosIcon';
import {
  iosToast,
  type IosToastIconKey,
  type IosToastItem,
  type IosToastTone,
} from '../../lib/iosToastStore';

const ICON_MAP: Record<IosToastIconKey, React.ElementType> = {
  check: Check,
  save: Save,
  globe: Globe,
  eye: Eye,
  'eye-off': EyeOff,
  trash: Trash2,
  copy: Copy,
  send: Send,
  wifi: Wifi,
  'wifi-low': SignalLow,
  'wifi-off': WifiOff,
  bell: Bell,
  alert: AlertCircle,
  lock: Lock,
};

const TONE_COLOR: Record<IosToastTone, IosIconColor> = {
  success: 'green',
  info: 'blue',
  warning: 'orange',
  error: 'red',
  neutral: 'gray',
};

const TONE_CLASS: Record<IosToastTone, string> = {
  success: 'ios-toast-card--success',
  info: 'ios-toast-card--info',
  warning: 'ios-toast-card--warning',
  error: 'ios-toast-card--error',
  neutral: 'ios-toast-card--neutral',
};

const IosToastRow: React.FC<{ item: IosToastItem }> = ({ item }) => {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.durationMs);
  const startedAtRef = useRef(Date.now());

  useEffect(() => {
    remainingRef.current = item.durationMs;
  }, [item.createdAt, item.durationMs]);

  useEffect(() => {
    if (item.persistent || item.durationMs <= 0) return;
    if (paused) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      iosToast.dismiss(item.id);
    }, Math.max(200, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [item.id, item.persistent, item.durationMs, item.createdAt, paused]);

  const Icon = ICON_MAP[item.icon] ?? Bell;
  const iconColor = TONE_COLOR[item.tone];

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!item.persistent && (info.offset.y < -28 || info.velocity.y < -260)) {
      iosToast.dismiss(item.id);
    }
  };

  return (
    <motion.div
      layout
      role={item.tone === 'error' || item.tone === 'warning' ? 'alert' : 'status'}
      aria-live={item.tone === 'error' ? 'assertive' : 'polite'}
      data-testid={`ios-toast-${item.tone}`}
      data-toast-id={item.id}
      initial={{ opacity: 0, y: -26, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -18, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.85 }}
      drag={item.persistent ? false : 'y'}
      dragConstraints={{ top: -72, bottom: 0 }}
      dragElastic={{ top: 0.25, bottom: 0.08 }}
      onDragEnd={handleDragEnd}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`ios-toast-card ${TONE_CLASS[item.tone]} pointer-events-auto flex w-full items-center gap-3 px-3.5 py-3 select-none`}
    >
      <IosIcon icon={Icon} color={iconColor} size="row" />

      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold leading-[1.25] tracking-[-0.015em] text-[#1C1C1E]">
          {item.title}
        </p>
        {item.description && (
          <p className="mt-0.5 text-[12.5px] leading-[1.35] text-[#4B5563] line-clamp-2">
            {item.description}
          </p>
        )}
      </div>

      {item.action && (
        <button
          type="button"
          onClick={item.action.onClick}
          className="inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-full bg-[#007AFF] px-3 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.97] whitespace-nowrap"
        >
          {item.action.label}
        </button>
      )}

      {!item.persistent && (
        <button
          type="button"
          onClick={() => iosToast.dismiss(item.id)}
          aria-label={`Dismiss ${item.title}`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8E8E93] transition-colors hover:bg-black/[0.06] hover:text-[#1C1C1E]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </motion.div>
  );
};

export const IosToastViewport: React.FC = () => {
  const items = useSyncExternalStore(
    iosToast.subscribe,
    iosToast.getSnapshot,
    iosToast.getSnapshot,
  );

  return (
    <div
      className="ios-toast-viewport pointer-events-none fixed left-1/2 z-[140] flex w-[min(calc(100vw-24px),408px)] -translate-x-1/2 flex-col gap-2"
      aria-label="Notifications"
      data-testid="ios-toast-viewport"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item) => (
          <IosToastRow key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </div>
  );
};
