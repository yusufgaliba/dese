import { useState, useEffect, useCallback } from 'react';
import {
  ModuleCategory,
  ModuleProgress,
  PortalState,
  StudyModule,
} from '../types';
import { INITIAL_PORTAL_STATE, SEED_MODULES } from '../data/seedModules';
import {
  hydrateExternalHtmlModule,
  parseHtmlModule,
} from '../utils/htmlModuleParser';

const STORAGE_KEY = 'calisma_portali_state_v1';

export function createEmptyProgress(): ModuleProgress {
  return {
    quizAnswers: {},
    currentQuestionIndex: 0,
    flashcardStatus: {},
    currentCardIndex: 0,
    readSectionIds: [],
    simulationCompleted: false,
    simSpeed: 1.0,
    simFreq: 2.0,
    externalProgress: 0,
    personalNote: '',
    lastAccessedAt: Date.now(),
  };
}

export function getModuleProgressPercent(
  mod: StudyModule,
  prog?: ModuleProgress
): number {
  if (!prog) return 0;
  if (mod.isExternalHtml) {
    const manualPct = Math.min(
      100,
      Math.max(0, Math.round(prog.externalProgress ?? 0))
    );
    let nativePct = 0;
    if (mod.primaryMode === 'quiz' && mod.quizQuestions.length > 0) {
      const answered = Object.keys(prog.quizAnswers).filter((qid) =>
        mod.quizQuestions.some((q) => q.id === qid)
      ).length;
      nativePct = Math.round((answered / mod.quizQuestions.length) * 100);
    } else if (mod.primaryMode === 'flashcard' && mod.flashcards.length > 0) {
      const known = mod.flashcards.filter(
        (c) => prog.flashcardStatus[c.id] === 'known'
      ).length;
      nativePct = Math.round((known / mod.flashcards.length) * 100);
    } else if (mod.primaryMode === 'notes' && mod.noteSections.length > 0) {
      const read = prog.readSectionIds.filter((sid) =>
        mod.noteSections.some((s) => s.id === sid)
      ).length;
      nativePct = Math.round((read / mod.noteSections.length) * 100);
    }
    return Math.max(manualPct, nativePct);
  }
  switch (mod.category) {
    case 'quiz': {
      const total = mod.quizQuestions.length;
      if (total === 0) return prog.simulationCompleted ? 100 : 0;
      const answered = Object.keys(prog.quizAnswers).filter((qid) =>
        mod.quizQuestions.some((q) => q.id === qid)
      ).length;
      return Math.round((answered / total) * 100);
    }
    case 'notes': {
      const total = mod.noteSections.length;
      if (total === 0) return 0;
      const read = prog.readSectionIds.filter((sid) =>
        mod.noteSections.some((s) => s.id === sid)
      ).length;
      return Math.round((read / total) * 100);
    }
    case 'flashcard': {
      const total = mod.flashcards.length;
      if (total === 0) return 0;
      const known = mod.flashcards.filter(
        (c) => prog.flashcardStatus[c.id] === 'known'
      ).length;
      return Math.round((known / total) * 100);
    }
    case 'simulation': {
      return prog.simulationCompleted ? 100 : 0;
    }
  }
}

export function getModuleQuizTally(mod: StudyModule, prog?: ModuleProgress) {
  let correct = 0;
  let wrong = 0;
  if (!prog) return { correct, wrong };
  for (const q of mod.quizQuestions) {
    const ans = prog.quizAnswers[q.id];
    if (ans !== undefined) {
      if (ans === q.correctIndex) correct += 1;
      else wrong += 1;
    }
  }
  return { correct, wrong };
}

export function getModuleFlashcardTally(
  mod: StudyModule,
  prog?: ModuleProgress
) {
  let known = 0;
  let review = 0;
  if (!prog) return { known, review };
  for (const card of mod.flashcards) {
    const st = prog.flashcardStatus[card.id];
    if (st === 'known') known += 1;
    else if (st === 'review') review += 1;
  }
  return { known, review };
}

