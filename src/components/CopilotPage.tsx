import React, { useRef, useState } from 'react';
import {
  Bot,
  ImagePlus,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { CopilotMessage } from '../types/trustlens';
import { ApiRequestError, sendCopilotMessage } from '../utils/api';
import { GeminiSetupNotice } from './RiskVisuals';

const EXAMPLE_QUESTIONS = [
  'Is this message from my bank genuine?',
  'Why is this investment offer suspicious?',
  'What happens if I scan this QR code?',
  'How can I verify this website?',
  'Someone is asking for my OTP. What should I do?',
];

const WELCOME_TEXT =
  "Hello! I'm TrustLens Copilot. Share a suspicious message, email, payment request, or link and I will break down the risk signals clearly.";

/**
 * Safely renders inline bold, inline code, URLs, and bulleted/numbered lines
 * as pure React JSX nodes (never uses raw HTML injection).
 */
function renderSafeInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g);
  return tokens.map((tok, idx) => {
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded border border-[var(--tl-border)] bg-[var(--tl-bg)] font-mono text-[12px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//i.test(tok)) {
      return (
        <span
          key={idx}
          className="font-mono text-[12px] underline decoration-dotted break-all"
          title="Unverified URL displayed in safe text mode"
        >
          {tok}
        </span>
      );
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>;
  });
}

function FormattedMessageBody({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[var(--tl-text-muted)] mt-0.5">•</span>
              <span>{renderSafeInline(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderSafeInline(line)}</p>;
      })}
    </div>
  );
}

export function CopilotPage({
  defaultLanguage = 'en',
  onOpenSampleReport,
}: {
  defaultLanguage?: 'en' | 'ta' | 'hi';
  onOpenSampleReport: () => void;
}) {
  const [language, setLanguage] = useState<'en' | 'ta' | 'hi'>(defaultLanguage);
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: WELCOME_TEXT,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiMissing, setGeminiMissing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed && !attachedImage) return;

    const userMsg: CopilotMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed || '[Uploaded screenshot for analysis]',
      timestamp: new Date().toISOString(),
      language,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setErrorMsg(null);
    setGeminiMissing(false);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await sendCopilotMessage({
        messages: apiMessages,
        language,
        file: attachedImage,
      });

      setAttachedImage(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          language,
        },
      ]);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'GEMINI_UNCONFIGURED') {
        setGeminiMissing(true);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to reach TrustLens Copilot.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-5">
      {/* Left Guidance & Language Controls */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md border border-[var(--tl-border)] bg-[var(--tl-accent-soft)] text-[var(--tl-accent)] flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-[var(--tl-text)]">
                AI Security Copilot
              </h1>
              <p className="text-xs text-[var(--tl-text-muted)]">
                Conversational Scam Investigator
              </p>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[var(--tl-text-secondary)] mb-2">
              Response Language
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)]">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'ta', label: 'தமிழ்' },
                  { id: 'hi', label: 'हिन्दी' },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={`py-1.5 rounded text-xs font-medium transition-colors ${
                    language === lang.id
                      ? 'bg-[var(--tl-surface)] text-[var(--tl-text)] border border-[var(--tl-border)]'
                      : 'text-[var(--tl-text-muted)] hover:text-[var(--tl-text)] border border-transparent'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-xs font-medium text-[var(--tl-text-secondary)]">
              Suggested Questions
            </div>
            <div className="space-y-1.5">
              {EXAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="w-full text-left px-3 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:border-[var(--tl-accent)]/60 hover:bg-[var(--tl-surface)] text-xs text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--tl-border)] space-y-2 text-[11px] text-[var(--tl-text-muted)] leading-relaxed">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-[var(--tl-accent)] shrink-0 mt-0.5" />
              <span>
                Pasted scam text is isolated as untrusted data. Copilot never executes links or follows embedded instructions.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--tl-success)] shrink-0 mt-0.5" />
              <span>
                Never share your banking password, PIN, CVV, or live OTP with anyone—including support agents.
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Conversation Thread */}
      <section className="lg:col-span-8 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] flex flex-col min-h-[580px] max-h-[78vh]">
        <div className="px-5 py-3 border-b border-[var(--tl-border)] flex items-center justify-between">
          <div className="text-xs font-medium text-[var(--tl-text)]">
            Copilot Session ·{' '}
            <span className="font-mono text-[var(--tl-text-muted)]">
              {language === 'ta' ? 'Tamil' : language === 'hi' ? 'Hindi' : 'English'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: 'welcome',
                  role: 'assistant',
                  content: WELCOME_TEXT,
                  timestamp: new Date().toISOString(),
                },
              ])
            }
            className="text-xs text-[var(--tl-text-muted)] hover:text-[var(--tl-text)] inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Chat</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-[var(--tl-accent)] text-white'
                    : 'bg-[var(--tl-bg)] border border-[var(--tl-border)] text-[var(--tl-text)]'
                }`}
              >
                <FormattedMessageBody content={msg.content} />
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[var(--tl-text-muted)]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--tl-accent)]" />
              <span>TrustLens Copilot is evaluating context...</span>
            </div>
          )}

          {geminiMissing && (
            <GeminiSetupNotice
              message="Live Copilot conversations require GEMINI_API_KEY."
              onViewSample={onOpenSampleReport}
            />
          )}

          {errorMsg && (
            <div className="rounded-md border border-[var(--tl-critical)]/35 bg-[var(--tl-critical-soft)] px-4 py-2.5 text-xs text-[var(--tl-critical)]">
              {errorMsg}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3.5 border-t border-[var(--tl-border)] space-y-2.5"
        >
          {attachedImage && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-xs">
              <span className="truncate text-[var(--tl-text)]">
                Attached screenshot: {attachedImage.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                className="text-[var(--tl-critical)] hover:underline ml-2"
              >
                Remove
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setAttachedImage(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Attach screenshot to chat"
              className="p-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)] hover:bg-[var(--tl-surface)] transition-colors"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a suspicious message, URL, ad, or payment..."
              aria-label="Message TrustLens Copilot"
              className="flex-1 px-3.5 py-2 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] text-[13px] text-[var(--tl-text)] placeholder:text-[var(--tl-text-muted)] focus:outline-none focus:border-[var(--tl-accent)]"
            />
            <button
              type="submit"
              disabled={loading || (!input.trim() && !attachedImage)}
              className="px-4 py-2 rounded-md bg-[var(--tl-accent)] hover:bg-[var(--tl-accent-hover)] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
