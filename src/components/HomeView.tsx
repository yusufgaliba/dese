import React, { useMemo, useState } from 'react';
import { AppView, ModuleCategory, ModuleProgress, StudyModule } from '../types';
import {
  getModuleProgressPercent,
  getModuleSummarySubtitle,
} from '../store/usePortalStore';

interface HomeViewProps {
  modules: StudyModule[];
  progress: Record<string, ModuleProgress>;
  lastActiveModuleId: string;
  overallProgress: number;
  overallAccuracy: number;
  completedModulesCount: number;
  totalModules: number;
  onOpenModule: (moduleId: string) => void;
  onNavigate: (view: AppView) => void;
}

type FilterTab = 'all' | ModuleCategory;

const CATEGORY_META: Record<
  ModuleCategory,
  {
    label: string;
    badgeClass: string;
    barClass: string;
  }
> = {
  notes: {
    label: 'Ders Notları',
    badgeClass:
      'bg-info-container text-on-info-container dark:bg-sky-950 dark:text-sky-200',
    barClass: 'bg-info dark:bg-sky-400',
  },
  quiz: {
    label: 'İnteraktif Quiz',
    badgeClass:
      'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container',
    barClass: 'bg-light-primary dark:bg-dark-primary',
  },
  flashcard: {
    label: 'Flashcard',
    badgeClass:
      'bg-warning-container text-on-warning-container dark:bg-amber-950 dark:text-amber-200',
    barClass: 'bg-warning dark:bg-amber-400',
  },
  simulation: {
    label: 'Simülasyon & 3D',
    badgeClass:
      'bg-success-container text-on-success-container dark:bg-emerald-950 dark:text-emerald-200',
    barClass: 'bg-success dark:bg-emerald-400',
  },
};

