let lockCount = 0;
let savedScrollX = 0;
let savedScrollY = 0;
let prevBodyOverflow = '';
let prevBodyPaddingRight = '';
let restoreRafId = 0;

/**
 * Reference-counted body scroll lock that remembers the exact page scroll
 * offset when the first fullscreen overlay opens and restores it cleanly when
 * the last overlay closes (avoiding browser scroll jumps to the top).
 */
export function lockBodyScroll() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  if (restoreRafId) {
    window.cancelAnimationFrame(restoreRafId);
    restoreRafId = 0;
  }

  if (lockCount === 0) {
    savedScrollX = window.scrollX || document.documentElement.scrollLeft || 0;
    savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    prevBodyOverflow = document.body.style.overflow;
    prevBodyPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      const currentPadding =
        parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';
  }

  lockCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);

    if (lockCount === 0) {
      const targetX = savedScrollX;
      const targetY = savedScrollY;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;

      const restoreScroll = () => {
        if (lockCount !== 0) return;
        const curX = window.scrollX || document.documentElement.scrollLeft || 0;
        const curY = window.scrollY || document.documentElement.scrollTop || 0;
        if (Math.abs(curY - targetY) > 1 || Math.abs(curX - targetX) > 1) {
          window.scrollTo({ top: targetY, left: targetX, behavior: 'auto' });
        }
      };

      restoreScroll();
      restoreRafId = window.requestAnimationFrame(() => {
        restoreRafId = 0;
        restoreScroll();
      });
    }
  };
}
