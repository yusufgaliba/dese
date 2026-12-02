import React, { useEffect, useRef, useState } from 'react';
import { ModuleProgress } from '../types';

interface Simulation3DViewProps {
  moduleId: string;
  progress?: ModuleProgress;
  onUpdateParams: (
    moduleId: string,
    patch: Partial<Pick<ModuleProgress, 'simSpeed' | 'simFreq' | 'simulationCompleted'>>
  ) => void;
  embedded?: boolean;
}

export const Simulation3DView: React.FC<Simulation3DViewProps> = ({
  moduleId,
  progress,
  onUpdateParams,
  embedded = false,
}) => {
  const speed = progress?.simSpeed ?? 1.0;
  const freq = progress?.simFreq ?? 2.0;
  const isCompleted = progress?.simulationCompleted ?? false;

  const [isPaused, setIsPaused] = useState(false);
  const [showMeridians, setShowMeridians] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paramsRef = useRef({ speed, freq, isPaused, showMeridians });
  const rotRef = useRef({ yaw: 0, pitch: 0.22 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    paramsRef.current = { speed, freq, isPaused, showMeridians };
  }, [speed, freq, isPaused, showMeridians]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let wavePhase = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const parent = canvas.parentElement;
      const w = parent ? Math.max(240, Math.floor(parent.getBoundingClientRect().width)) : 320;
      const h = parent ? Math.max(200, Math.floor(parent.getBoundingClientRect().height)) : 224;
      const { speed: sp, freq: fr, isPaused: paused, showMeridians: meridians } =
        paramsRef.current;

      ctx.fillStyle = '#101415';
      ctx.fillRect(0, 0, w, h);

      // Subtle coordinate baseline
      ctx.strokeStyle = 'rgba(196,197,215,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      // Harmonic Sine Wave
      const amp = Math.min(42, h * 0.16);
      ctx.strokeStyle = 'rgba(56,189,248,0.65)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const y =
          h * 0.5 +
          Math.sin((x / w) * Math.PI * 2 * fr + wavePhase * 2) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Secondary harmonic wave
      ctx.strokeStyle = 'rgba(56,189,248,0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y =
          h * 0.5 +
          Math.cos((x / w) * Math.PI * 2 * fr - wavePhase * 1.4) * (amp * 0.55);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // 3D Wireframe Sphere projection
      const R = Math.min(w, h) * 0.31;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const yaw = rotRef.current.yaw;
      const pitch = rotRef.current.pitch;
      const cY = Math.cos(yaw);
      const sY = Math.sin(yaw);
      const cP = Math.cos(pitch);
      const sP = Math.sin(pitch);

      const project = (x3: number, y3: number, z3: number) => {
        const rx = x3 * cY - z3 * sY;
        const rz0 = x3 * sY + z3 * cY;
        const ry = y3 * cP - rz0 * sP;
        const rz = y3 * sP + rz0 * cP;
        const fov = 280 / (280 + rz + 90);
        return { x: cx + rx * fov, y: cy + ry * fov };
      };

      // Latitude rings
      for (let lat = -60; lat <= 60; lat += 30) {
        const phi = (lat * Math.PI) / 180;
        ctx.strokeStyle =
          lat === 0 ? 'rgba(183,196,255,0.95)' : 'rgba(183,196,255,0.55)';
        ctx.lineWidth = lat === 0 ? 1.8 : 1.2;
        ctx.beginPath();
        for (let lon = 0; lon <= 360; lon += 10) {
          const th = (lon * Math.PI) / 180;
          const x3 = R * Math.cos(phi) * Math.cos(th);
          const y3 = R * Math.sin(phi);
          const z3 = R * Math.cos(phi) * Math.sin(th);
          const pt = project(x3, y3, z3);
          if (lon === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // Longitude meridians
      if (meridians) {
        ctx.strokeStyle = 'rgba(183,196,255,0.35)';
        ctx.lineWidth = 1;
        for (let lon = 0; lon < 180; lon += 30) {
          const th = (lon * Math.PI) / 180;
          ctx.beginPath();
          for (let lat = 0; lat <= 360; lat += 10) {
            const phi = (lat * Math.PI) / 180;
            const x3 = R * Math.cos(phi) * Math.cos(th);
            const y3 = R * Math.sin(phi);
            const z3 = R * Math.cos(phi) * Math.sin(th);
            const pt = project(x3, y3, z3);
            if (lat === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }
      }

      if (!paused) {
        const step = 0.014 * sp;
        rotRef.current.yaw += step;
        wavePhase += step;
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    rotRef.current.yaw += dx * 0.01;
    rotRef.current.pitch = Math.max(
      -1.2,
      Math.min(1.2, rotRef.current.pitch + dy * 0.01)
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture not held
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {!embedded && (
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[22px] lg:text-[28px] font-bold text-light-on-surface dark:text-dark-on-surface">
            3D Küre & Dalga Modeli
          </h1>
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Çevrimdışı 3D tel kafes ve dalga simülatörü. Küreyi sürükleyerek açıyı değiştirebilirsiniz.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Interactive Canvas Stage */}
        <div className="lg:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-2.5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-2">
          <div className="w-full h-60 sm:h-72 lg:h-96 rounded-[12px] bg-[#101415] overflow-hidden relative">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
              aria-label="3D küre ve sinüs dalgası simülasyon alanı"
            />
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="px-3 py-1.5 min-h-[36px] rounded-full bg-black/55 text-white text-[12px] font-semibold backdrop-blur-sm hover:bg-black/75 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {isPaused ? 'play_arrow' : 'pause'}
                </span>
                <span>{isPaused ? 'Başlat' : 'Duraklat'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  rotRef.current = { yaw: 0, pitch: 0.22 };
                  onUpdateParams(moduleId, { simSpeed: 1.0, simFreq: 2.0 });
                }}
                className="px-3 py-1.5 min-h-[36px] rounded-full bg-black/55 text-white text-[12px] font-semibold backdrop-blur-sm hover:bg-black/75 transition-colors cursor-pointer"
              >
                Sıfırla
              </button>
            </div>
          </div>
        </div>

        {/* Control & Concept Deck */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Model Parametreleri
            </h2>

            <label className="flex flex-col gap-1.5">
              <span className="flex justify-between text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                <span>Dönüş Hızı</span>
                <span className="font-mono tabular-nums">{speed.toFixed(1)}x</span>
              </span>
              <input
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={speed}
                onChange={(e) =>
                  onUpdateParams(moduleId, { simSpeed: parseFloat(e.target.value) })
                }
                className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="flex justify-between text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                <span>Dalga Frekansı</span>
                <span className="font-mono tabular-nums">{freq.toFixed(1)} Hz</span>
              </span>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.5"
                value={freq}
                onChange={(e) =>
                  onUpdateParams(moduleId, { simFreq: parseFloat(e.target.value) })
                }
                className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between pt-1 cursor-pointer min-h-[44px]">
              <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Boylam Meridyenleri
              </span>
              <input
                type="checkbox"
                checked={showMeridians}
                onChange={(e) => setShowMeridians(e.target.checked)}
                className="w-5 h-5 rounded accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateParams(moduleId, { simulationCompleted: !isCompleted })
            }
            className={`w-full py-3 px-4 min-h-[44px] rounded-full font-semibold text-[13px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
              isCompleted
                ? 'bg-success-container text-on-success-container dark:bg-emerald-950 dark:text-emerald-200'
                : 'bg-success text-on-success hover:opacity-90'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isCompleted ? 'check_circle' : 'task_alt'}
            </span>
            <span>
              {isCompleted ? 'Tamamlandı (%100)' : 'Tamamlandı İşaretle (%100)'}
            </span>
          </button>
        </section>
      </div>
    </div>
  );
};