export function getModuleSummarySubtitle(
  mod: StudyModule,
  prog?: ModuleProgress
): string {
  if (mod.isExternalHtml) {
    const parts: string[] = [];
    if (mod.quizQuestions.length > 0) {
      parts.push(`${mod.quizQuestions.length} Soru`);
    }
    if (mod.noteSections.length > 0) {
      parts.push(`${mod.noteSections.length} Bölüm`);
    }
    if (mod.flashcards.length > 0) {
      parts.push(`${mod.flashcards.length} Kart`);
    }
    if (parts.length > 0) {
      return `${parts.join(' · ')} · HTML`;
    }
    return mod.sourcePath ? `${mod.sourcePath} • Harici HTML` : 'Harici HTML Modülü';
  }
  switch (mod.category) {
    case 'quiz': {
      const total = mod.quizQuestions.length;
      const idx = Math.min((prog?.currentQuestionIndex ?? 0) + 1, Math.max(1, total));
      const { correct, wrong } = getModuleQuizTally(mod, prog);
      return `Soru ${idx} / ${total} • ${correct}D / ${wrong}Y`;
    }
    case 'notes': {
      const total = mod.noteSections.length;
      const read = prog?.readSectionIds.length ?? 0;
      return `${read} / ${total} bölüm okundu`;
    }
    case 'flashcard': {
      const total = mod.flashcards.length;
      const { known } = getModuleFlashcardTally(mod, prog);
      return `${known} / ${total} kart bilindi`;
    }
    case 'simulation': {
      return prog?.simulationCompleted
        ? 'Simülasyon tamamlandı'
        : 'Etkileşimli 3D model';
    }
  }
}

function hydrateModules(list: StudyModule[]): StudyModule[] {
  return list.map((m) => hydrateExternalHtmlModule(m));
}

function loadState(): PortalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...INITIAL_PORTAL_STATE,
        modules: hydrateModules(INITIAL_PORTAL_STATE.modules),
      };
    }
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    if (!Array.isArray(parsed.modules) || typeof parsed.progress !== 'object') {
      return {
        ...INITIAL_PORTAL_STATE,
        modules: hydrateModules(INITIAL_PORTAL_STATE.modules),
      };
    }
    return {
      modules: hydrateModules(
        parsed.modules.length > 0 ? parsed.modules : SEED_MODULES
      ),
      progress: parsed.progress ?? INITIAL_PORTAL_STATE.progress,
      lastActiveModuleId:
        parsed.lastActiveModuleId ?? INITIAL_PORTAL_STATE.lastActiveModuleId,
      darkMode: Boolean(parsed.darkMode),
    };
  } catch {
    return {
      ...INITIAL_PORTAL_STATE,
      modules: hydrateModules(INITIAL_PORTAL_STATE.modules),
    };
  }
}

