import React, { useRef, useState } from 'react';
import { ModuleCategory, PortalState } from '../types';
import {
  getModuleProgressPercent,
  getModuleSummarySubtitle,
} from '../store/usePortalStore';

interface ProgressBackupViewProps {
  state: PortalState;
  getCategoryProgress: (cat: ModuleCategory) => number;
  onOpenModule: (moduleId: string) => void;
  onImportBackup: (backup: PortalState) => void;
  onResetAllProgress: () => void;
  onRestoreSeed: () => void;
}

export const ProgressBackupView: React.FC<ProgressBackupViewProps> = ({
  state,
  getCategoryProgress,
  onOpenModule,
  onImportBackup,
  onResetAllProgress,
  onRestoreSeed,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const notesPct = getCategoryProgress('notes');
  const quizPct = getCategoryProgress('quiz');
  const flashcardPct = getCategoryProgress('flashcard');
  const simPct = getCategoryProgress('simulation');

  const handleDownloadBackup = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `calisma-portali-yedek-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: 'Yedek dosyası cihazınıza indirildi.',
    });
  };

  const handleUploadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortalState;
      if (!Array.isArray(parsed.modules) || typeof parsed.progress !== 'object') {
        throw new Error('Geçersiz yedek biçimi');
      }
      onImportBackup(parsed);
      setStatusMessage({
        type: 'success',
        text: `"${file.name}" yedeği başarıyla geri yüklendi.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Seçilen dosya geçerli bir Çalışma Portalı JSON yedeği değil.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const categoryBars: {
    label: string;
    pct: number;
    barClass: string;
    textClass?: string;
  }[] = [
    {
      label: 'Ders Notları',
      pct: notesPct,
      barClass: 'bg-info dark:bg-sky-400',
    },
    {
      label: 'İnteraktif Quizler',
      pct: quizPct,
      barClass: 'bg-light-primary dark:bg-dark-primary',
    },
    {
      label: 'Flashcard Desteleri',
      pct: flashcardPct,
      barClass: 'bg-warning dark:bg-amber-400',
    },
    {
      label: 'Simülasyon & 3D',
      pct: simPct,
      barClass: 'bg-success dark:bg-emerald-400',
      textClass: 'text-success dark:text-emerald-300',
    },
  ];

  const getModuleAccentTextClass = (cat: ModuleCategory) => {
    switch (cat) {
      case 'quiz':
        return 'text-light-primary dark:text-dark-primary';
      case 'notes':
        return 'text-info dark:text-sky-300';
      case 'flashcard':
        return 'text-warning dark:text-amber-300';
      case 'simulation':
        return 'text-success dark:text-emerald-300';
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-[22px] lg:text-[28px] font-bold text-light-on-surface dark:text-dark-on-surface">
          İlerleme & Yedekleme
        </h1>
        <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Çalışma verilerinizi JSON olarak yedekleyin veya kategori performansınızı inceleyin.
        </p>
      </div>

      {/* Backup Action Buttons */}
      <section className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownloadBackup}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[44px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[13px] cursor-pointer hover:opacity-90 transition-opacity"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            download
          </span>
          <span>Yedek İndir</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-semibold text-[13px] cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            upload
          </span>
          <span>Yedek Yükle</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleUploadBackup}
          className="hidden"
        />
      </section>

      {statusMessage && (
        <div
          role="status"
          className={`rounded-[14px] px-4 py-3 text-[13px] font-medium flex items-center justify-between gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-success-container text-on-success-container dark:bg-emerald-950 dark:text-emerald-200'
              : 'bg-light-error-container text-light-on-error-container dark:bg-red-950 dark:text-red-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Mesajı kapat"
            className="text-[12px] font-semibold underline cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Responsive 2-column Bento on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Category Bars */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-4">
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Kategori Bazlı İlerleme
          </h2>
          <div className="flex flex-col gap-3.5">
            {categoryBars.map((bar) => (
              <div key={bar.label} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[13px] font-semibold">
                  <span>{bar.label}</span>
                  <span
                    className={`font-mono tabular-nums ${bar.textClass ?? ''}`}
                  >
                    %{bar.pct}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${bar.barClass}`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Module Rows */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-3">
          <h2 className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Modül Özeti
          </h2>
          <div className="flex flex-col divide-y divide-light-surface-container dark:divide-dark-surface-container-high">
            {state.modules.map((mod) => {
              const prog = state.progress[mod.id];
              const pct = getModuleProgressPercent(mod, prog);
              const sub = getModuleSummarySubtitle(mod, prog);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onOpenModule(mod.id)}
                  className="py-3 flex items-center justify-between gap-3 text-left hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-high/50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-[14px] text-light-on-surface dark:text-dark-on-surface truncate">
                      {mod.title}
                    </span>
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {sub}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[14px] font-semibold tabular-nums shrink-0 ${getModuleAccentTextClass(
                      mod.category
                    )}`}
                  >
                    %{pct}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Reset Actions */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {confirmReset ? (
          <div className="flex-1 bg-light-error-container dark:bg-red-950/70 text-light-on-error-container dark:text-red-200 rounded-[16px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-[13px] font-semibold">
              Tüm soru, kart ve bölüm ilerlemeleri sıfırlanacak. Emin misiniz?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetAllProgress();
                  setConfirmReset(false);
                  setStatusMessage({
                    type: 'success',
                    text: 'Tüm modül ilerlemeleri sıfırlandı.',
                  });
                }}
                className="px-4 py-2 rounded-full bg-light-error text-light-on-error text-[12px] font-semibold cursor-pointer"
              >
                Evet, Sıfırla
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface text-[12px] font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex-1 py-3 px-5 min-h-[44px] rounded-full bg-light-error-container dark:bg-red-950/60 text-light-on-error-container dark:text-red-200 font-semibold text-[13px] cursor-pointer hover:opacity-90 transition-opacity"
            >
              Tüm İlerlemeyi Sıfırla
            </button>
            <button
              type="button"
              onClick={() => {
                onRestoreSeed();
                setStatusMessage({
                  type: 'success',
                  text: 'Başlangıç örnek çalışma verileri geri yüklendi.',
                });
              }}
              className="py-3 px-5 min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-semibold text-[13px] cursor-pointer"
            >
              Örnek Verilere Dön
            </button>
          </>
        )}
      </section>
    </div>
  );
};
