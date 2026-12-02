import React, { useEffect, useMemo, useState } from 'react';
import { ModuleMode, ModuleProgress, NoteBlock, StudyModule } from '../types';
import {
  getModuleFlashcardTally,
  getModuleProgressPercent,
  getModuleQuizTally,
} from '../store/usePortalStore';
import { Simulation3DView } from './Simulation3DView';
import { AdaptiveHtmlStage } from './AdaptiveHtmlStage';

interface ModulePlayerViewProps {
  module: StudyModule;
  progress?: ModuleProgress;
  initialMode?: ModuleMode;
  darkMode: boolean;
  onAnswerQuiz: (moduleId: string, questionId: string, optionIndex: number) => void;
  onSetQuestionIndex: (moduleId: string, index: number) => void;
  onResetQuiz: (moduleId: string) => void;
  onMarkFlashcard: (
    moduleId: string,
    cardId: string,
    status: 'known' | 'review'
  ) => void;
  onSetFlashcardIndex: (moduleId: string, index: number) => void;
  onToggleNoteSection: (moduleId: string, sectionId: string) => void;
  onUpdatePersonalNote: (moduleId: string, note: string) => void;
  onUpdateSimParams: (
    moduleId: string,
    patch: Partial<Pick<ModuleProgress, 'simSpeed' | 'simFreq' | 'simulationCompleted'>>
  ) => void;
  onUpdateExternalProgress: (moduleId: string, percent: number) => void;
  onDeleteCustomModule?: (moduleId: string) => void;
  onModeChange?: (mode: ModuleMode) => void;
  onBack: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const NoteBlockRenderer: React.FC<{ block: NoteBlock }> = ({ block }) => {
  switch (block.type) {
    case 'subheading':
      return (
        <h3 className="font-title text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface pt-1">
          {block.text}
        </h3>
      );
    case 'paragraph':
      return (
        <p className="text-[14px] lg:text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
          {block.text}
        </p>
      );
    case 'list':
      return block.ordered ? (
        <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-[14px] lg:text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      ) : (
        <ul className="list-disc pl-5 flex flex-col gap-1.5 text-[14px] lg:text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <div className="w-full overflow-x-auto rounded-[12px] border border-light-surface-container dark:border-dark-surface-container-high">
          <table className="w-full text-left border-collapse text-[13px]">
            {block.headers.length > 0 && (
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <tr>
                  {block.headers.map((h, i) => (
                    <th
                      key={i}
                      className="px-3.5 py-2.5 font-semibold text-light-on-surface dark:text-dark-on-surface border-b border-light-surface-container dark:border-dark-surface-container-high whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-light-surface-container dark:divide-dark-surface-container-high">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2.5 text-light-on-surface dark:text-dark-on-surface tabular-nums"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'code':
      return (
        <pre className="w-full overflow-x-auto p-3.5 rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-high font-mono text-[12px] lg:text-[13px] text-light-on-surface dark:text-dark-on-surface">
          <code>{block.code}</code>
        </pre>
      );
    case 'callout':
      return (
        <div className="rounded-[12px] p-3.5 bg-light-primary-container/50 dark:bg-dark-primary-container/35 text-light-on-surface dark:text-dark-on-surface text-[13px] leading-relaxed">
          {block.text}
        </div>
      );
    case 'link':
      return (
        <a
          href={block.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline w-fit"
        >
          <span>{block.label}</span>
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            open_in_new
          </span>
        </a>
      );
  }
};

export const ModulePlayerView: React.FC<ModulePlayerViewProps> = ({
  module,
  progress,
  initialMode,
  darkMode,
  onAnswerQuiz,
  onSetQuestionIndex,
  onResetQuiz,
  onMarkFlashcard,
  onSetFlashcardIndex,
  onToggleNoteSection,
  onUpdatePersonalNote,
  onUpdateSimParams,
  onUpdateExternalProgress,
  onDeleteCustomModule,
  onModeChange,
  onBack,
}) => {
  const resolveDefaultMode = (): ModuleMode => {
    if (initialMode) return initialMode;
    if (module.category === 'simulation' && !module.isExternalHtml) {
      return 'simulation';
    }
    return module.primaryMode;
  };

  const [activeMode, setActiveMode] = useState<ModuleMode>(resolveDefaultMode);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showHtmlSource, setShowHtmlSource] = useState(false);
  const [applyPortalTheme, setApplyPortalTheme] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectMode = (mode: ModuleMode) => {
    setActiveMode(mode);
    setShowHtmlSource(false);
    setIsCardFlipped(false);
    onModeChange?.(mode);
  };

  useEffect(() => {
    setActiveMode(resolveDefaultMode());
    setIsCardFlipped(false);
    setShowHint(false);
    setShowHtmlSource(false);
    setIsFullscreen(false);
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [module.id, initialMode]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const quizQuestions = module.quizQuestions;
  const flashcards = module.flashcards;
  const noteSections = module.noteSections;

  const availableTabs = useMemo(() => {
    if (module.isExternalHtml) {
      const tabs: { id: ModuleMode; label: string }[] = [];
      if (noteSections.length > 0) tabs.push({ id: 'notes', label: 'Notlar' });
      if (quizQuestions.length > 0) tabs.push({ id: 'quiz', label: 'Quiz' });
      if (flashcards.length > 0) tabs.push({ id: 'flashcard', label: 'Flashcard' });
      tabs.push({ id: 'html', label: 'Etkileşimli Sahne' });
      return tabs;
    }
    if (module.category === 'simulation') return [];
    return [
      { id: 'quiz' as ModuleMode, label: 'Quiz' },
      { id: 'flashcard' as ModuleMode, label: 'Flashcard' },
      { id: 'notes' as ModuleMode, label: 'Notlar' },
    ];
  }, [
    module.isExternalHtml,
    module.category,
    noteSections.length,
    quizQuestions.length,
    flashcards.length,
  ]);

  const qIndex = Math.min(
    progress?.currentQuestionIndex ?? 0,
    Math.max(0, quizQuestions.length - 1)
  );
  const currentQuestion = quizQuestions[qIndex];
  const selectedOption = currentQuestion
    ? progress?.quizAnswers[currentQuestion.id]
    : undefined;
  const quizTally = getModuleQuizTally(module, progress);

  const fcIndex = Math.min(
    progress?.currentCardIndex ?? 0,
    Math.max(0, flashcards.length - 1)
  );
  const currentCard = flashcards[fcIndex];
  const fcTally = getModuleFlashcardTally(module, progress);

  const readIds = progress?.readSectionIds ?? [];
  const modulePercent = getModuleProgressPercent(module, progress);

  const isFullWidthLayout = Boolean(module.isExternalHtml);

  const renderMainStage = () => (
    <div className="flex flex-col gap-4 w-full">
      {/* QUIZ MODE */}
      {activeMode === 'quiz' && !showHtmlSource && (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-6 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-4">
          {quizQuestions.length === 0 ? (
            <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant py-6 text-center">
              Bu modülde henüz quiz sorusu bulunmuyor.
            </p>
          ) : (
            <>
              {/* Stepper & Score Tally */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {quizQuestions.map((q, idx) => {
                    const ans = progress?.quizAnswers[q.id];
                    const isCurrent = idx === qIndex;
                    let circleStyle =
                      'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
                    if (isCurrent) {
                      circleStyle =
                        'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary ring-2 ring-light-primary/25 dark:ring-dark-primary/30';
                    } else if (ans !== undefined) {
                      circleStyle =
                        ans === q.correctIndex
                          ? 'bg-success text-on-success'
                          : 'bg-light-error text-light-on-error';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onSetQuestionIndex(module.id, idx)}
                        aria-label={`Soru ${idx + 1}`}
                        className={`w-8 h-8 rounded-full font-mono text-[12px] font-semibold flex items-center justify-center transition-colors cursor-pointer ${circleStyle}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-[12px] font-semibold text-success dark:text-emerald-300 tabular-nums">
                    {quizTally.correct}D / {quizTally.wrong}Y
                  </span>
                  {(quizTally.correct > 0 || quizTally.wrong > 0) && (
                    <button
                      type="button"
                      onClick={() => onResetQuiz(module.id)}
                      className="text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary underline cursor-pointer"
                    >
                      Sıfırla
                    </button>
                  )}
                </div>
              </div>

              {/* Question Text */}
              <h2 className="font-title text-[16px] lg:text-[18px] font-semibold text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {currentQuestion.question}
              </h2>

              {/* Options */}
              <div className="flex flex-col gap-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isAnswered = selectedOption !== undefined;
                  const isSelected = selectedOption === idx;
                  const isCorrectOption = idx === currentQuestion.correctIndex;

                  let btnClasses =
                    'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-transparent hover:border-light-outline-variant dark:hover:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface';
                  let letterClasses =
                    'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface';

                  if (isAnswered) {
                    if (isCorrectOption) {
                      btnClasses =
                        'bg-success-container dark:bg-emerald-950/70 border border-success text-on-success-container dark:text-emerald-200 font-medium';
                      letterClasses = 'bg-success text-on-success';
                    } else if (isSelected) {
                      btnClasses =
                        'bg-light-error-container dark:bg-red-950/70 border border-light-error dark:border-dark-error text-light-on-error-container dark:text-red-200 font-medium';
                      letterClasses = 'bg-light-error text-light-on-error';
                    } else {
                      btnClasses =
                        'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-transparent opacity-70 text-light-on-surface dark:text-dark-on-surface';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onAnswerQuiz(module.id, currentQuestion.id, idx)
                      }
                      className={`w-full text-left px-3.5 py-3 min-h-[48px] rounded-[12px] flex items-center gap-3 transition-all duration-150 cursor-pointer ${btnClasses}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full font-mono text-[12px] font-semibold flex items-center justify-center shrink-0 ${letterClasses}`}
                      >
                        {OPTION_LETTERS[idx] ?? idx + 1}
                      </span>
                      <span className="text-[14px] leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Explanation Feedback */}
              {selectedOption !== undefined && (
                <div
                  className={`rounded-[12px] p-3.5 flex items-start gap-2.5 ${
                    selectedOption === currentQuestion.correctIndex
                      ? 'bg-light-primary-container/60 dark:bg-dark-primary-container/40 text-light-on-surface dark:text-dark-on-surface'
                      : 'bg-warning-container/70 dark:bg-amber-950/50 text-on-warning-container dark:text-amber-200'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[20px] shrink-0 text-light-primary dark:text-dark-primary"
                    aria-hidden="true"
                  >
                    lightbulb
                  </span>
                  <p className="text-[14px] leading-relaxed">
                    <strong>
                      {selectedOption === currentQuestion.correctIndex
                        ? 'Doğru! '
                        : 'Yanlış. '}
                    </strong>
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}

              {/* Prev / Next Navigation */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={qIndex === 0}
                  onClick={() =>
                    onSetQuestionIndex(module.id, Math.max(0, qIndex - 1))
                  }
                  className="px-4 py-2.5 min-h-[42px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[13px] font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  ← Önceki
                </button>
                <button
                  type="button"
                  disabled={qIndex >= quizQuestions.length - 1}
                  onClick={() =>
                    onSetQuestionIndex(
                      module.id,
                      Math.min(quizQuestions.length - 1, qIndex + 1)
                    )
                  }
                  className="px-4 py-2.5 min-h-[42px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Sonraki →
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* FLASHCARD MODE */}
      {activeMode === 'flashcard' && !showHtmlSource && (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-6 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-4">
          {flashcards.length === 0 ? (
            <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant py-6 text-center">
              Bu modülde henüz flashcard bulunmuyor.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Kart {fcIndex + 1} / {flashcards.length}
                </span>
                <span className="font-mono text-[12px] font-semibold text-success dark:text-emerald-300 tabular-nums">
                  {fcTally.known} Bilinen • {fcTally.review} Tekrar
                </span>
              </div>

              {/* Interactive 3D Flip Card */}
              <button
                type="button"
                onClick={() => setIsCardFlipped((f) => !f)}
                className="w-full perspective-1000 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-[16px]"
                aria-label={
                  isCardFlipped
                    ? 'Kartın ön yüzünü göster'
                    : 'Kartın cevabını göster'
                }
              >
                <div
                  className={`relative w-full min-h-[220px] transition-transform duration-300 preserve-3d ${
                    isCardFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden rounded-[16px] p-6 bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                        SORU / KAVRAM
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Çevirmek için dokunun
                      </span>
                    </div>
                    <p className="font-title text-[18px] lg:text-[20px] font-semibold text-light-on-surface dark:text-dark-on-surface text-center my-auto px-2">
                      {currentCard.front}
                    </p>
                    <div className="text-center">
                      {currentCard.hint && showHint && (
                        <span className="text-[12px] text-warning dark:text-amber-300">
                          İpucu: {currentCard.hint}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-[16px] p-6 bg-light-primary-container/50 dark:bg-dark-primary-container/50 border border-light-primary/30 dark:border-dark-primary/30 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                        CEVAP / AÇIKLAMA
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Ön yüze dön
                      </span>
                    </div>
                    <p className="text-[15px] lg:text-[16px] leading-relaxed font-medium text-light-on-surface dark:text-dark-on-surface text-center my-auto px-2">
                      {currentCard.back}
                    </p>
                    <div className="h-4" />
                  </div>
                </div>
              </button>

              {currentCard.hint && !isCardFlipped && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="text-[12px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    {showHint ? 'İpucunu Gizle' : 'İpucu Göster'}
                  </button>
                </div>
              )}

              {/* Knowledge Self-Assessment Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onMarkFlashcard(module.id, currentCard.id, 'review');
                    setIsCardFlipped(false);
                    setShowHint(false);
                    if (fcIndex < flashcards.length - 1) {
                      onSetFlashcardIndex(module.id, fcIndex + 1);
                    }
                  }}
                  className="py-3 px-4 min-h-[44px] rounded-full bg-warning-container text-on-warning-container dark:bg-amber-950 dark:text-amber-200 font-semibold text-[13px] cursor-pointer"
                >
                  Tekrar Et
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMarkFlashcard(module.id, currentCard.id, 'known');
                    setIsCardFlipped(false);
                    setShowHint(false);
                    if (fcIndex < flashcards.length - 1) {
                      onSetFlashcardIndex(module.id, fcIndex + 1);
                    }
                  }}
                  className="py-3 px-4 min-h-[44px] rounded-full bg-success text-on-success font-semibold text-[13px] cursor-pointer"
                >
                  Biliyorum
                </button>
              </div>

              {/* Prev / Next */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={fcIndex === 0}
                  onClick={() => {
                    setIsCardFlipped(false);
                    setShowHint(false);
                    onSetFlashcardIndex(module.id, Math.max(0, fcIndex - 1));
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[13px] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  ← Önceki
                </button>
                <button
                  type="button"
                  disabled={fcIndex >= flashcards.length - 1}
                  onClick={() => {
                    setIsCardFlipped(false);
                    setShowHint(false);
                    onSetFlashcardIndex(
                      module.id,
                      Math.min(flashcards.length - 1, fcIndex + 1)
                    );
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[13px] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Sonraki →
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* NOTES MODE (Supports both classic and rich parsed HTML NoteBlocks) */}
      {activeMode === 'notes' && !showHtmlSource && (
        <section className="flex flex-col gap-4">
          {noteSections.length === 0 ? (
            <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-6 text-center flex flex-col items-center gap-3 border border-light-surface-container dark:border-dark-surface-container-high">
              <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bu modül için ayrıştırılmış ders notu bölümü bulunmuyor.
              </p>
              {module.isExternalHtml && (
                <button
                  type="button"
                  onClick={() => selectMode('html')}
                  className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold cursor-pointer"
                >
                  Etkileşimli Sahnede Aç
                </button>
              )}
            </div>
          ) : (
            noteSections.map((sec) => {
              const isRead = readIds.includes(sec.id);
              const hasBlocks = Array.isArray(sec.blocks) && sec.blocks.length > 0;
              return (
                <article
                  key={sec.id}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-5 lg:p-6 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-headline text-[18px] lg:text-[20px] font-bold text-light-on-surface dark:text-dark-on-surface">
                      {sec.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onToggleNoteSection(module.id, sec.id)}
                      className={`px-3 py-1.5 min-h-[36px] rounded-full text-[12px] font-semibold shrink-0 whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1 ${
                        isRead
                          ? 'bg-success-container text-on-success-container dark:bg-emerald-950 dark:text-emerald-200'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        {isRead ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <span>{isRead ? 'Okundu' : 'Okundu İşaretle'}</span>
                    </button>
                  </div>

                  {hasBlocks ? (
                    <div className="flex flex-col gap-3">
                      {sec.blocks!.map((block, idx) => (
                        <NoteBlockRenderer key={idx} block={block} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[14px] lg:text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                      {sec.content}
                    </p>
                  )}

                  {sec.keyTakeaway && (
                    <div className="rounded-[12px] p-3.5 bg-info-container/50 dark:bg-sky-950/40 text-on-info-container dark:text-sky-200 text-[13px] leading-relaxed">
                      <strong>Önemli Nokta: </strong>
                      {sec.keyTakeaway}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* BUILT-IN 3D SIMULATION MODE */}
      {activeMode === 'simulation' && !showHtmlSource && (
        <Simulation3DView
          moduleId={module.id}
          progress={progress}
          onUpdateParams={onUpdateSimParams}
          embedded
        />
      )}

      {/* EXTERNAL HTML ADAPTIVE STAGE MODE */}
      {activeMode === 'html' && module.isExternalHtml && !showHtmlSource && (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-4">
          <AdaptiveHtmlStage
            moduleId={module.id}
            title={module.title}
            htmlCode={module.htmlCode || '<p>İçerik boş.</p>'}
            darkMode={darkMode}
            isFullscreen={isFullscreen}
            applyPortalTheme={applyPortalTheme}
            onTogglePortalTheme={() => setApplyPortalTheme((prev) => !prev)}
            onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
          />
        </section>
      )}

      {/* RAW HTML SOURCE VIEW */}
      {showHtmlSource && module.isExternalHtml && (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              HTML Kaynak Kodu
            </span>
            <button
              type="button"
              onClick={() => setShowHtmlSource(false)}
              className="px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-semibold cursor-pointer"
            >
              Modüle Dön
            </button>
          </div>
          <pre className="w-full max-h-[540px] overflow-auto p-4 rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-high font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface">
            {module.htmlCode}
          </pre>
        </section>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Unified Mode Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="font-headline text-[22px] lg:text-[28px] font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {module.title}
            </h1>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {module.description}
            </p>
          </div>

          {/* Utility Controls for External HTML Modules */}
          {module.isExternalHtml && (
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-surface-container dark:border-dark-surface-container-high text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_full
                </span>
                <span>Tam Ekran</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHtmlSource((s) => !s)}
                className="px-3.5 py-2 min-h-[38px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-surface-container dark:border-dark-surface-container-high text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
              >
                {showHtmlSource ? 'Görünüme Dön' : 'Kaynak'}
              </button>

              {module.isCustom &&
                onDeleteCustomModule &&
                (confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCustomModule(module.id);
                        onBack();
                      }}
                      className="px-3 py-2 min-h-[38px] rounded-full bg-light-error text-light-on-error text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Silmeyi Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2 min-h-[38px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                    >
                      İptal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-3.5 py-2 min-h-[38px] rounded-full bg-light-error-container text-light-on-error-container text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Modülü Sil
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Mode Switcher Tabs */}
        {availableTabs.length > 0 && (
          <div
            className="flex items-center gap-1 bg-light-surface-container-low dark:bg-dark-surface-container-high p-1 rounded-full w-full sm:w-fit overflow-x-auto"
            role="tablist"
            aria-label="Çalışma modu seçimi"
          >
            {availableTabs.map((tab) => {
              const selected = !showHtmlSource && activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectMode(tab.id)}
                  className={`px-4 py-2 min-h-[38px] rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Layout: Full-Width for Uploaded HTML Modules, Split for Standard Built-in Modules */}
      <div
        className={
          isFullWidthLayout
            ? 'flex flex-col gap-5'
            : 'grid grid-cols-1 lg:grid-cols-3 gap-5 items-start'
        }
      >
        <div className={isFullWidthLayout ? 'w-full' : 'lg:col-span-2 w-full'}>
          {renderMainStage()}
        </div>

        {/* External HTML Progress Bar Footer (Full Width) */}
        {module.isExternalHtml && (
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-3 flex-1">
              <span className="text-[13px] font-semibold whitespace-nowrap text-light-on-surface dark:text-dark-on-surface">
                Modül İlerlemesi:{' '}
                <span className="font-mono tabular-nums">%{modulePercent}</span>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={modulePercent}
                onChange={(e) =>
                  onUpdateExternalProgress(module.id, Number(e.target.value))
                }
                className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateExternalProgress(
                  module.id,
                  modulePercent >= 100 ? 0 : 100
                )
              }
              className={`px-4 py-2.5 min-h-[42px] rounded-full text-[13px] font-semibold shrink-0 whitespace-nowrap cursor-pointer ${
                modulePercent >= 100
                  ? 'bg-success-container text-on-success-container dark:bg-emerald-950 dark:text-emerald-200'
                  : 'bg-success text-on-success'
              }`}
            >
              {modulePercent >= 100
                ? 'Tamamlandı (%100)'
                : 'Tamamlandı İşaretle (%100)'}
            </button>
          </section>
        )}

        {/* Personal Notes Panel */}
        <aside className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-4 lg:p-5 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Kişisel Notlarınız
            </span>
            <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Yerel kayıt aktif
            </span>
          </div>
          <textarea
            rows={isFullWidthLayout ? 3 : 4}
            value={progress?.personalNote ?? ''}
            onChange={(e) => onUpdatePersonalNote(module.id, e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-on-surface dark:text-dark-on-surface text-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            placeholder="Not ekleyin..."
          />
        </aside>
      </div>

      {/* Fullscreen Overlay Modal (Works reliably inside iframes & mobile browsers) */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${module.title} tam ekran görünümü`}
          className="fixed inset-0 z-50 bg-light-surface dark:bg-dark-surface flex flex-col"
        >
          <header className="h-14 px-4 lg:px-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-surface-container dark:border-dark-surface-container-high flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-headline text-[16px] lg:text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {module.title}
              </span>
              {availableTabs.length > 0 && (
                <div className="hidden md:flex items-center gap-1 bg-light-surface-container-low dark:bg-dark-surface-container-high p-1 rounded-full">
                  {availableTabs.map((tab) => {
                    const selected = !showHtmlSource && activeMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => selectMode(tab.id)}
                        className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
              <span>Kapat (Esc)</span>
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            <div className="max-w-6xl mx-auto w-full">{renderMainStage()}</div>
          </div>
        </div>
      )}
    </div>
  );
};
