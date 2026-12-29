import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import initSqlJs, { Database } from 'sql.js';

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

export interface DiagramRecord {
  id: string;
  lessonId: string;
  diagramType: 'flowchart' | 'mindmap' | 'sequence' | 'timeline';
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
  readingLevel: string;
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
  readingLevel: string;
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
  defaultDiagramType: 'auto' | 'flowchart' | 'mindmap' | 'sequence' | 'timeline';
  agyPath: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  defaultModel: 'claude-gateway:claude-sonnet-5-6',
  defaultReadingLevel: 'eli5',
  defaultDiagramType: 'auto',
  agyPath: '',
};

let db: Database | null = null;
let dbFilePath = '';

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function initDatabase(storageDir: string): Promise<string> {
  fs.mkdirSync(storageDir, { recursive: true });
  dbFilePath = path.join(storageDir, 'clarity-learn.db');

  const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
  const wasmBinary = fs.readFileSync(wasmPath);
  const SQL = await initSqlJs({
    wasmBinary: wasmBinary.buffer.slice(
      wasmBinary.byteOffset,
      wasmBinary.byteOffset + wasmBinary.byteLength
    ),
  });

  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON;');
  db.run(`
    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      tldr TEXT NOT NULL,
      original_text TEXT NOT NULL,
      reading_level TEXT NOT NULL,
      model_id TEXT NOT NULL,
      simple_explanation TEXT NOT NULL,
      summary_points TEXT NOT NULL,
      key_takeaways TEXT NOT NULL,
      glossary TEXT NOT NULL,
      quiz TEXT NOT NULL,
      tags TEXT NOT NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      word_count INTEGER NOT NULL DEFAULT 0,
      duration_seconds REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS diagrams (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      diagram_type TEXT NOT NULL,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      mermaid_code TEXT NOT NULL,
      node_notes TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS followups (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lesson_additions (
      id TEXT PRIMARY KEY,
      lesson_id TEXT NOT NULL,
      part_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      tldr TEXT NOT NULL,
      original_text TEXT NOT NULL,
      reading_level TEXT NOT NULL,
      model_id TEXT NOT NULL,
      simple_explanation TEXT NOT NULL,
      summary_points TEXT NOT NULL,
      key_takeaways TEXT NOT NULL,
      glossary TEXT NOT NULL,
      quiz TEXT NOT NULL,
      word_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_lessons_created ON lessons(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_diagrams_lesson ON diagrams(lesson_id);
    CREATE INDEX IF NOT EXISTS idx_followups_lesson ON followups(lesson_id);
    CREATE INDEX IF NOT EXISTS idx_additions_lesson ON lesson_additions(lesson_id, part_number ASC);
  `);

  // One-time migration: switch default model to Claude Gateway Sonnet 5.6
  const migrated = db.exec("SELECT value FROM settings WHERE key = 'migrated_default_sonnet_56'");
  if (!migrated[0]?.values?.length) {
    db.run(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('defaultModel', 'claude-gateway:claude-sonnet-5-6')"
    );
    db.run(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('migrated_default_sonnet_56', '1')"
    );
  }

  persistDatabase();
  return dbFilePath;
}

function getDb(): Database {
  if (!db) throw new Error('Database not initialized');
  return db;
}

function persistDatabase(): void {
  if (!db || !dbFilePath) return;
  const data = db.export();
  const tempPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data));
  fs.renameSync(tempPath, dbFilePath);
}

export function getDatabasePath(): string {
  return dbFilePath;
}

export function getDatabaseStats(): {
  lessonCount: number;
  diagramCount: number;
  followupCount: number;
  sizeBytes: number;
  dbPath: string;
} {
  const database = getDb();
  const lessonCount = Number(database.exec('SELECT COUNT(*) FROM lessons')[0]?.values[0]?.[0] ?? 0);
  const diagramCount = Number(database.exec('SELECT COUNT(*) FROM diagrams')[0]?.values[0]?.[0] ?? 0);
  const followupCount = Number(database.exec('SELECT COUNT(*) FROM followups')[0]?.values[0]?.[0] ?? 0);
  const sizeBytes = fs.existsSync(dbFilePath) ? fs.statSync(dbFilePath).size : 0;
  return { lessonCount, diagramCount, followupCount, sizeBytes, dbPath: dbFilePath };
}

