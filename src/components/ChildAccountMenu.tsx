import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Lock, Plus, Users } from 'lucide-react';
import { soundFx } from '../lib/doodleSoundFx';
import type { ChildProfile } from '../types';
import { StickCharacter } from './StickFigures';

interface ChildAccountMenuProps {
  childrenList: ChildProfile[];
  activeChild: ChildProfile;
  onSelectChild: (childId: string) => void;
  onManageProfiles: () => void;
  variant?: 'header' | 'home';
  align?: 'left' | 'right';
}

export const ChildAccountMenu: React.FC<ChildAccountMenuProps> = ({
  childrenList,
  activeChild,
  onSelectChild,
  onManageProfiles,
  variant = 'header',
  align = 'right',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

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

  const handleChoose = (childId: string) => {
    soundFx.tap();
    setOpen(false);
    if (childId !== activeChild.id) {
      onSelectChild(childId);
    }
    triggerRef.current?.focus();
  };

  const handleManage = () => {
    soundFx.tap();
    setOpen(false);
    onManageProfiles();
  };

  const hasMultiple = childrenList.length > 1;

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      {variant === 'header' ? (
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={`Playing as ${activeChild.name}. Open child profile switcher`}
          onClick={() => {
            soundFx.tap();
            setOpen((o) => !o);
          }}
          className={`tactile-btn min-h-[44px] px-2.5 sm:px-3 rounded-xl border bg-white text-xs font-semibold text-[#1E293B] inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]/25 ${
            open
              ? 'border-[#0D9488] ring-2 ring-[#0D9488]/15'
              : 'border-slate-300 hover:border-[#0D9488]'
          }`}
        >
          <StickCharacter
            avatar={activeChild.avatarId}
            mood="happy"
            size={24}
            className="shrink-0"
          />
          <span className="max-w-[72px] sm:max-w-[104px] truncate">{activeChild.name}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180 text-[#0D9488]' : ''
            }`}
          />
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={hasMultiple ? 'Switch active child profile' : 'View child profile or add sibling'}
          onClick={() => {
            soundFx.tap();
            setOpen((o) => !o);
          }}
          className={`tactile-btn min-h-[40px] px-3 py-1.5 rounded-xl border bg-white text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]/25 ${
            open
              ? 'border-[#0D9488] text-[#0F766E] ring-2 ring-[#0D9488]/15'
              : 'border-slate-300 hover:border-[#0D9488] hover:text-[#1E293B]'
          }`}
        >
          <span>{hasMultiple ? 'Switch child' : 'Add sibling'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180 text-[#0D9488]' : ''
            }`}
          />
        </button>
      )}

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Child profiles"
          className={`absolute z-40 mt-1.5 w-[272px] max-w-[90vw] rounded-2xl border border-[#D6D3CD] bg-white p-1.5 shadow-[0_12px_30px_rgba(15,23,42,0.12)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold text-slate-500">
            Playing now
          </div>

          <div className="space-y-0.5 max-h-64 overflow-y-auto">
            {childrenList.map((child) => {
              const isActive = child.id === activeChild.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => handleChoose(child.id)}
                  className={`w-full min-h-[48px] px-2.5 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-[#CCFBF1]/50 text-[#0F766E]'
                      : 'text-slate-700 hover:bg-[#F3F2EE]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <StickCharacter
                      avatar={child.avatarId}
                      mood={isActive ? 'happy' : 'idle'}
                      size={30}
                      className="shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#1E293B] truncate">
                        {child.name}
                      </span>
                      <span className="block text-[11px] font-mono tabular-nums text-slate-500">
                        Year {child.yearLevel} · {child.totalStars}★ · {child.gameTokens}{' '}
                        {child.gameTokens === 1 ? 'token' : 'tokens'}
                      </span>
                    </span>
                  </span>

                  {isActive && (
                    <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-semibold text-[#0F766E]">
                      <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                      <span>Playing</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="my-1.5 border-t border-slate-100" />

          <button
            type="button"
            role="menuitem"
            onClick={handleManage}
            className="w-full min-h-[42px] px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold text-[#1E293B] hover:bg-[#F3F2EE] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              {hasMultiple ? (
                <Users className="w-4 h-4 text-[#0D9488] shrink-0" />
              ) : (
                <Plus className="w-4 h-4 text-[#0D9488] shrink-0" />
              )}
              <span>{hasMultiple ? 'Manage child profiles' : 'Add a sibling profile'}</span>
            </span>
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
