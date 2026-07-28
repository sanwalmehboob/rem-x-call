import { useEffect } from 'react';

/**
 * Calls `onOutside` on pointer events outside `ref` while `enabled`.
 * @param {React.RefObject<HTMLElement>} ref
 * @param {() => void} onOutside
 * @param {boolean} [enabled]
 */
export const useClickOutside = (ref, onOutside, enabled = true) => {
  useEffect(() => {
    if (!enabled) return undefined;
    const onPointerDown = (event) => {
      if (ref.current?.contains(event.target)) return;
      onOutside();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [enabled, onOutside, ref]);
};
