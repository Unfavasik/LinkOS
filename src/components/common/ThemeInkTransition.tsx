import { useEffect, useRef } from 'react';
import {
  InkTransition,
  type InkTransitionHandle,
} from '../ui/ink-transition';
import { registerThemeInkTransition } from '../../lib/appTheme';

export function ThemeInkTransition() {
  const inkRef = useRef<InkTransitionHandle>(null);

  useEffect(() => {
    registerThemeInkTransition((swap, options) => {
      if (!inkRef.current) {
        return Promise.resolve(swap());
      }
      return inkRef.current.run(swap, options);
    });
    return () => registerThemeInkTransition(null);
  }, []);

  return (
    <InkTransition
      ref={inkRef}
      color="#0b0b0f"
      duration={650}
      ragged={0.6}
      className="z-[200]"
    />
  );
}
