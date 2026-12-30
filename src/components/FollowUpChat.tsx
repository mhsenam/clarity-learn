import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import { FollowUpRecord } from '../types';
import { MarkdownView } from './MarkdownView';

interface FollowUpChatProps {
  messages: FollowUpRecord[];
  isAsking: boolean;
  onAsk: (question: string) => void;
}

const QUICK_PROMPTS = [
  'Explain this even simpler with a funny everyday analogy',
  'What is the single most important thing to remember?',
  'Give me a real-life example of this in action',
  'What common mistakes do beginners make here?',
];

export const FollowUpChat: React.FC<FollowUpChatProps> = ({ messages, isAsking, onAsk }) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isAsking]);

  const submit = (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || isAsking) return;
    setInput('');
    onAsk(q);
  };

  return (
    <div className="flex flex-col h-[560px] border-2 border-vox-ink dark:border-[#34332e] bg-vox-paperCard dark:bg-vox-studio shadow-editorial dark:shadow-none overflow-hidden">
      {/* Desk Header */}
      <div className="px-5 py-3 border-b border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paperAlt/60 dark:bg-[#1b1a17] flex items-center justify-between">
        <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-vox-ink dark:text-vox-bone">
          Q&amp;A Desk · Saved to SQLite
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-vox-muted dark:text-[#9c988c]">
          Gemini Helium
        </span>
      </div>

      {/* Transcript */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center max-w-lg mx-auto space-y-5">
            <div className="space-y-1.5">
              <span className="inline-block px-2 py-0.5 bg-vox-yellow dark:bg-vox-yellowDark text-vox-ink font-mono text-[10px] font-bold uppercase tracking-widest">
                Follow-Up Desk
              </span>
              <h3 className="font-serif text-xl font-bold text-vox-ink dark:text-vox-bone">
                Still fuzzy on a part? Ask anything.
              </h3>
              <p className="text-xs text-vox-muted dark:text-[#9c988c] leading-relaxed">
                Gemini Helium answers in plain, bite-sized language and stores the Q&amp;A permanently with
                this issue.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => submit(q)}
                  className="text-left p-3 border border-vox-ink/20 dark:border-[#34332e] bg-vox-paper dark:bg-vox-obsidian text-xs font-medium text-vox-ink dark:text-vox-bone hover:bg-vox-yellow dark:hover:bg-vox-yellowDark hover:text-vox-ink dark:hover:text-vox-ink transition-colors"
                >
                  {q} →
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              dir="auto"
              className={`p-5 border ${
                m.role === 'user'
                  ? 'ms-10 bg-vox-paperAlt/80 dark:bg-vox-obsidian border-vox-ink/25 dark:border-[#3a3933]'
                  : 'me-6 bg-vox-paperCard dark:bg-[#1c1b18] border-s-4 border-s-vox-yellow dark:border-s-vox-yellowDark border-vox-ink/15 dark:border-[#2f2e29]'
              }`}
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-vox-muted dark:text-[#9c988c] mb-2">
                {m.role === 'user' ? 'YOU ASKED' : 'CLARITY DESK'}
              </div>
              <div className="text-[14.5px] text-vox-ink dark:text-vox-bone">
                <MarkdownView content={m.content} />
              </div>
            </div>
          ))
        )}

        {isAsking && (
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-vox-teal dark:text-vox-tealBright">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Drafting simple answer...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Strip */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="p-3 border-t border-vox-ink/15 dark:border-[#2b2a26] bg-vox-paper dark:bg-vox-obsidian flex items-center gap-2"
      >
        <input
          dir="auto"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isAsking}
          placeholder="Ask a follow-up question..."
          className="flex-1 px-3.5 py-2.5 text-sm bg-vox-paperCard dark:bg-vox-studio border border-vox-ink/25 dark:border-[#34332e] text-vox-ink dark:text-vox-bone placeholder:text-vox-muted/60 focus:outline-none focus:border-vox-ink dark:focus:border-vox-yellowDark"
        />
        <button
          type="submit"
          disabled={!input.trim() || isAsking}
          className="vox-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-40"
        >
          <span>Ask</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