export function getSettings(): AppSettings {
  const database = getDb();
  const res = database.exec('SELECT key, value FROM settings');
  const map: Record<string, string> = {};
  if (res[0]) {
    for (const row of res[0].values) {
      map[String(row[0])] = String(row[1]);
    }
  }
  return {
    theme: (map.theme as AppSettings['theme']) || DEFAULT_SETTINGS.theme,
    defaultModel: map.defaultModel || DEFAULT_SETTINGS.defaultModel,
    defaultReadingLevel:
      (map.defaultReadingLevel as AppSettings['defaultReadingLevel']) ||
      DEFAULT_SETTINGS.defaultReadingLevel,
    defaultDiagramType:
      (map.defaultDiagramType as AppSettings['defaultDiagramType']) ||
      DEFAULT_SETTINGS.defaultDiagramType,
    agyPath: map.agyPath ?? DEFAULT_SETTINGS.agyPath,
  };
}

export function saveSettings(partial: Partial<AppSettings>): AppSettings {
  const database = getDb();
  const next = { ...getSettings(), ...partial };
  const stmt = database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  try {
    for (const [k, v] of Object.entries(next)) {
      stmt.run([k, String(v ?? '')]);
    }
  } finally {
    stmt.free();
  }
  persistDatabase();
  return next;
}