export function usePortalStore() {
  const [state, setState] = useState<PortalState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const setLastActiveModule = useCallback((moduleId: string) => {
    setState((prev) => {
      const existing = prev.progress[moduleId] ?? createEmptyProgress();
      return {
        ...prev,
        lastActiveModuleId: moduleId,
        progress: {
          ...prev.progress,
          [moduleId]: {
            ...existing,
            lastAccessedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const answerQuizQuestion = useCallback(
    (moduleId: string, questionId: string, optionIndex: number) => {
      setState((prev) => {
        const existing = prev.progress[moduleId] ?? createEmptyProgress();
        return {
          ...prev,
          lastActiveModuleId: moduleId,
          progress: {
            ...prev.progress,
            [moduleId]: {
              ...existing,
              quizAnswers: {
                ...existing.quizAnswers,
                [questionId]: optionIndex,
              },
              lastAccessedAt: Date.now(),
            },
          },
        };
      });
    },
    []
  );

  const setQuestionIndex = useCallback((moduleId: string, index: number) => {
    setState((prev) => {
      const existing = prev.progress[moduleId] ?? createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [moduleId]: {
            ...existing,
            currentQuestionIndex: index,
            lastAccessedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const resetModuleQuiz = useCallback((moduleId: string) => {
    setState((prev) => {
      const existing = prev.progress[moduleId] ?? createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [moduleId]: {
            ...existing,
            quizAnswers: {},
            currentQuestionIndex: 0,
            lastAccessedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const markFlashcard = useCallback(
    (moduleId: string, cardId: string, status: 'known' | 'review') => {
      setState((prev) => {
        const existing = prev.progress[moduleId] ?? createEmptyProgress();
        return {
          ...prev,
          lastActiveModuleId: moduleId,
          progress: {
            ...prev.progress,
            [moduleId]: {
              ...existing,
              flashcardStatus: {
                ...existing.flashcardStatus,
                [cardId]: status,
              },
              lastAccessedAt: Date.now(),
            },
          },
        };
      });
    },
    []
  );

  const setFlashcardIndex = useCallback((moduleId: string, index: number) => {
    setState((prev) => {
      const existing = prev.progress[moduleId] ?? createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [moduleId]: {
            ...existing,
            currentCardIndex: index,
            lastAccessedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const toggleNoteSectionRead = useCallback(
    (moduleId: string, sectionId: string) => {
      setState((prev) => {
        const existing = prev.progress[moduleId] ?? createEmptyProgress();
        const isRead = existing.readSectionIds.includes(sectionId);
        const nextIds = isRead
          ? existing.readSectionIds.filter((id) => id !== sectionId)
          : [...existing.readSectionIds, sectionId];
        return {
          ...prev,
          lastActiveModuleId: moduleId,
          progress: {
            ...prev.progress,
            [moduleId]: {
              ...existing,
              readSectionIds: nextIds,
              lastAccessedAt: Date.now(),
            },
          },
        };
      });
    },
    []
  );

  const updatePersonalNote = useCallback((moduleId: string, note: string) => {
    setState((prev) => {
      const existing = prev.progress[moduleId] ?? createEmptyProgress();
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [moduleId]: {
            ...existing,
            personalNote: note,
            lastAccessedAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const updateSimulationParams = useCallback(
    (
      moduleId: string,
      patch: Partial<Pick<ModuleProgress, 'simSpeed' | 'simFreq' | 'simulationCompleted'>>
    ) => {
      setState((prev) => {
        const existing = prev.progress[moduleId] ?? createEmptyProgress();
        return {
          ...prev,
          lastActiveModuleId: moduleId,
          progress: {
            ...prev.progress,
            [moduleId]: {
              ...existing,
              ...patch,
              lastAccessedAt: Date.now(),
            },
          },
        };
      });
    },
    []
  );

  const updateExternalProgress = useCallback(
    (moduleId: string, percent: number) => {
      setState((prev) => {
        const existing = prev.progress[moduleId] ?? createEmptyProgress();
        return {
          ...prev,
          lastActiveModuleId: moduleId,
          progress: {
            ...prev.progress,
            [moduleId]: {
              ...existing,
              externalProgress: Math.min(100, Math.max(0, Math.round(percent))),
              lastAccessedAt: Date.now(),
            },
          },
        };
      });
    },
    []
  );

  const addCustomHtmlModule = useCallback(
    (title: string, category: ModuleCategory, htmlCode: string): StudyModule => {
      const id = `custom-html-${Date.now()}`;
      const parsed = parseHtmlModule(htmlCode, id);

      let initialMode = parsed.recommendedMode;
      if (category === 'simulation' && parsed.hasCanvasOrSim) {
        initialMode = 'html';
      } else if (category === 'quiz' && parsed.quizQuestions.length > 0) {
        initialMode = 'quiz';
      } else if (category === 'flashcard' && parsed.flashcards.length > 0) {
        initialMode = 'flashcard';
      } else if (category === 'notes' && parsed.noteSections.length > 0) {
        initialMode = 'notes';
      }

      const newModule: StudyModule = {
        id,
        title: title.trim() || parsed.detectedTitle || 'Özel HTML Modülü',
        description:
          parsed.detectedDescription ||
          'Kullanıcı tarafından eklenen HTML çalışma modülü.',
        category,
        primaryMode: initialMode,
        isExternalHtml: true,
        isCustom: true,
        hasInteractiveContent: parsed.hasInteractiveContent,
        sourcePath: 'yerel-yukleme/',
        htmlCode,
        quizQuestions: parsed.quizQuestions,
        flashcards: parsed.flashcards,
        noteSections: parsed.noteSections,
      };
      setState((prev) => ({
        ...prev,
        modules: [newModule, ...prev.modules],
        lastActiveModuleId: id,
        progress: {
          ...prev.progress,
          [id]: createEmptyProgress(),
        },
      }));
      return newModule;
    },
    []
  );

  const deleteCustomModule = useCallback((moduleId: string) => {
    setState((prev) => {
      const nextModules = prev.modules.filter((m) => m.id !== moduleId);
      const nextProgress = { ...prev.progress };
      delete nextProgress[moduleId];
      const fallbackId = nextModules[0]?.id ?? '';
      return {
        ...prev,
        modules: nextModules,
        progress: nextProgress,
        lastActiveModuleId:
          prev.lastActiveModuleId === moduleId
            ? fallbackId
            : prev.lastActiveModuleId,
      };
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => {
      const clearedProgress: Record<string, ModuleProgress> = {};
      for (const m of prev.modules) {
        clearedProgress[m.id] = createEmptyProgress();
      }
      return {
        ...prev,
        progress: clearedProgress,
      };
    });
  }, []);

  const restoreDefaultSeed = useCallback(() => {
    setState((prev) => ({
      ...INITIAL_PORTAL_STATE,
      modules: hydrateModules(INITIAL_PORTAL_STATE.modules),
      darkMode: prev.darkMode,
    }));
  }, []);

  const importBackupState = useCallback((backup: PortalState) => {
    setState((prev) => ({
      modules:
        Array.isArray(backup.modules) && backup.modules.length > 0
          ? hydrateModules(backup.modules)
          : prev.modules,
      progress:
        backup.progress && typeof backup.progress === 'object'
          ? backup.progress
          : prev.progress,
      lastActiveModuleId:
        backup.lastActiveModuleId || prev.lastActiveModuleId,
      darkMode:
        typeof backup.darkMode === 'boolean' ? backup.darkMode : prev.darkMode,
    }));
  }, []);

  // Computed analytics
  const totalModules = state.modules.length;
  const modulePercentages = state.modules.map((m) =>
    getModuleProgressPercent(m, state.progress[m.id])
  );
  const overallProgress =
    totalModules > 0
      ? Math.round(
          modulePercentages.reduce((sum, p) => sum + p, 0) / totalModules
        )
      : 0;
  const completedModulesCount = modulePercentages.filter((p) => p >= 100).length;

  let totalCorrect = 0;
  let totalAttempts = 0;
  for (const m of state.modules) {
    const prog = state.progress[m.id];
    const qTally = getModuleQuizTally(m, prog);
    const fTally = getModuleFlashcardTally(m, prog);
    totalCorrect += qTally.correct + fTally.known;
    totalAttempts +=
      qTally.correct + qTally.wrong + fTally.known + fTally.review;
  }
  const overallAccuracy =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 100;

  const getCategoryProgress = useCallback(
    (category: ModuleCategory) => {
      const catModules = state.modules.filter((m) => m.category === category);
      if (catModules.length === 0) return 0;
      const sum = catModules.reduce(
        (acc, m) => acc + getModuleProgressPercent(m, state.progress[m.id]),
        0
      );
      return Math.round(sum / catModules.length);
    },
    [state.modules, state.progress]
  );

  return {
    state,
    overallProgress,
    overallAccuracy,
    completedModulesCount,
    totalModules,
    getCategoryProgress,
    toggleDarkMode,
    setLastActiveModule,
    answerQuizQuestion,
    setQuestionIndex,
    resetModuleQuiz,
    markFlashcard,
    setFlashcardIndex,
    toggleNoteSectionRead,
    updatePersonalNote,
    updateSimulationParams,
    updateExternalProgress,
    addCustomHtmlModule,
    deleteCustomModule,
    resetAllProgress,
    restoreDefaultSeed,
    importBackupState,
  };
}
