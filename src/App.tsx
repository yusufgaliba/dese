import { useState } from 'react';
import { AppView, ModuleMode } from './types';
import { getModuleProgressPercent, usePortalStore } from './store/usePortalStore';
import { PortalChrome } from './components/PortalChrome';
import { HomeView } from './components/HomeView';
import { ModulePlayerView } from './components/ModulePlayerView';
import { CategoryHubView } from './components/CategoryHubView';
import { Simulation3DView } from './components/Simulation3DView';
import { ProgressBackupView } from './components/ProgressBackupView';
import { AddHtmlModuleView } from './components/AddHtmlModuleView';

export default function App() {
  const {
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
  } = usePortalStore();

  const [currentView, setCurrentView] = useState<AppView>('home');
  const [activeModuleId, setActiveModuleId] = useState<string>(
    state.lastActiveModuleId
  );
  const [requestedMode, setRequestedMode] = useState<ModuleMode | undefined>(
    undefined
  );

  const openModule = (moduleId: string, mode?: ModuleMode) => {
    setActiveModuleId(moduleId);
    setRequestedMode(mode);
    setLastActiveModule(moduleId);
    setCurrentView('module');
  };

  const activeModule =
    state.modules.find((m) => m.id === activeModuleId) ?? state.modules[0];

  const simModule =
    state.modules.find((m) => m.category === 'simulation') ?? state.modules[0];

  const getHeaderTitle = (): string => {
    switch (currentView) {
      case 'home':
        return 'Çalışma Portalı';
      case 'notes':
        return 'Ders Notları';
      case 'quizzes':
        return 'İnteraktif Quizler';
      case 'flashcards':
        return 'Flashcard Desteleri';
      case 'simulation':
        return 'Simülasyon & 3D';
      case 'progress':
        return 'İlerleme & Yedek';
      case 'add':
        return 'HTML Modül Ekle';
      case 'module':
        return activeModule?.title ?? 'Modül';
    }
  };

  const getModuleHeaderCounter = (): string | undefined => {
    if (currentView !== 'module' || !activeModule) return undefined;
    const prog = state.progress[activeModule.id];
    const mode =
      requestedMode ??
      (activeModule.category === 'simulation' && !activeModule.isExternalHtml
        ? 'simulation'
        : activeModule.primaryMode);

    if (mode === 'quiz' && activeModule.quizQuestions.length > 0) {
      const idx = Math.min(
        (prog?.currentQuestionIndex ?? 0) + 1,
        activeModule.quizQuestions.length
      );
      return `Soru ${idx} / ${activeModule.quizQuestions.length}`;
    }
    if (mode === 'flashcard' && activeModule.flashcards.length > 0) {
      const idx = Math.min(
        (prog?.currentCardIndex ?? 0) + 1,
        activeModule.flashcards.length
      );
      return `Kart ${idx} / ${activeModule.flashcards.length}`;
    }
    if (mode === 'notes' && activeModule.noteSections.length > 0) {
      return `${prog?.readSectionIds.length ?? 0} / ${activeModule.noteSections.length} Bölüm`;
    }
    return `%${getModuleProgressPercent(activeModule, prog)}`;
  };

  return (
    <PortalChrome
      currentView={currentView}
      onNavigate={(view) => {
        setRequestedMode(undefined);
        setCurrentView(view);
      }}
      darkMode={state.darkMode}
      onToggleDarkMode={toggleDarkMode}
      headerTitle={getHeaderTitle()}
      showBackButton={currentView === 'module'}
      onBack={() => setCurrentView('home')}
      rightBadgeText={getModuleHeaderCounter()}
      showOfflineIndicator={currentView === 'home'}
    >
      {currentView === 'home' && (
        <HomeView
          modules={state.modules}
          progress={state.progress}
          lastActiveModuleId={state.lastActiveModuleId}
          overallProgress={overallProgress}
          overallAccuracy={overallAccuracy}
          completedModulesCount={completedModulesCount}
          totalModules={totalModules}
          onOpenModule={(id) => openModule(id)}
          onNavigate={(view) => setCurrentView(view)}
        />
      )}

      {currentView === 'notes' && (
        <CategoryHubView
          category="notes"
          modules={state.modules}
          progress={state.progress}
          onOpenModule={openModule}
          onNavigate={(view) => setCurrentView(view)}
        />
      )}

      {currentView === 'quizzes' && (
        <CategoryHubView
          category="quiz"
          modules={state.modules}
          progress={state.progress}
          onOpenModule={openModule}
          onNavigate={(view) => setCurrentView(view)}
        />
      )}

      {currentView === 'flashcards' && (
        <CategoryHubView
          category="flashcard"
          modules={state.modules}
          progress={state.progress}
          onOpenModule={openModule}
          onNavigate={(view) => setCurrentView(view)}
        />
      )}

      {currentView === 'simulation' && simModule && (
        <Simulation3DView
          moduleId={simModule.id}
          progress={state.progress[simModule.id]}
          onUpdateParams={updateSimulationParams}
        />
      )}

      {currentView === 'progress' && (
        <ProgressBackupView
          state={state}
          getCategoryProgress={getCategoryProgress}
          onOpenModule={(id) => openModule(id)}
          onImportBackup={importBackupState}
          onResetAllProgress={resetAllProgress}
          onRestoreSeed={restoreDefaultSeed}
        />
      )}

      {currentView === 'add' && (
        <AddHtmlModuleView
          onAddModule={(title, category, htmlCode) => {
            const created = addCustomHtmlModule(title, category, htmlCode);
            openModule(created.id, created.primaryMode);
          }}
        />
      )}

      {currentView === 'module' && activeModule && (
        <ModulePlayerView
          module={activeModule}
          progress={state.progress[activeModule.id]}
          initialMode={requestedMode}
          darkMode={state.darkMode}
          onModeChange={(m) => setRequestedMode(m)}
          onAnswerQuiz={answerQuizQuestion}
          onSetQuestionIndex={setQuestionIndex}
          onResetQuiz={resetModuleQuiz}
          onMarkFlashcard={markFlashcard}
          onSetFlashcardIndex={setFlashcardIndex}
          onToggleNoteSection={toggleNoteSectionRead}
          onUpdatePersonalNote={updatePersonalNote}
          onUpdateSimParams={updateSimulationParams}
          onUpdateExternalProgress={updateExternalProgress}
          onDeleteCustomModule={deleteCustomModule}
          onBack={() => setCurrentView('home')}
        />
      )}
    </PortalChrome>
  );
}
