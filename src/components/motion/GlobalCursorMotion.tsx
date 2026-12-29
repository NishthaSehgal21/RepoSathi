import { useEffect } from 'react';

const CARD_SELECTOR = '.rs-surface-card, .rs-glass-card, .rs-card-interactive, .rs-hero-surface, .rs-panel-ambient';
const MAGNETIC_SELECTOR = '.rs-btn-primary, .rs-btn-gold-ring';
const PARALLAX_SELECTOR = '.rs-hero-surface';

function resetCard(el: HTMLElement) {
  el.style.removeProperty('--rs-rx');
  el.style.removeProperty('--rs-ry');
  el.style.removeProperty('--rs-spot-o');
}

function resetMagnetic(el: HTMLElement) {
  el.style.removeProperty('--rs-mag-x');
  el.style.removeProperty('--rs-mag-y');
}

function resetParallax(el: HTMLElement) {
  el.style.removeProperty('--rs-px');
  el.style.removeProperty('--rs-py');
}

/**
 * Global, zero-re-render interactive cursor motion engine.
 * Drives subtle 3D card tilt, lavender/gold cursor spotlights, tactile magnetic buttons,
 * and hero layer parallax strictly via CSS custom properties + requestAnimationFrame.
 * Automatically disabled on touch/coarse pointers and when prefers-reduced-motion is set.
 */
export function GlobalCursorMotion() {
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!finePointer.matches || reducedMotion.matches) {
      return;
    }

    let rafId: number | null = null;
    let lastEvent: PointerEvent | null = null;
    let activeCard: HTMLElement | null = null;
    let activeButton: HTMLElement | null = null;
    let activeParallax: HTMLElement | null = null;

    const clearAll = () => {
      if (activeCard) {
        resetCard(activeCard);
        activeCard = null;
      }
      if (activeButton) {
        resetMagnetic(activeButton);
        activeButton = null;
      }
      if (activeParallax) {
        resetParallax(activeParallax);
        activeParallax = null;
      }
    };

    const flush = () => {
      rafId = null;
      const e = lastEvent;
      if (!e) return;

      const target = e.target as HTMLElement | null;
      if (!target) {
        clearAll();
        return;
      }

      // 1. Cursor-responsive card / panel spotlight & subtle 3D tilt
      const card = target.closest<HTMLElement>(CARD_SELECTOR);
      if (card !== activeCard) {
        if (activeCard) resetCard(activeCard);
        activeCard = card;
      }
      if (card) {
        const rect = card.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nx = (e.clientX - rect.left) / rect.width;
          const ny = (e.clientY - rect.top) / rect.height;
          card.style.setProperty('--rs-mx', `${(nx * 100).toFixed(1)}%`);
          card.style.setProperty('--rs-my', `${(ny * 100).toFixed(1)}%`);
          card.style.setProperty('--rs-spot-o', '1');

          const isHero = card.classList.contains('rs-hero-surface');
          const hasFocusedField =
            Boolean(card.querySelector('input:focus, textarea:focus, select:focus'));
          const optOutTilt =
            card.classList.contains('rs-no-tilt') ||
            card.classList.contains('rs-panel-ambient') ||
            rect.height > 460 ||
            rect.width > 980;

          if (hasFocusedField || optOutTilt) {
            card.style.setProperty('--rs-rx', '0deg');
            card.style.setProperty('--rs-ry', '0deg');
          } else {
            const maxDeg = isHero ? 1.1 : 2.1;
            const ry = ((nx - 0.5) * 2 * maxDeg).toFixed(2);
            const rx = ((0.5 - ny) * 2 * maxDeg).toFixed(2);
            card.style.setProperty('--rs-ry', `${rx}deg`);
            card.style.setProperty('--rs-rx', `${ry}deg`);
          }
        }
      }

      // 2. Subtle magnetic pull on primary / gold-ring CTAs
      const btn = target.closest<HTMLElement>(MAGNETIC_SELECTOR);
      if (btn !== activeButton) {
        if (activeButton) resetMagnetic(activeButton);
        activeButton = btn;
      }
      if (btn && !(btn as HTMLButtonElement).disabled) {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / Math.max(24, rect.width / 2)));
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / Math.max(18, rect.height / 2)));
        btn.style.setProperty('--rs-mag-x', `${(dx * 3).toFixed(2)}px`);
        btn.style.setProperty('--rs-mag-y', `${(dy * 2.2).toFixed(2)}px`);
      }

      // 3. Gentle parallax on hero decorative visual layers
      const hero = target.closest<HTMLElement>(PARALLAX_SELECTOR);
      if (hero !== activeParallax) {
        if (activeParallax) resetParallax(activeParallax);
        activeParallax = hero;
      }
      if (hero) {
        const rect = hero.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const px = (((e.clientX - rect.left) / rect.width) - 0.5) * 14;
          const py = (((e.clientY - rect.top) / rect.height) - 0.5) * 10;
          hero.style.setProperty('--rs-px', `${px.toFixed(1)}px`);
          hero.style.setProperty('--rs-py', `${py.toFixed(1)}px`);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lastEvent = e;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onPointerLeaveWindow = () => {
      lastEvent = null;
      clearAll();
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeaveWindow, { passive: true });
    window.addEventListener('blur', onPointerLeaveWindow);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearAll();
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeaveWindow);
      window.removeEventListener('blur', onPointerLeaveWindow);
    };
  }, []);

  return null;
}
