export type ModuleCategory = 'notes' | 'quiz' | 'flashcard' | 'simulation';

export type ModuleMode = 'quiz' | 'flashcard' | 'notes' | 'simulation' | 'html';

export type AppView =
  | 'home'
  | 'notes'
  | 'quizzes'
  | 'flashcards'
  | 'simulation'
  | 'progress'
  | 'add'
  | 'module';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export type NoteBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'code'; code: string }
  | { type: 'callout'; text: string }
  | { type: 'link'; label: string; href: string };

export interface NoteSection {
  id: string;
  title: string;
  content: string;
  keyTakeaway: string;
  blocks?: NoteBlock[];
}

export interface StudyModule {
  id: string;
  title: string;
  description: string;
  category: ModuleCategory;
  primaryMode: ModuleMode;
  isExternalHtml?: boolean;
  htmlCode?: string;
  sourcePath?: string;
  isCustom?: boolean;
  hasInteractiveContent?: boolean;
  quizQuestions: QuizQuestion[];
  flashcards: FlashcardItem[];
  noteSections: NoteSection[];
}

export interface ModuleProgress {
  // Quiz state: questionId -> selected option index
  quizAnswers: Record<string, number>;
  currentQuestionIndex: number;
  // Flashcard state: cardId -> 'known' | 'review'
  flashcardStatus: Record<string, 'known' | 'review'>;
  currentCardIndex: number;
  // Notes state: list of read section IDs
  readSectionIds: string[];
  // Simulation state
  simulationCompleted: boolean;
  simSpeed: number;
  simFreq: number;
  // External HTML module progress (0..100)
  externalProgress: number;
  // Personal user notes per module
  personalNote: string;
  lastAccessedAt: number;
}

export interface PortalState {
  modules: StudyModule[];
  progress: Record<string, ModuleProgress>;
  lastActiveModuleId: string;
  darkMode: boolean;
}
