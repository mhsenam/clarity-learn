export interface ExplanationSection {
  heading: string;
  body: string;
  analogy?: string;
}

export interface SimpleExplanation {
  intro: string;
  sections: ExplanationSection[];
  steps: string[];
  realWorldExample: string;
}

export interface GlossaryItem {
  term: string;
  simpleMeaning: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface DiagramNodeNote {
  label: string;
  detail: string;
}

export type DiagramType = 'flowchart' | 'mindmap' | 'sequence' | 'timeline';

export interface DiagramRecord {
  id: string;
  lessonId: string;
  diagramType: DiagramType;
  title: string;
  caption: string;
  mermaidCode: string;
  nodeNotes: DiagramNodeNote[];
  createdAt: string;
}

export interface FollowUpRecord {
  id: string;
  lessonId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface LessonAdditionRecord {
  id: string;
  lessonId: string;
  partNumber: number;
  title: string;
  tldr: string;
  originalText: string;
  readingLevel: 'eli5' | 'everyday' | 'visual_deep';
  modelId: string;
  simpleExplanation: SimpleExplanation;
  summaryPoints: string[];
  keyTakeaways: string[];
  glossary: GlossaryItem[];
  quiz: QuizQuestion[];
  wordCount: number;
  createdAt: string;
}

export interface LessonRecord {
  id: string;
  title: string;
  tldr: string;
  originalText: string;
  readingLevel: 'eli5' | 'everyday' | 'visual_deep';
  modelId: string;
  simpleExplanation: SimpleExplanation;
  summaryPoints: string[];
  keyTakeaways: string[];
  glossary: GlossaryItem[];
  quiz: QuizQuestion[];
  tags: string[];
  isFavorite: boolean;
  wordCount: number;
  durationSeconds: number;
  createdAt: string;
  updatedAt: string;
  diagrams: DiagramRecord[];
  followups: FollowUpRecord[];
  additions: LessonAdditionRecord[];
}

export interface LessonSummaryItem {
  id: string;
  title: string;
  tldr: string;
  readingLevel: string;
  modelId: string;
  tags: string[];
  isFavorite: boolean;
  wordCount: number;
  diagramCount: number;
  partCount: number;
  createdAt: string;
}

export interface AppSettings {
  theme: 'system' | 'light' | 'dark';
  defaultModel: string;
  defaultReadingLevel: 'eli5' | 'everyday' | 'visual_deep';
  defaultDiagramType: 'auto' | DiagramType;
  agyPath: string;
}

export type ModelProvider = 'gemini-helium' | 'codex-gateway' | 'claude-gateway';

export interface ModelOption {
  id: string;
  label: string;
  provider: ModelProvider;
  providerLabel: string;
}

export interface HeliumConnectionStatus {
  connected: boolean;
  agyPath: string;
  providers: {
    geminiHelium: boolean;
    codexGateway: boolean;
    claudeGateway: boolean;
  };
  availableHeliumModels: ModelOption[];
  error?: string;
}

export interface DbStats {
  lessonCount: number;
  diagramCount: number;
  followupCount: number;
  sizeBytes: number;
  dbPath: string;
}

export interface ProgressPayload {
  phase: string;
  preview?: string;
}

export interface ClarityApi {
  getSystemTheme: () => Promise<'dark' | 'light'>;
  setThemeMode: (mode: 'system' | 'light' | 'dark') => Promise<'dark' | 'light'>;
  onSystemThemeChanged: (cb: (resolved: 'dark' | 'light') => void) => () => void;
  checkConnection: () => Promise<HeliumConnectionStatus>;
  onHeliumProgress: (cb: (payload: ProgressPayload) => void) => () => void;
  listLessons: (search?: string, onlyFavorites?: boolean) => Promise<LessonSummaryItem[]>;
  getLesson: (id: string) => Promise<LessonRecord | null>;
  generateLesson: (req: {
    text: string;
    readingLevel: 'eli5' | 'everyday' | 'visual_deep';
    diagramType: 'auto' | DiagramType;
    modelId: string;
    customFocus?: string;
  }) => Promise<LessonRecord>;
  appendToLesson: (
    lessonId: string,
    req: {
      text: string;
      readingLevel: 'eli5' | 'everyday' | 'visual_deep';
      diagramType: 'auto' | DiagramType;
      modelId: string;
      customFocus?: string;
    }
  ) => Promise<LessonRecord>;
  generateExtraDiagram: (
    lessonId: string,
    diagramType: DiagramType,
    modelId: string
  ) => Promise<DiagramRecord>;
  askFollowUp: (
    lessonId: string,
    question: string,
    modelId: string
  ) => Promise<{ userMsg: FollowUpRecord; assistantMsg: FollowUpRecord }>;
  toggleFavorite: (lessonId: string) => Promise<boolean>;
  deleteLesson: (lessonId: string) => Promise<boolean>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  getDbStats: () => Promise<DbStats>;
  openDbFolder: () => Promise<void>;
  exportDbBackup: () => Promise<{ exported: boolean; filePath?: string }>;
  exportLessonMarkdown: (lessonId: string) => Promise<{ exported: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    clarityApi: ClarityApi;
  }
}