export function listLessons(search = '', onlyFavorites = false): LessonSummaryItem[] {
  const database = getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (onlyFavorites) {
    conditions.push('l.is_favorite = 1');
  }
  if (search.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    conditions.push('(LOWER(l.title) LIKE ? OR LOWER(l.tldr) LIKE ? OR LOWER(l.tags) LIKE ? OR LOWER(l.original_text) LIKE ?)');
    params.push(q, q, q, q);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const stmt = database.prepare(`
    SELECT
      l.id, l.title, l.tldr, l.reading_level, l.model_id, l.tags,
      l.is_favorite, l.word_count, l.created_at,
      (SELECT COUNT(*) FROM diagrams d WHERE d.lesson_id = l.id) as diagram_count,
      (1 + (SELECT COUNT(*) FROM lesson_additions a WHERE a.lesson_id = l.id)) as part_count
    FROM lessons l
    ${where}
    ORDER BY l.is_favorite DESC, l.updated_at DESC
  `);

  const items: LessonSummaryItem[] = [];
  try {
    stmt.bind(params);
    while (stmt.step()) {
      const row = stmt.getAsObject();
      items.push({
        id: String(row.id),
        title: String(row.title),
        tldr: String(row.tldr),
        readingLevel: String(row.reading_level),
        modelId: String(row.model_id),
        tags: safeJsonParse<string[]>(row.tags, []),
        isFavorite: Number(row.is_favorite) === 1,
        wordCount: Number(row.word_count ?? 0),
        diagramCount: Number(row.diagram_count ?? 0),
        partCount: Number(row.part_count ?? 1),
        createdAt: String(row.created_at),
      });
    }
  } finally {
    stmt.free();
  }
  return items;
}

export function getLessonById(id: string): LessonRecord | null {
  const database = getDb();
  const stmt = database.prepare('SELECT * FROM lessons WHERE id = ?');
  let row: Record<string, unknown> | null = null;
  try {
    stmt.bind([id]);
    if (stmt.step()) {
      row = stmt.getAsObject();
    }
  } finally {
    stmt.free();
  }
  if (!row) return null;

  const diagrams: DiagramRecord[] = [];
  const dStmt = database.prepare('SELECT * FROM diagrams WHERE lesson_id = ? ORDER BY created_at ASC');
  try {
    dStmt.bind([id]);
    while (dStmt.step()) {
      const d = dStmt.getAsObject();
      diagrams.push({
        id: String(d.id),
        lessonId: String(d.lesson_id),
        diagramType: String(d.diagram_type) as DiagramRecord['diagramType'],
        title: String(d.title),
        caption: String(d.caption),
        mermaidCode: String(d.mermaid_code),
        nodeNotes: safeJsonParse<DiagramNodeNote[]>(d.node_notes, []),
        createdAt: String(d.created_at),
      });
    }
  } finally {
    dStmt.free();
  }

  const followups: FollowUpRecord[] = [];
  const fStmt = database.prepare('SELECT * FROM followups WHERE lesson_id = ? ORDER BY created_at ASC');
  try {
    fStmt.bind([id]);
    while (fStmt.step()) {
      const f = fStmt.getAsObject();
      followups.push({
        id: String(f.id),
        lessonId: String(f.lesson_id),
        role: String(f.role) as 'user' | 'assistant',
        content: String(f.content),
        createdAt: String(f.created_at),
      });
    }
  } finally {
    fStmt.free();
  }

  const additions: LessonAdditionRecord[] = [];
  const aStmt = database.prepare(
    'SELECT * FROM lesson_additions WHERE lesson_id = ? ORDER BY part_number ASC'
  );
  try {
    aStmt.bind([id]);
    while (aStmt.step()) {
      const a = aStmt.getAsObject();
      additions.push({
        id: String(a.id),
        lessonId: String(a.lesson_id),
        partNumber: Number(a.part_number),
        title: String(a.title),
        tldr: String(a.tldr),
        originalText: String(a.original_text),
        readingLevel: String(a.reading_level),
        modelId: String(a.model_id),
        simpleExplanation: safeJsonParse<SimpleExplanation>(a.simple_explanation, {
          intro: '',
          sections: [],
          steps: [],
          realWorldExample: '',
        }),
        summaryPoints: safeJsonParse<string[]>(a.summary_points, []),
        keyTakeaways: safeJsonParse<string[]>(a.key_takeaways, []),
        glossary: safeJsonParse<GlossaryItem[]>(a.glossary, []),
        quiz: safeJsonParse<QuizQuestion[]>(a.quiz, []),
        wordCount: Number(a.word_count ?? 0),
        createdAt: String(a.created_at),
      });
    }
  } finally {
    aStmt.free();
  }

  return {
    id: String(row.id),
    title: String(row.title),
    tldr: String(row.tldr),
    originalText: String(row.original_text),
    readingLevel: String(row.reading_level),
    modelId: String(row.model_id),
    simpleExplanation: safeJsonParse<SimpleExplanation>(row.simple_explanation, {
      intro: '',
      sections: [],
      steps: [],
      realWorldExample: '',
    }),
    summaryPoints: safeJsonParse<string[]>(row.summary_points, []),
    keyTakeaways: safeJsonParse<string[]>(row.key_takeaways, []),
    glossary: safeJsonParse<GlossaryItem[]>(row.glossary, []),
    quiz: safeJsonParse<QuizQuestion[]>(row.quiz, []),
    tags: safeJsonParse<string[]>(row.tags, []),
    isFavorite: Number(row.is_favorite) === 1,
    wordCount: Number(row.word_count ?? 0),
    durationSeconds: Number(row.duration_seconds ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    diagrams,
    followups,
    additions,
  };
}

export interface CreateLessonInput {
  title: string;
  tldr: string;
  originalText: string;
  readingLevel: string;
  modelId: string;
  simpleExplanation: SimpleExplanation;
  summaryPoints: string[];
  keyTakeaways: string[];
  glossary: GlossaryItem[];
  quiz: QuizQuestion[];
  tags: string[];
  wordCount: number;
  durationSeconds: number;
  initialDiagram: {
    diagramType: DiagramRecord['diagramType'];
    title: string;
    caption: string;
    mermaidCode: string;
    nodeNotes: DiagramNodeNote[];
  };
}

export function createLesson(input: CreateLessonInput): LessonRecord {
  const database = getDb();
  const lessonId = crypto.randomUUID();
  const diagramId = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO lessons (
      id, title, tldr, original_text, reading_level, model_id,
      simple_explanation, summary_points, key_takeaways, glossary, quiz, tags,
      is_favorite, word_count, duration_seconds, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
  `);
  try {
    stmt.run([
      lessonId,
      input.title,
      input.tldr,
      input.originalText,
      input.readingLevel,
      input.modelId,
      JSON.stringify(input.simpleExplanation),
      JSON.stringify(input.summaryPoints),
      JSON.stringify(input.keyTakeaways),
      JSON.stringify(input.glossary),
      JSON.stringify(input.quiz),
      JSON.stringify(input.tags),
      input.wordCount,
      input.durationSeconds,
      now,
      now,
    ]);
  } finally {
    stmt.free();
  }

  const dStmt = database.prepare(`
    INSERT INTO diagrams (id, lesson_id, diagram_type, title, caption, mermaid_code, node_notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  try {
    dStmt.run([
      diagramId,
      lessonId,
      input.initialDiagram.diagramType,
      input.initialDiagram.title,
      input.initialDiagram.caption,
      input.initialDiagram.mermaidCode,
      JSON.stringify(input.initialDiagram.nodeNotes),
      now,
    ]);
  } finally {
    dStmt.free();
  }

  persistDatabase();
  const created = getLessonById(lessonId);
  if (!created) throw new Error('Failed to load created lesson');
  return created;
}

export function addDiagramToLesson(
  lessonId: string,
  diagram: {
    diagramType: DiagramRecord['diagramType'];
    title: string;
    caption: string;
    mermaidCode: string;
    nodeNotes: DiagramNodeNote[];
  }
): DiagramRecord {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO diagrams (id, lesson_id, diagram_type, title, caption, mermaid_code, node_notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  try {
    stmt.run([
      id,
      lessonId,
      diagram.diagramType,
      diagram.title,
      diagram.caption,
      diagram.mermaidCode,
      JSON.stringify(diagram.nodeNotes),
      now,
    ]);
  } finally {
    stmt.free();
  }

  database.run('UPDATE lessons SET updated_at = ? WHERE id = ?', [now, lessonId]);
  persistDatabase();

  return {
    id,
    lessonId,
    diagramType: diagram.diagramType,
    title: diagram.title,
    caption: diagram.caption,
    mermaidCode: diagram.mermaidCode,
    nodeNotes: diagram.nodeNotes,
    createdAt: now,
  };
}

export function addFollowUpMessage(
  lessonId: string,
  role: 'user' | 'assistant',
  content: string
): FollowUpRecord {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO followups (id, lesson_id, role, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  try {
    stmt.run([id, lessonId, role, content, now]);
  } finally {
    stmt.free();
  }

  database.run('UPDATE lessons SET updated_at = ? WHERE id = ?', [now, lessonId]);
  persistDatabase();

  return { id, lessonId, role, content, createdAt: now };
}

export function toggleLessonFavorite(lessonId: string): boolean {
  const database = getDb();
  const current = getLessonById(lessonId);
  if (!current) return false;
  const next = current.isFavorite ? 0 : 1;
  database.run('UPDATE lessons SET is_favorite = ?, updated_at = ? WHERE id = ?', [
    next,
    new Date().toISOString(),
    lessonId,
  ]);
  persistDatabase();
  return next === 1;
}

export function addPartToLesson(
  lessonId: string,
  input: CreateLessonInput
): LessonRecord {
  const database = getDb();
  const existing = getLessonById(lessonId);
  if (!existing) throw new Error('Lesson not found');

  const partNumber = existing.additions.length + 2;
  const additionId = crypto.randomUUID();
  const diagramId = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO lesson_additions (
      id, lesson_id, part_number, title, tldr, original_text, reading_level, model_id,
      simple_explanation, summary_points, key_takeaways, glossary, quiz, word_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  try {
    stmt.run([
      additionId,
      lessonId,
      partNumber,
      input.title,
      input.tldr,
      input.originalText,
      input.readingLevel,
      input.modelId,
      JSON.stringify(input.simpleExplanation),
      JSON.stringify(input.summaryPoints),
      JSON.stringify(input.keyTakeaways),
      JSON.stringify(input.glossary),
      JSON.stringify(input.quiz),
      input.wordCount,
      now,
    ]);
  } finally {
    stmt.free();
  }

  const dStmt = database.prepare(`
    INSERT INTO diagrams (id, lesson_id, diagram_type, title, caption, mermaid_code, node_notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  try {
    dStmt.run([
      diagramId,
      lessonId,
      input.initialDiagram.diagramType,
      `Part ${partNumber}: ${input.initialDiagram.title}`,
      input.initialDiagram.caption,
      input.initialDiagram.mermaidCode,
      JSON.stringify(input.initialDiagram.nodeNotes),
      now,
    ]);
  } finally {
    dStmt.free();
  }

  const totalWords = existing.wordCount + input.wordCount;
  database.run('UPDATE lessons SET word_count = ?, updated_at = ? WHERE id = ?', [
    totalWords,
    now,
    lessonId,
  ]);
  persistDatabase();

  const updated = getLessonById(lessonId);
  if (!updated) throw new Error('Failed to reload lesson after adding part');
  return updated;
}

export function deleteLesson(lessonId: string): void {
  const database = getDb();
  database.run('DELETE FROM lesson_additions WHERE lesson_id = ?', [lessonId]);
  database.run('DELETE FROM diagrams WHERE lesson_id = ?', [lessonId]);
  database.run('DELETE FROM followups WHERE lesson_id = ?', [lessonId]);
  database.run('DELETE FROM lessons WHERE id = ?', [lessonId]);
  persistDatabase();
}
