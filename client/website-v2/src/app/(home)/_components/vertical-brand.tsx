'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

gsap.registerPlugin(ScrollTrigger);

const VerticalBrand = () => {
  const rightTextRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || typeof document === 'undefined') return;

    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = rightTextRef.current;
        if (!el) return;

        const ctx = gsap.context(() => {
          gsap.to(el, {
            y: 200,
            ease: 'none',
            scrollTrigger: {
              trigger: document.documentElement,
              scroller: window,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 1,
              invalidateOnRefresh: true,
            },
          });
          ScrollTrigger.refresh();
        }, el);

        const refresh = () => ScrollTrigger.refresh();
        window.addEventListener('resize', refresh);
        window.addEventListener('load', refresh);

        cleanupRef.current = () => {
          window.removeEventListener('resize', refresh);
          window.removeEventListener('load', refresh);
          ctx.revert();
          cleanupRef.current = null;
        };
      });
    });

    return () => {
      cancelAnimationFrame(id);
      cleanupRef.current?.();
    };
  }, [mounted]);

  if (!mounted || typeof document === 'undefined') return null;

  const content = (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[8] hidden overflow-hidden lg:block"
    >
      <div
        className="absolute top-1/2 right-4 -translate-y-1/2 xl:right-8 2xl:right-16"
        ref={rightTextRef}
      >
        <span
          className="block font-bold text-7xl text-muted-foreground/10 uppercase tracking-[0.2em] xl:text-8xl 2xl:text-9xl"
          style={{
            writingMode: 'vertical-rl',
            textOrientation: 'mixed',
            whiteSpace: 'nowrap',
          }}
        >
          STABLE GHANA CEDIS
        </span>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};

export default VerticalBrand;
