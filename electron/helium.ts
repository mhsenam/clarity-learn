import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import {
  CreateLessonInput,
  DiagramNodeNote,
  DiagramRecord,
  FollowUpRecord,
  LessonRecord,
} from './db';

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

export interface GenerateLessonRequest {
  text: string;
  readingLevel: 'eli5' | 'everyday' | 'visual_deep';
  diagramType: 'auto' | 'flowchart' | 'mindmap' | 'sequence' | 'timeline';
  modelId: string;
  customFocus?: string;
}

const DEFAULT_HELIUM_MODELS: ModelOption[] = [
  { id: 'gemini-helium-low', label: 'Gemini Helium (Low)', provider: 'gemini-helium', providerLabel: 'Gemini Helium' },
  { id: 'gemini-helium-medium', label: 'Gemini Helium (Medium)', provider: 'gemini-helium', providerLabel: 'Gemini Helium' },
  { id: 'gemini-helium-high', label: 'Gemini Helium (High)', provider: 'gemini-helium', providerLabel: 'Gemini Helium' },
  { id: 'gemini-helium-xhigh', label: 'Gemini Helium (XHigh)', provider: 'gemini-helium', providerLabel: 'Gemini Helium' },
];

export function resolveAgyBinary(customPath?: string): string {
  if (customPath && fs.existsSync(customPath)) {
    return customPath;
  }
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const candidates = [
    path.join(localAppData, 'agy', 'bin', 'agy.exe'),
    path.join(os.homedir(), '.local', 'bin', 'agy.exe'),
    'agy.exe',
    'agy',
  ];
  for (const candidate of candidates) {
    if (candidate.includes(path.sep) && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return 'agy';
}

function resolveCodexGatewayScript(): string | null {
  const candidates = [
    path.join(os.homedir(), '.config', 'gateway-bin', 'codex-gateway.ps1'),
    path.join(os.homedir(), '.local', 'bin', 'codex-gateway.cmd'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function resolveClaudeGatewayBinary(): string | null {
  const candidates = [
    path.join(os.homedir(), '.local', 'bin', 'claude-gateway.cmd'),
    path.join(os.homedir(), '.config', 'gateway-bin', 'claude-gateway.ps1'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function detectCodexGatewayModelName(): string {
  try {
    const tomlPath = path.join(os.homedir(), '.config', 'codex-gateway', 'config.toml');
    if (fs.existsSync(tomlPath)) {
      const content = fs.readFileSync(tomlPath, 'utf8');
      const match = content.match(/^\s*model\s*=\s*"([^"]+)"/m);
      if (match?.[1]) return match[1].trim();
    }
  } catch {
    // Ignore parse failure
  }
  return 'Codex Default';
}

function getCodexGatewayModels(): ModelOption[] {
  const script = resolveCodexGatewayScript();
  if (!script) return [];
  const baseName = detectCodexGatewayModelName();
  return [
    {
      id: 'codex-gateway:medium',
      label: `${baseName} (Medium)`,
      provider: 'codex-gateway',
      providerLabel: 'Codex Gateway',
    },
    {
      id: 'codex-gateway:high',
      label: `${baseName} (High)`,
      provider: 'codex-gateway',
      providerLabel: 'Codex Gateway',
    },
    {
      id: 'codex-gateway:low',
      label: `${baseName} (Fast / Low)`,
      provider: 'codex-gateway',
      providerLabel: 'Codex Gateway',
    },
  ];
}

function getClaudeGatewayModels(): ModelOption[] {
  const bin = resolveClaudeGatewayBinary();
  if (!bin) return [];
  return [
    {
      id: 'claude-gateway:claude-sonnet-5-6',
      label: 'Claude Sonnet 5.6',
      provider: 'claude-gateway',
      providerLabel: 'Claude Gateway',
    },
    {
      id: 'claude-gateway:opus',
      label: 'Claude Opus',
      provider: 'claude-gateway',
      providerLabel: 'Claude Gateway',
    },
    {
      id: 'claude-gateway:claude-sonnet-5-5',
      label: 'Claude Sonnet 5.5',
      provider: 'claude-gateway',
      providerLabel: 'Claude Gateway',
    },
    {
      id: 'claude-gateway:haiku',
      label: 'Claude Haiku (Fast)',
      provider: 'claude-gateway',
      providerLabel: 'Claude Gateway',
    },
  ];
}

export function checkHeliumConnection(customAgyPath?: string): Promise<HeliumConnectionStatus> {
  const agyPath = resolveAgyBinary(customAgyPath);
  const codexModels = getCodexGatewayModels();
  const claudeModels = getClaudeGatewayModels();

  return new Promise((resolve) => {
    execFile(agyPath, ['models'], { timeout: 15000, windowsHide: true }, (err, stdout, stderr) => {
      let heliumConnected = false;
      const heliumModels: ModelOption[] = [];

      if (!err) {
        heliumConnected = true;
        const lines = stdout
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        for (const line of lines) {
          if (line.toLowerCase().startsWith('gemini-helium')) {
            const [id, ...rest] = line.split(/\t+/);
            heliumModels.push({
              id: id.trim(),
              label: rest.join(' ').trim() || id.trim(),
              provider: 'gemini-helium',
              providerLabel: 'Gemini Helium',
            });
          }
        }
      }

      const finalHelium = heliumModels.length > 0 ? heliumModels : heliumConnected ? DEFAULT_HELIUM_MODELS : [];
      const allModels: ModelOption[] = [
        ...claudeModels,
        ...(finalHelium.length > 0 ? finalHelium : DEFAULT_HELIUM_MODELS),
        ...codexModels,
      ];

      const anyConnected = heliumConnected || codexModels.length > 0 || claudeModels.length > 0;
      resolve({
        connected: anyConnected,
        agyPath,
        providers: {
          geminiHelium: heliumConnected,
          codexGateway: codexModels.length > 0,
          claudeGateway: claudeModels.length > 0,
        },
        availableHeliumModels: allModels,
        error: anyConnected ? undefined : (stderr || err?.message || 'Could not reach any AI provider').trim(),
      });
    });
  });
}

function runAgyHeliumStream(
  prompt: string,
  modelId: string,
  customAgyPath?: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<{ text: string; durationSeconds: number }> {
  const agyPath = resolveAgyBinary(customAgyPath);
  const safeModel = modelId && modelId.startsWith('gemini-helium') ? modelId : 'gemini-helium-medium';

  return new Promise((resolve, reject) => {
    onProgress?.({ phase: `Connecting to ${safeModel} via your Google account...` });

    const child = spawn(
      agyPath,
      [
        '--model',
        safeModel,
        '--disable-slash-commands',
        '--input-format',
        'stream-json',
        '--output-format',
        'stream-json',
      ],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );

    let stdoutBuffer = '';
    let stderrText = '';
    let accumulated = '';
    let finalResponse = '';
    let durationSeconds = 0;
    let errorMessage = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdoutBuffer += chunk;
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed.event === 'init') {
            onProgress?.({ phase: 'Gemini Helium is reading and simplifying your text...' });
          } else if (parsed.event === 'step_update' && parsed.step_update) {
            const delta = parsed.step_update.text_delta;
            if (typeof delta === 'string' && delta.length > 0) {
              accumulated += delta;
              onProgress?.({
                phase: 'Crafting simple explanation, summary & visual diagram...',
                preview: accumulated.slice(-180),
              });
            }
          } else if (parsed.event === 'result' && parsed.result) {
            durationSeconds = Number(parsed.result.duration_seconds ?? 0);
            if (parsed.result.status === 'ERROR') {
              errorMessage = String(parsed.result.error || 'Gemini Helium returned an error');
            } else if (typeof parsed.result.response === 'string') {
              finalResponse = parsed.result.response;
            }
          }
        } catch {
          // Ignore non-JSON diagnostic lines
        }
      }
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      stderrText += chunk;
    });

    child.on('error', (err) => {
      reject(
        new Error(
          `Unable to launch agy CLI (${agyPath}): ${err.message}. Make sure Antigravity CLI is installed and signed in.`
        )
      );
    });

    child.on('close', (code) => {
      if (errorMessage) {
        reject(new Error(errorMessage));
        return;
      }
      const text = (finalResponse || accumulated).trim();
      if (!text) {
        reject(
          new Error(
            stderrText.trim() ||
              `Gemini Helium exited with code ${code} without returning a response.`
          )
        );
        return;
      }
      resolve({ text, durationSeconds });
    });

    const payload = JSON.stringify({
      event: 'user',
      message: { content: prompt },
    });
    child.stdin.write(payload + '\n');
    child.stdin.end();
  });
}

function runClaudeGateway(
  prompt: string,
  modelId: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<{ text: string; durationSeconds: number }> {
  const gatewayBin = resolveClaudeGatewayBinary();
  if (!gatewayBin) {
    return Promise.reject(
      new Error('claude-gateway was not found in ~/.local/bin or ~/.config/gateway-bin.')
    );
  }

  const alias = modelId.split(':')[1] || 'opus';
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    onProgress?.({ phase: `Connecting to Claude Gateway (${alias})...` });

    const isPs1 = gatewayBin.toLowerCase().endsWith('.ps1');
    const cmd = isPs1 ? 'powershell.exe' : 'cmd.exe';
    const args = isPs1
      ? [
          '-NoProfile',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          gatewayBin,
          '-p',
          '--model',
          alias,
          '--output-format',
          'text',
        ]
      : ['/c', gatewayBin, '-p', '--model', alias, '--output-format', 'text'];

    const child = spawn(cmd, args, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdoutText = '';
    let stderrText = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdoutText += chunk;
      onProgress?.({
        phase: `Claude Gateway (${alias}) is drafting your visual explainer...`,
        preview: stdoutText.slice(-180),
      });
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      stderrText += chunk;
    });

    child.on('error', (err) => {
      reject(new Error(`Unable to launch claude-gateway: ${err.message}`));
    });

    child.on('close', (code) => {
      const durationSeconds = (Date.now() - startedAt) / 1000;
      const text = stdoutText.trim();
      if (code !== 0 && !text) {
        reject(new Error(stderrText.trim() || `claude-gateway exited with code ${code}.`));
        return;
      }
      if (!text) {
        reject(new Error(stderrText.trim() || 'claude-gateway returned an empty response.'));
        return;
      }
      resolve({ text, durationSeconds });
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

function runCodexGateway(
  prompt: string,
  modelId: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<{ text: string; durationSeconds: number }> {
  const gatewayScript = resolveCodexGatewayScript();
  if (!gatewayScript) {
    return Promise.reject(
      new Error('codex-gateway.ps1 was not found in ~/.config/gateway-bin.')
    );
  }

  const effort = modelId.split(':')[1] || 'medium';
  const startedAt = Date.now();
  const outFile = path.join(os.tmpdir(), `clarity-codex-${crypto.randomUUID()}.txt`);

  return new Promise((resolve, reject) => {
    onProgress?.({ phase: `Connecting to Codex Gateway (${effort} effort)...` });

    const child = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        gatewayScript,
        'exec',
        '--skip-git-repo-check',
        '-c',
        `model_reasoning_effort="${effort}"`,
        '-o',
        outFile,
      ],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );

    let stdoutText = '';
    let stderrText = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdoutText += chunk;
      onProgress?.({
        phase: `Codex Gateway (${effort}) is drafting your visual explainer...`,
        preview: stdoutText.slice(-180),
      });
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      stderrText += chunk;
    });

    child.on('error', (err) => {
      try {
        if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
      } catch {
        // Ignore cleanup failure
      }
      reject(new Error(`Unable to launch codex-gateway: ${err.message}`));
    });

    child.on('close', (code) => {
      const durationSeconds = (Date.now() - startedAt) / 1000;
      let fileText = '';
      try {
        if (fs.existsSync(outFile)) {
          fileText = fs.readFileSync(outFile, 'utf8').trim();
          fs.unlinkSync(outFile);
        }
      } catch {
        // Ignore cleanup failure
      }

      const text = (fileText || stdoutText).trim();
      if (code !== 0 && !text) {
        reject(new Error(stderrText.trim() || `codex-gateway exited with code ${code}.`));
        return;
      }
      if (!text) {
        reject(new Error(stderrText.trim() || 'codex-gateway returned an empty response.'));
        return;
      }
      resolve({ text, durationSeconds });
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

function runModelPrompt(
  prompt: string,
  modelId: string,
  customAgyPath?: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<{ text: string; durationSeconds: number }> {
  if (modelId.startsWith('claude-gateway:')) {
    return runClaudeGateway(prompt, modelId, onProgress);
  }
  if (modelId.startsWith('codex-gateway:')) {
    return runCodexGateway(prompt, modelId, onProgress);
  }
  return runAgyHeliumStream(prompt, modelId, customAgyPath, onProgress);
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw.trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Continue to fence / brace extraction
  }

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim()) as T;
    } catch {
      // Continue
    }
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = cleaned.slice(firstBrace, lastBrace + 1);
    return JSON.parse(candidate) as T;
  }

  throw new Error('Could not parse structured JSON from model response.');
}

function sanitizeMermaid(code: string, fallbackTitle: string): string {
  let cleaned = (code || '').trim();
  cleaned = cleaned.replace(/^```(?:mermaid)?\s*/i, '').replace(/```\s*$/i, '').trim();
  if (!cleaned) {
    return `flowchart TD\n  A["${fallbackTitle.replace(/"/g, "'")}"] --> B["Core Idea"]\n  B --> C["Key Takeaway"]`;
  }
  return cleaned;
}

export async function generateLessonWithHelium(
  req: GenerateLessonRequest,
  customAgyPath?: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<CreateLessonInput> {
  const levelGuide: Record<GenerateLessonRequest['readingLevel'], string> = {
    eli5: 'Explain like I am 10 years old: ultra-simple everyday words, warm friendly tone, zero unexplained jargon, vivid real-life analogies, short bite-sized sentences.',
    everyday: 'Explain in crystal-clear everyday language: approachable, structured, easy to scan, using practical analogies and plain English.',
    visual_deep: 'Explain clearly from first principles while preserving important nuances, breaking complex mechanisms into intuitive visual mental models.',
  };

  const diagramInstruction =
    req.diagramType === 'auto'
      ? 'Choose the single best Mermaid diagram type for this topic: "flowchart" (for processes/systems/cause-effect), "mindmap" (for concept hierarchies/topics), "sequence" (for interactions between actors), or "timeline" (for chronological events).'
      : `Use Mermaid diagram type "${req.diagramType}".`;

  const focusBlock = req.customFocus?.trim()
    ? `\nUSER SPECIAL FOCUS: Pay extra attention to answering/clarifying: "${req.customFocus.trim()}".\n`
    : '';

  const prompt = `You are ClarityLearn, the world's clearest, warmest learning explainer and visual diagram designer.
Do NOT call any tools, do NOT read files, do NOT run commands. Work ONLY from the text provided below.

LANGUAGE RULE: Write your entire response in the SAME language as the user's pasted text (e.g., if the text is in English, respond in English; if in Persian/Farsi, respond in simple natural Persian; etc.).

EXPLANATION STYLE: ${levelGuide[req.readingLevel]}
DIAGRAM RULE: ${diagramInstruction}
${focusBlock}
MERMAID SYNTAX SAFETY RULES (VERY IMPORTANT):
- For "flowchart", start with "flowchart TD" or "flowchart LR". Always wrap every node label in double quotes, e.g. A["Simple Label"]. Never put raw double quotes inside labels (use single quotes if needed). Keep labels concise (2-6 words). Use 6 to 12 nodes with clear logical flow.
- For "mindmap", start with "mindmap", root on next indented line like \`  root(("Main Topic"))\`, and clean 2-space indented branches without special punctuation like colons or parentheses inside branch text.
- For "sequence", start with "sequenceDiagram", use simple participant names without spaces (or \`participant A as User\`) and clear \`A->>B: Simple action\` lines.
- For "timeline", start with "timeline", \`title ...\`, and clean \`Period : Event\` lines.

Return ONLY a single valid JSON object (no markdown fences, no commentary before or after) matching this exact schema:
{
  "title": "Short catchy title (3-8 words)",
  "tldr": "One super-clear sentence capturing the whole point",
  "tags": ["2 to 4 short topic tags"],
  "simpleExplanation": {
    "intro": "2-3 warm, crystal-clear sentences introducing the big picture without jargon",
    "sections": [
      {
        "heading": "Simple section heading",
        "body": "Clear, easy-to-read explanation in 2-4 short sentences",
        "analogy": "Optional: 'Think of it like...' everyday analogy"
      }
    ],
    "steps": ["Step 1 in plain words", "Step 2...", "Step 3..."],
    "realWorldExample": "A concrete, relatable everyday story or example showing this in action"
  },
  "summaryPoints": ["4 to 6 crisp, easy-to-remember bullet summary points"],
  "keyTakeaways": ["3 core takeaways the reader must remember"],
  "glossary": [
    {
      "term": "Tricky or important term from the text",
      "simpleMeaning": "Super-simple 1-sentence plain meaning"
    }
  ],
  "quiz": [
    {
      "question": "Short friendly check-your-understanding question",
      "options": ["Option A", "Option B", "Option C"],
      "answerIndex": 0,
      "explanation": "1-sentence friendly explanation of why this answer is right"
    }
  ],
  "diagram": {
    "diagramType": "flowchart | mindmap | sequence | timeline",
    "title": "Diagram title",
    "caption": "1-sentence guide on how to read this diagram",
    "mermaidCode": "Valid Mermaid code using \\n for newlines",
    "nodeNotes": [
      {
        "label": "Key node/concept name from diagram",
        "detail": "Simple 1-sentence explanation of what this piece does"
      }
    ]
  }
}

SOURCE TEXT TO EXPLAIN & SUMMARIZE:
"""
${req.text}
"""`;

  const { text, durationSeconds } = await runModelPrompt(
    prompt,
    req.modelId,
    customAgyPath,
    onProgress
  );

  const parsed = extractJsonObject<{
    title?: string;
    tldr?: string;
    tags?: string[];
    simpleExplanation?: CreateLessonInput['simpleExplanation'];
    summaryPoints?: string[];
    keyTakeaways?: string[];
    glossary?: CreateLessonInput['glossary'];
    quiz?: CreateLessonInput['quiz'];
    diagram?: {
      diagramType?: DiagramRecord['diagramType'];
      title?: string;
      caption?: string;
      mermaidCode?: string;
      nodeNotes?: DiagramNodeNote[];
    };
  }>(text);

  const title = (parsed.title || 'Untitled Learning Guide').trim();
  const allowedTypes: DiagramRecord['diagramType'][] = ['flowchart', 'mindmap', 'sequence', 'timeline'];
  const rawType = parsed.diagram?.diagramType;
  const diagramType: DiagramRecord['diagramType'] = allowedTypes.includes(rawType as DiagramRecord['diagramType'])
    ? (rawType as DiagramRecord['diagramType'])
    : req.diagramType === 'auto'
      ? 'flowchart'
      : req.diagramType;

  const words = req.text.trim().split(/\s+/).filter(Boolean).length;

  return {
    title,
    tldr: (parsed.tldr || '').trim(),
    originalText: req.text,
    readingLevel: req.readingLevel,
    modelId: req.modelId,
    simpleExplanation: {
      intro: parsed.simpleExplanation?.intro || '',
      sections: Array.isArray(parsed.simpleExplanation?.sections)
        ? parsed.simpleExplanation.sections
        : [],
      steps: Array.isArray(parsed.simpleExplanation?.steps) ? parsed.simpleExplanation.steps : [],
      realWorldExample: parsed.simpleExplanation?.realWorldExample || '',
    },
    summaryPoints: Array.isArray(parsed.summaryPoints) ? parsed.summaryPoints : [],
    keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : [],
    glossary: Array.isArray(parsed.glossary) ? parsed.glossary : [],
    quiz: Array.isArray(parsed.quiz) ? parsed.quiz : [],
    tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 5) : [],
    wordCount: words,
    durationSeconds,
    initialDiagram: {
      diagramType,
      title: parsed.diagram?.title || `${title} — Visual Map`,
      caption: parsed.diagram?.caption || 'Follow the visual connections to see how the ideas fit together.',
      mermaidCode: sanitizeMermaid(parsed.diagram?.mermaidCode || '', title),
      nodeNotes: Array.isArray(parsed.diagram?.nodeNotes) ? parsed.diagram.nodeNotes : [],
    },
  };
}

export async function generateExtraDiagramWithHelium(
  lesson: LessonRecord,
  diagramType: DiagramRecord['diagramType'],
  modelId: string,
  customAgyPath?: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<{
  diagramType: DiagramRecord['diagramType'];
  title: string;
  caption: string;
  mermaidCode: string;
  nodeNotes: DiagramNodeNote[];
}> {
  const prompt = `You are a visual learning diagram specialist. Do NOT call any tools.
Create a clean, super-clear Mermaid "${diagramType}" diagram for the topic below, in the SAME language as the lesson title/text.

MERMAID SYNTAX SAFETY RULES:
- "flowchart": start with "flowchart TD" or "flowchart LR", wrap ALL node text in double quotes like A["Node Text"].
- "mindmap": start with "mindmap", indent root with 2 spaces \`  root(("Topic"))\`, and clean 2-space indented branches without colons or stray brackets.
- "sequence": start with "sequenceDiagram", simple participant identifiers, clear messages.
- "timeline": start with "timeline", \`title ...\`, and \`Step : Detail\` lines.

Return ONLY valid JSON (no markdown fences):
{
  "title": "Short diagram title",
  "caption": "1-sentence guide on what this visual reveals",
  "mermaidCode": "Valid Mermaid code using \\n for newlines",
  "nodeNotes": [
    { "label": "Node or step name", "detail": "Simple 1-sentence meaning" }
  ]
}

LESSON TITLE: ${lesson.title}
TL;DR: ${lesson.tldr}
SUMMARY:
${lesson.summaryPoints.map((p) => `- ${p}`).join('\n')}
SOURCE EXCERPT:
${lesson.originalText.slice(0, 6000)}`;

  const { text } = await runModelPrompt(prompt, modelId, customAgyPath, onProgress);
  const parsed = extractJsonObject<{
    title?: string;
    caption?: string;
    mermaidCode?: string;
    nodeNotes?: DiagramNodeNote[];
  }>(text);

  return {
    diagramType,
    title: parsed.title || `${lesson.title} (${diagramType})`,
    caption: parsed.caption || 'A visual breakdown of the key relationships.',
    mermaidCode: sanitizeMermaid(parsed.mermaidCode || '', lesson.title),
    nodeNotes: Array.isArray(parsed.nodeNotes) ? parsed.nodeNotes : [],
  };
}

export async function appendPartToLessonWithHelium(
  lesson: LessonRecord,
  req: GenerateLessonRequest,
  customAgyPath?: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<CreateLessonInput> {
  const priorParts = [
    `Part 1: ${lesson.title} — ${lesson.tldr}`,
    ...lesson.additions.map((a) => `Part ${a.partNumber}: ${a.title} — ${a.tldr}`),
  ].join('\n');

  const contextualFocus = [
    `This is Part ${lesson.additions.length + 2} added to an ongoing learning thread about "${lesson.title}".`,
    `Previous parts in this thread:\n${priorParts}`,
    'Connect the new text smoothly to what was already covered in earlier parts where helpful, while keeping the explanation super simple and clear.',
    req.customFocus?.trim() ? `Extra user focus: ${req.customFocus.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return generateLessonWithHelium(
    {
      ...req,
      customFocus: contextualFocus,
    },
    customAgyPath,
    onProgress
  );
}

export async function askFollowUpWithHelium(
  lesson: LessonRecord,
  history: FollowUpRecord[],
  question: string,
  modelId: string,
  customAgyPath?: string,
  onProgress?: (event: { phase: string; preview?: string }) => void
): Promise<string> {
  const recentHistory = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content}`)
    .join('\n');

  const additionsContext = lesson.additions
    .map(
      (a) =>
        `Part ${a.partNumber} (${a.title}): ${a.tldr}\nSummary: ${a.summaryPoints.join(' | ')}`
    )
    .join('\n\n');

  const prompt = `You are ClarityLearn, a super friendly, ultra-clear personal tutor. Do NOT call any tools.
Answer the learner's follow-up question in VERY simple, easy-to-understand language using short paragraphs, bullet points, or everyday analogies. Match the language of the learner's question.

LESSON CONTEXT:
Part 1 Title: ${lesson.title}
Part 1 TL;DR: ${lesson.tldr}
Part 1 Summary: ${lesson.summaryPoints.join(' | ')}
${additionsContext ? `\nADDITIONAL PARTS IN THIS THREAD:\n${additionsContext}\n` : ''}
Original text excerpt:
${lesson.originalText.slice(0, 4000)}

RECENT CONVERSATION:
${recentHistory || '(First follow-up question)'}

LEARNER'S QUESTION:
${question}

Reply directly and clearly:`;

  const { text } = await runModelPrompt(prompt, modelId, customAgyPath, onProgress);
  return text.trim();
}
