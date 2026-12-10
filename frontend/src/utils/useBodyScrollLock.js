import { useEffect } from 'react';

let activeLockCount = 0;
let previousOverflow = '';

/**
 * Ref-counted body scroll lock so mobile touch scrolling stays inside open modals
 * (including nested modals like ScanModal -> CameraCapture) and restores cleanly.
 */
export function useBodyScrollLock(isLocked) {
  useEffect(() => {
    if (!isLocked || typeof document === 'undefined') return;

    if (activeLockCount === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeLockCount += 1;

    return () => {
      activeLockCount = Math.max(0, activeLockCount - 1);
      if (activeLockCount === 0) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [isLocked]);
}
