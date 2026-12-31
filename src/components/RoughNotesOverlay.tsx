import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Pencil, Trash2, X } from 'lucide-react';
import { soundFx } from '../lib/doodleSoundFx';

interface RoughNotesOverlayProps {
  open: boolean;
  onClose: () => void;
}

export const RoughNotesOverlay: React.FC<RoughNotesOverlayProps> = ({ open, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<'pencil' | 'eraser'>('pencil');
  const [inkColor, setInkColor] = useState<'#1E293B' | '#0D9488' | '#D97706'>('#1E293B');

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.floor(rect.width * dpr);
      const nextH = Math.floor(rect.height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
        }
      }
    };
    const rafId = window.requestAnimationFrame(syncSize);
    window.addEventListener('resize', syncSize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [open]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPtRef.current = getPoint(e);
    if (tool === 'eraser') soundFx.erase();
    else soundFx.tap();
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPtRef.current) return;
    const pt = getPoint(e);
    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 2.8;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handleUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    soundFx.erase();
  };

  return (
    <div className="absolute inset-0 z-20 rounded-3xl bg-white/70 backdrop-blur-[1px] border-2 border-dashed border-[#0D9488] flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-white/95 border-b border-slate-200 rounded-t-3xl">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-800 whitespace-nowrap">Draw</span>
          <span className="text-xs text-slate-400 hidden sm:inline">Sketch sums, tallies, or ideas</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTool('pencil')}
            className={`tactile-btn min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap ${
              tool === 'pencil'
                ? 'bg-[#1E293B] text-white'
                : 'bg-[#F3F2EE] text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Pencil</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`tactile-btn min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold whitespace-nowrap ${
              tool === 'eraser'
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#F3F2EE] text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Eraser</span>
          </button>
          <div className="hidden sm:flex items-center gap-1.5 px-2 border-l border-slate-200">
            {(['#1E293B', '#0D9488', '#D97706'] as const).map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Ink color ${color}`}
                onClick={() => {
                  setTool('pencil');
                  setInkColor(color);
                }}
                className={`w-7 h-7 rounded-full border-2 transition-transform ${
                  inkColor === color && tool === 'pencil' ? 'scale-110 border-slate-900' : 'border-white'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="tactile-btn min-h-[40px] inline-flex items-center gap-1 px-3 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn min-h-[40px] inline-flex items-center gap-1 px-3.5 rounded-xl text-xs font-semibold bg-[#0D9488] text-white hover:bg-[#0F766E] whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        className="flex-1 w-full h-full touch-none cursor-crosshair"
      />
    </div>
  );
};
