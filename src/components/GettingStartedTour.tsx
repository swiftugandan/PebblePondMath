import React, { useEffect, useRef } from 'react';
import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import { soundFx } from '../lib/doodleSoundFx';
import type { AvatarId } from '../types';

interface GettingStartedTourProps {
  open: boolean;
  childName: string;
  childAvatar: AvatarId;
  onClose: () => void;
}

function isVisibleSelector(selector: string): boolean {
  const el = document.querySelector(selector);
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export const GettingStartedTour: React.FC<GettingStartedTourProps> = ({
  open,
  childName,
  onClose,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let instance: ReturnType<typeof driver> | null = null;

    // Wait a beat so Today's Plan elements are painted before Driver.js spotlights them
    const timer = window.setTimeout(() => {
      if (cancelled) return;

      const candidateSteps: DriveStep[] = [
        {
          popover: {
            title: `Welcome, ${childName}!`,
            description:
              'Here is a quick look around your maths puzzle book. You can open Quick Tour from the bottom of the page anytime.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="next-up"]',
          popover: {
            title: 'Your Next Puzzle',
            description:
              'Tap Start to jump right in. Inside any puzzle, tap Draw to sketch your ideas or Clue if you want a gentle nudge.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="two-doors"]',
          popover: {
            title: 'Puzzles & Games',
            description:
              'Explore all 83 hands-on boards (or print any puzzle on paper) and play calm stick-figure maths games. Any missed game questions wait quietly in Practice for double stars.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="parent-space"]',
          popover: {
            title: 'Grown-Up Corner',
            description:
              'Parents can unlock Parents with a 4-digit PIN to check progress, add another child, turn on cloud sync, or view answers.',
            side: 'bottom',
            align: 'end',
          },
        },
      ];

      const visibleSteps = candidateSteps.filter(
        (step) =>
          !step.element || (typeof step.element === 'string' && isVisibleSelector(step.element)),
      );

      instance = driver({
        showProgress: true,
        progressText: '{{current}} of {{total}}',
        nextBtnText: 'Next →',
        prevBtnText: '← Back',
        doneBtnText: 'Let’s Go',
        allowClose: true,
        smoothScroll: true,
        stagePadding: 8,
        stageRadius: 14,
        overlayColor: '#0F172A',
        overlayOpacity: 0.45,
        popoverClass: 'pebblepond-driver-popover',
        steps: visibleSteps,
        onNextClick: () => {
          if (!instance) return;
          if (instance.isLastStep()) {
            soundFx.chime();
            instance.destroy();
          } else {
            soundFx.tap();
            instance.moveNext();
          }
        },
        onPrevClick: () => {
          if (!instance) return;
          soundFx.tap();
          instance.movePrevious();
        },
        onCloseClick: () => {
          soundFx.tap();
          instance?.destroy();
        },
        onDestroyed: () => {
          if (!cancelled) {
            onCloseRef.current();
          }
        },
      });

      soundFx.tap();
      instance.drive();
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (instance && instance.isActive()) {
        instance.destroy();
      }
    };
  }, [open, childName]);

  return null;
};
