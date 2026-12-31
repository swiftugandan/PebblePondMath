import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { soundFx } from '../lib/doodleSoundFx';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  meta?: string;
  icon?: React.ReactNode;
}

interface ModernSelectProps<T extends string | number> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  placeholder?: string;
  size?: 'sm' | 'md';
  align?: 'left' | 'right';
  monospace?: boolean;
  fullWidth?: boolean;
  triggerLabelOverride?: string;
  className?: string;
  menuClassName?: string;
  disabled?: boolean;
}

export function ModernSelect<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = 'Select an option',
  size = 'md',
  align = 'left',
  monospace = false,
  fullWidth = true,
  triggerLabelOverride,
  className = '',
  menuClassName = '',
  disabled = false,
}: ModernSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value),
    ),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = selectedIndex >= 0 ? selectedIndex : 0;
      setActiveIndex(idx);
      window.requestAnimationFrame(() => {
        optionRefs.current[idx]?.scrollIntoView({ block: 'nearest' });
      });
    }
  }, [open, selectedIndex]);

  const selectOption = (opt: SelectOption<T>) => {
    soundFx.tap();
    if (opt.value !== value) {
      onChange(opt.value);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        soundFx.tap();
        setOpen(true);
        return;
      }
      if (e.key === 'ArrowDown') {
        const next = (activeIndex + 1) % options.length;
        setActiveIndex(next);
        optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        const prev = (activeIndex - 1 + options.length) % options.length;
        setActiveIndex(prev);
        optionRefs.current[prev]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' || e.key === ' ') {
        const target = options[activeIndex];
        if (target) selectOption(target);
      }
    } else if (open && e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
      optionRefs.current[0]?.scrollIntoView({ block: 'nearest' });
    } else if (open && e.key === 'End') {
      e.preventDefault();
      const last = options.length - 1;
      setActiveIndex(last);
      optionRefs.current[last]?.scrollIntoView({ block: 'nearest' });
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[40px] px-3 py-1.5 text-xs rounded-xl gap-2'
      : 'min-h-[44px] px-3.5 py-2 text-sm rounded-xl gap-2.5';

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? 'w-full' : 'inline-block'} ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => {
          if (disabled) return;
          soundFx.tap();
          setOpen((o) => !o);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`tactile-btn ${fullWidth ? 'w-full' : ''} inline-flex items-center justify-between border bg-white font-semibold text-[#1E293B] transition-all focus-visible:outline-none focus-visible:border-[#0D9488] focus-visible:ring-2 focus-visible:ring-[#0D9488]/20 disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${
          open
            ? 'border-[#0D9488] ring-2 ring-[#0D9488]/15'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {!triggerLabelOverride && selectedOption?.icon && (
            <span className="shrink-0 flex items-center">{selectedOption.icon}</span>
          )}
          <span className={`truncate ${monospace ? 'font-mono tabular-nums' : ''}`}>
            {triggerLabelOverride ?? selectedOption?.label ?? placeholder}
          </span>
          {!triggerLabelOverride && selectedOption?.meta && (
            <span className="text-xs font-normal text-slate-500 whitespace-nowrap shrink-0">
              {selectedOption.meta}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0D9488]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute z-30 mt-1.5 min-w-full w-max max-w-[min(280px,90vw)] max-h-64 overflow-y-auto rounded-2xl border border-[#D6D3CD] bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.10)] space-y-0.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuClassName}`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === activeIndex;
            return (
              <button
                key={String(opt.value)}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => selectOption(opt)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left text-sm transition-colors ${
                  isSelected
                    ? 'bg-[#CCFBF1]/50 text-[#0F766E] font-semibold'
                    : isHighlighted
                      ? 'bg-[#F3F2EE] text-[#1E293B] font-medium'
                      : 'text-slate-700 hover:bg-[#F3F2EE] font-medium'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {opt.icon && <span className="shrink-0 flex items-center">{opt.icon}</span>}
                  <span className={`truncate ${monospace ? 'font-mono tabular-nums' : ''}`}>
                    {opt.label}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2 shrink-0">
                  {opt.meta && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isSelected ? 'text-[#0F766E]/80' : 'text-slate-400'
                      }`}
                    >
                      {opt.meta}
                    </span>
                  )}
                  {isSelected && <Check className="w-4 h-4 text-[#0D9488] shrink-0" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
