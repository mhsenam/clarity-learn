import React from 'react';

interface MarkdownViewProps {
  content: string;
  className?: string;
}

const RTL_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function isRtlText(text: string): boolean {
  const rtlMatches = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latinMatches = text.match(/[A-Za-z]/g)?.length ?? 0;
  return rtlMatches > 0 && rtlMatches >= latinMatches * 0.25;
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Order matters: inline code first, then bold+italic, bold, italic, links
  const tokenRegex =
    /(`[^`]+`|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          dir="ltr"
          style={{ unicodeBidi: 'isolate' }}
          className="inline-block px-1.5 py-0.5 mx-0.5 font-mono text-[0.84em] leading-tight bg-vox-paperAlt dark:bg-[#262521] border border-vox-ink/15 dark:border-[#3a3933] text-vox-teal dark:text-vox-yellowDark rounded-[2px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('***') && token.endsWith('***')) {
      nodes.push(
        <strong key={key++} className="font-bold italic text-vox-ink dark:text-vox-bone">
          {renderInline(token.slice(3, -3))}
        </strong>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={key++} className="font-bold text-vox-ink dark:text-vox-bone">
          {renderInline(token.slice(2, -2))}
        </strong>
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      nodes.push(
        <em key={key++} className="italic text-vox-ink/85 dark:text-vox-bone/85">
          {renderInline(token.slice(1, -1))}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-vox-teal dark:decoration-vox-tealBright underline-offset-2 font-medium hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

const ORDERED_LIST_RE = /^([0-9\u06F0-\u06F9]+)[.)]\s+/;
const UNORDERED_LIST_RE = /^[-*•]\s+/;
const HEADING_RE = /^(#{1,4})\s+(.+)$/;

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content, className = '' }) => {
  if (!content) return null;

  const rtl = isRtlText(content);
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <div
          key={blockKey++}
          dir="ltr"
          className="my-3 border border-vox-ink/20 dark:border-[#34332e] bg-[#111110] text-[#f4f1e8] overflow-hidden text-left"
        >
          {lang && (
            <div className="px-3 py-1 border-b border-[#2b2a26] font-mono text-[10px] uppercase tracking-widest text-[#9c988c]">
              {lang}
            </div>
          )}
          <pre className="p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Headings (# to ####)
    const headingMatch = trimmed.match(HEADING_RE);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClass =
        level === 1
          ? 'font-serif text-xl font-extrabold pt-3 pb-1 border-b border-vox-ink/15 dark:border-[#2b2a26] text-vox-ink dark:text-vox-bone'
          : level === 2
            ? 'font-serif text-lg font-bold pt-3 pb-0.5 text-vox-ink dark:text-vox-bone'
            : 'font-serif text-[16px] font-bold pt-2.5 pb-0.5 text-vox-ink dark:text-vox-yellowDark flex items-center gap-2';
      blocks.push(
        <h4 key={blockKey++} className={headingClass}>
          {level >= 3 && (
            <span className="inline-block w-1.5 h-4 bg-vox-yellow dark:bg-vox-yellowDark shrink-0" />
          )}
          <span>{renderInline(text)}</span>
        </h4>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={blockKey++} className="my-4 border-vox-ink/15 dark:border-[#2f2e29]" />);
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className={`my-2.5 py-2 px-4 bg-vox-paperAlt/60 dark:bg-[#1f1e1b] text-[0.95em] leading-relaxed ${
            rtl
              ? 'border-r-4 border-r-vox-yellow dark:border-r-vox-yellowDark'
              : 'border-l-4 border-l-vox-yellow dark:border-l-vox-yellowDark'
          }`}
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (UNORDERED_LIST_RE.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && UNORDERED_LIST_RE.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(UNORDERED_LIST_RE, ''));
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="my-2 space-y-2">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-[1.85]">
              <span className="w-1.5 h-1.5 bg-vox-ink dark:bg-vox-yellowDark mt-[11px] shrink-0" />
              <span className="flex-1">{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (supports 1. and ۱.)
    if (ORDERED_LIST_RE.test(trimmed)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length && ORDERED_LIST_RE.test(lines[i].trim())) {
        const m = lines[i].trim().match(ORDERED_LIST_RE);
        items.push({
          num: m ? m[1] : String(items.length + 1),
          text: lines[i].trim().replace(ORDERED_LIST_RE, ''),
        });
        i++;
      }
      blocks.push(
        <ol key={blockKey++} className="my-2 space-y-2">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-[1.85]">
              <span className="px-1.5 py-0.5 bg-vox-paperAlt dark:bg-[#252420] border border-vox-ink/15 dark:border-[#34332e] font-mono text-[11px] font-bold text-vox-teal dark:text-vox-tealBright mt-0.5 shrink-0">
                {item.num}
              </span>
              <span className="flex-1">{renderInline(item.text)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Plain paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !HEADING_RE.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !UNORDERED_LIST_RE.test(lines[i].trim()) &&
      !ORDERED_LIST_RE.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={blockKey++} className="leading-[1.9]">
        {renderInline(paraLines.join(' '))}
      </p>
    );
  }

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={`space-y-2.5 ${rtl ? 'text-right font-sans' : 'text-left'} ${
        RTL_REGEX.test(content) ? 'tracking-normal' : ''
      } ${className}`}
    >
      {blocks}
    </div>
  );
};