export const HomeView: React.FC<HomeViewProps> = ({
  modules,
  progress,
  lastActiveModuleId,
  overallProgress,
  overallAccuracy,
  completedModulesCount,
  totalModules,
  onOpenModule,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  const heroModule = useMemo(() => {
    return (
      modules.find((m) => m.id === lastActiveModuleId) ?? modules[0] ?? null
    );
  }, [modules, lastActiveModuleId]);

  const heroPercent = heroModule
    ? getModuleProgressPercent(heroModule, progress[heroModule.id])
    : 0;
  const heroSubtitle = heroModule
    ? getModuleSummarySubtitle(heroModule, progress[heroModule.id])
    : '';

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return modules.filter((m) => {
      if (activeFilter !== 'all' && m.category !== activeFilter) return false;
      if (!q) return true;
      return (
        m.title.toLocaleLowerCase('tr').includes(q) ||
        m.description.toLocaleLowerCase('tr').includes(q) ||
        CATEGORY_META[m.category].label.toLocaleLowerCase('tr').includes(q)
      );
    });
  }, [modules, activeFilter, searchQuery]);

  // SVG Ring math: r=28 => circumference = 2 * pi * 28 = 175.93
  const circumference = 175.93;
  const strokeDashoffset =
    circumference - (circumference * Math.min(100, Math.max(0, overallProgress))) / 100;

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* Top Hero + Progress Bento Row (1-col mobile, 2-col desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Resume Hero Card */}
        {heroModule && (
          <section className="lg:col-span-2 bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container rounded-[20px] p-5 lg:p-6 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold tracking-wide opacity-85">
                Son Kalınan Yer
              </span>
              <h1 className="font-display text-[26px] lg:text-[32px] leading-tight font-bold text-balance">
                {heroModule.title}
              </h1>
              <p className="text-[14px] opacity-90 tabular-nums">
                {heroSubtitle} • %{heroPercent} tamamlandı
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onOpenModule(heroModule.id)}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary font-semibold text-[14px] w-full sm:w-auto cursor-pointer hover:opacity-95 transition-opacity"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  play_arrow
                </span>
                <span>Kaldığın Yerden Devam Et</span>
              </button>
            </div>
          </section>
        )}

        {/* Compact Progress Bento */}
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-5 flex items-center justify-between gap-4 border border-light-surface-container dark:border-dark-surface-container-high">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Genel İlerleme
            </span>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="font-headline text-[28px] leading-tight font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                %{overallProgress}
              </span>
              <span className="font-mono text-[12px] font-semibold text-success dark:text-emerald-300 tabular-nums">
                %{overallAccuracy} Doğruluk
              </span>
            </div>
            <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {completedModulesCount} / {totalModules} modül tamamlandı
            </span>
          </div>
          <svg
            viewBox="0 0 72 72"
            className="w-16 h-16 shrink-0"
            aria-label={`Genel ilerleme yüzde ${overallProgress}`}
          >
            <circle
              cx="36"
              cy="36"
              r="28"
              fill="none"
              className="stroke-light-surface-container dark:stroke-dark-surface-container-high"
              strokeWidth="7"
            />
            <circle
              cx="36"
              cy="36"
              r="28"
              fill="none"
              className="stroke-light-primary dark:stroke-dark-primary transition-all duration-300"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 36 36)"
            />
          </svg>
        </section>
      </div>

      {/* Mobile Quick Hub Shortcuts (Direct 1-tap access to Flashcard & 3D Sim) */}
      <section className="grid grid-cols-2 gap-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('flashcards')}
          className="flex items-center gap-2.5 px-3.5 py-3 rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-surface-container dark:border-dark-surface-container-high text-left cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              style
            </span>
          </span>
          <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            Flashcard Desteleri
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('simulation')}
          className="flex items-center gap-2.5 px-3.5 py-3 rounded-[16px] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-surface-container dark:border-dark-surface-container-high text-left cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              view_in_ar
            </span>
          </span>
          <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            Simülasyon & 3D
          </span>
        </button>
      </section>

      {/* Search + Category Chips */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="relative flex items-center w-full sm:max-w-xs">
          <span className="sr-only">Modül ara</span>
          <span
            className="material-symbols-outlined absolute left-3.5 text-light-outline dark:text-dark-outline pointer-events-none text-[18px]"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Modül ara..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-surface-container dark:border-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[14px] placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          />
        </label>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { id: 'all', label: `Tümü (${modules.length})` },
              { id: 'notes', label: 'Ders Notları' },
              { id: 'quiz', label: 'Quizler' },
              { id: 'flashcard', label: 'Flashcard' },
              { id: 'simulation', label: 'Simülasyon' },
            ] as { id: FilterTab; label: string }[]
          ).map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 min-h-[38px] rounded-full text-[12px] font-semibold shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-surface-container dark:border-dark-surface-container-high hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Module List / Responsive Multi-Column Grid */}
      {filteredModules.length === 0 ? (
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-8 text-center flex flex-col items-center gap-3 border border-light-surface-container dark:border-dark-surface-container-high">
          <span className="material-symbols-outlined text-[32px] text-light-outline dark:text-dark-outline">
            search_off
          </span>
          <p className="text-[15px] font-medium text-light-on-surface dark:text-dark-on-surface">
            Aramanızla eşleşen modül bulunamadı.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredModules.map((mod) => {
            const pct = getModuleProgressPercent(mod, progress[mod.id]);
            const subtitle = getModuleSummarySubtitle(mod, progress[mod.id]);
            const meta = CATEGORY_META[mod.category];
            const categoryText = mod.isExternalHtml ? 'Harici HTML' : meta.label;

            return (
              <article
                key={mod.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-5 flex flex-col justify-between gap-3 border border-light-surface-container dark:border-dark-surface-container-high"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap ${meta.badgeClass}`}
                    >
                      {categoryText}
                    </span>
                    <span className="font-mono text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      %{pct}
                    </span>
                  </div>
                  <h2 className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug">
                    {mod.title}
                  </h2>
                  <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                    {mod.description}
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-1">
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                      {subtitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenModule(mod.id)}
                      className="px-4 py-2 min-h-[38px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      Devam Et
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
