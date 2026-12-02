import React from 'react';
import { AppView, ModuleCategory, ModuleMode, ModuleProgress, StudyModule } from '../types';
import {
  getModuleFlashcardTally,
  getModuleProgressPercent,
  getModuleQuizTally,
} from '../store/usePortalStore';

interface CategoryHubViewProps {
  category: Exclude<ModuleCategory, 'simulation'>;
  modules: StudyModule[];
  progress: Record<string, ModuleProgress>;
  onOpenModule: (moduleId: string, mode?: ModuleMode) => void;
  onNavigate: (view: AppView) => void;
}

const HUB_CONFIG: Record<
  Exclude<ModuleCategory, 'simulation'>,
  {
    title: string;
    subtitle: string;
    badgeLabel: string;
    badgeClass: string;
    barClass: string;
    mode: ModuleMode;
  }
> = {
  notes: {
    title: 'Ders Notları',
    subtitle: 'Bölüm bazlı ilerleme takibi ve kişisel notlar.',
    badgeLabel: 'Ders Notu',
    badgeClass:
      'bg-info-container text-on-info-container dark:bg-sky-950 dark:text-sky-200',
    barClass: 'bg-info dark:bg-sky-400',
    mode: 'notes',
  },
  quiz: {
    title: 'İnteraktif Quizler',
    subtitle: 'Doğru-yanlış takibi ve açıklamalı soru çözümü.',
    badgeLabel: 'İnteraktif Quiz',
    badgeClass:
      'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container',
    barClass: 'bg-light-primary dark:bg-dark-primary',
    mode: 'quiz',
  },
  flashcard: {
    title: 'Flashcard Desteleri',
    subtitle: 'Aktif hatırlama ve aralıklı tekrar kartları.',
    badgeLabel: 'Flashcard',
    badgeClass:
      'bg-warning-container text-on-warning-container dark:bg-amber-950 dark:text-amber-200',
    barClass: 'bg-warning dark:bg-amber-400',
    mode: 'flashcard',
  },
};

export const CategoryHubView: React.FC<CategoryHubViewProps> = ({
  category,
  modules,
  progress,
  onOpenModule,
  onNavigate,
}) => {
  const cfg = HUB_CONFIG[category];
  const filtered = modules.filter((m) => m.category === category);

  return (
    <div className="flex flex-col gap-5">
      {/* Mobile Category Quick Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {(
          [
            { view: 'notes', label: 'Ders Notları', active: category === 'notes' },
            { view: 'quizzes', label: 'Quizler', active: category === 'quiz' },
            { view: 'flashcards', label: 'Flashcard', active: category === 'flashcard' },
            { view: 'simulation', label: 'Simülasyon 3D', active: false },
          ] as { view: AppView; label: string; active: boolean }[]
        ).map((item) => (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            className={`px-3.5 py-2 min-h-[38px] rounded-full text-[12px] font-semibold shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
              item.active
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-surface-container dark:border-dark-surface-container-high'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-[22px] lg:text-[28px] font-bold text-light-on-surface dark:text-dark-on-surface">
          {cfg.title}
        </h1>
        <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {cfg.subtitle}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-8 text-center flex flex-col items-center gap-3 border border-light-surface-container dark:border-dark-surface-container-high">
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Bu kategoride henüz modül bulunmuyor.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold cursor-pointer"
          >
            HTML Modül Ekle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((mod) => {
            const prog = progress[mod.id];
            const pct = getModuleProgressPercent(mod, prog);

            let topRightMeta = '';
            let bottomLeftMeta = '';
            if (mod.isExternalHtml) {
              topRightMeta = `%${pct}`;
              bottomLeftMeta = mod.sourcePath || 'Harici HTML';
            } else if (category === 'notes') {
              const total = mod.noteSections.length;
              const read = prog?.readSectionIds.length ?? 0;
              topRightMeta = `${total} Bölüm`;
              bottomLeftMeta = `%${pct} • ${read}/${total} bölüm`;
            } else if (category === 'quiz') {
              const total = mod.quizQuestions.length;
              const { correct, wrong } = getModuleQuizTally(mod, prog);
              topRightMeta = `${total} Soru`;
              bottomLeftMeta = `%${pct} • ${correct}D / ${wrong}Y`;
            } else if (category === 'flashcard') {
              const total = mod.flashcards.length;
              const { known } = getModuleFlashcardTally(mod, prog);
              topRightMeta = `${total} Kart`;
              bottomLeftMeta = `%${pct} • ${known} Bilinen`;
            }

            return (
              <article
                key={mod.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col justify-between gap-3"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap ${cfg.badgeClass}`}
                    >
                      {mod.isExternalHtml ? 'Harici HTML' : cfg.badgeLabel}
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {topRightMeta}
                    </span>
                  </div>
                  <h2 className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {mod.title}
                  </h2>
                  <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                    {mod.description}
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-1">
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${cfg.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                      {bottomLeftMeta}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModule(
                          mod.id,
                          mod.isExternalHtml ? mod.primaryMode : cfg.mode
                        )
                      }
                      className="px-4 py-2 min-h-[38px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      Devam Et
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
