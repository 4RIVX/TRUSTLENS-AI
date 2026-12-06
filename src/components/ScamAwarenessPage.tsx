import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, ShieldCheck } from 'lucide-react';
import {
  AWARENESS_MODULES,
  SAFETY_CHECKLIST_ITEMS,
  SCAM_QUIZ_QUESTIONS,
} from '../data/scamCatalog';
import {
  type AwarenessProgress,
  loadAwarenessProgress,
  saveAwarenessProgress,
} from '../utils/storage';

export function ScamAwarenessPage() {
  const [progress, setProgress] = useState<AwarenessProgress>(() =>
    loadAwarenessProgress()
  );
  const [activeTab, setActiveTab] = useState<'library' | 'quiz' | 'checklist'>(
    'library'
  );
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    AWARENESS_MODULES[0].id
  );

  const updateProgress = (next: AwarenessProgress) => {
    setProgress(next);
    saveAwarenessProgress(next);
  };

  const toggleModuleComplete = (id: string) => {
    const exists = progress.completedModuleIds.includes(id);
    const completedModuleIds = exists
      ? progress.completedModuleIds.filter((m) => m !== id)
      : [...progress.completedModuleIds, id];
    updateProgress({ ...progress, completedModuleIds });
  };

  const answerQuiz = (
    questionId: string,
    selected: 'Genuine' | 'Suspicious' | 'Fraudulent',
    correctAnswer: string
  ) => {
    updateProgress({
      ...progress,
      quizAnswers: {
        ...progress.quizAnswers,
        [questionId]: { selected, correct: selected === correctAnswer },
      },
    });
  };

  const toggleHabit = (id: string) => {
    const exists = progress.checkedHabits.includes(id);
    const checkedHabits = exists
      ? progress.checkedHabits.filter((h) => h !== id)
      : [...progress.checkedHabits, id];
    updateProgress({ ...progress, checkedHabits });
  };

  const activeModule =
    AWARENESS_MODULES.find((m) => m.id === selectedModuleId) ||
    AWARENESS_MODULES[0];

  const quizCorrectCount = Object.values(progress.quizAnswers).filter(
    (a) => a.correct
  ).length;
  const quizAnsweredCount = Object.keys(progress.quizAnswers).length;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <section className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-xl font-semibold text-[var(--tl-text)]">
              Security Academy
            </h1>
            <p className="text-xs sm:text-sm text-[var(--tl-text-secondary)] leading-relaxed">
              Practical scam recognition across UPI payments, online banking, lookalike phishing domains, and social engineering—with interactive scenarios saved locally.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="px-3.5 py-2.5 rounded-md bg-[var(--tl-bg)] border border-[var(--tl-border)]">
              <div className="text-[11px] text-[var(--tl-text-muted)]">
                Lessons
              </div>
              <div className="text-base font-semibold font-mono tabular-nums mt-0.5 text-[var(--tl-text)]">
                {progress.completedModuleIds.length}/{AWARENESS_MODULES.length}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-md bg-[var(--tl-bg)] border border-[var(--tl-border)]">
              <div className="text-[11px] text-[var(--tl-text-muted)]">
                Quiz Score
              </div>
              <div className="text-base font-semibold font-mono tabular-nums mt-0.5 text-[var(--tl-accent)]">
                {quizCorrectCount}/{SCAM_QUIZ_QUESTIONS.length}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-md bg-[var(--tl-bg)] border border-[var(--tl-border)]">
              <div className="text-[11px] text-[var(--tl-text-muted)]">
                Habits
              </div>
              <div className="text-base font-semibold font-mono tabular-nums mt-0.5 text-[var(--tl-success)]">
                {progress.checkedHabits.length}/{SAFETY_CHECKLIST_ITEMS.length}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[var(--tl-border)] pt-4">
          {(
            [
              { id: 'library', label: 'Knowledge Library (10 Guides)' },
              {
                id: 'quiz',
                label: `Interactive Scam Quiz (${quizAnsweredCount}/${SCAM_QUIZ_QUESTIONS.length})`,
              },
              { id: 'checklist', label: 'Personal Safety Checklist' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                activeTab === t.id
                  ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)] text-[var(--tl-text)]'
                  : 'border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'library' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <aside className="lg:col-span-4 space-y-1.5">
            {AWARENESS_MODULES.map((mod) => {
              const done = progress.completedModuleIds.includes(mod.id);
              const selected = mod.id === activeModule.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className={`w-full text-left p-3 rounded-md border transition-colors ${
                    selected
                      ? 'border-[var(--tl-accent)] bg-[var(--tl-accent-soft)]'
                      : 'border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] hover:bg-[var(--tl-surface)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--tl-text-muted)]">
                    <span>
                      {mod.category} · {mod.readTime}
                    </span>
                    {done && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tl-success)]" />
                    )}
                  </div>
                  <div className="text-xs font-medium text-[var(--tl-text)] mt-1">
                    {mod.title}
                  </div>
                </button>
              );
            })}
          </aside>

          <article className="lg:col-span-8 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--tl-accent)] font-medium">
                  {activeModule.category} · {activeModule.readTime} read
                </div>
                <h2 className="text-lg font-semibold text-[var(--tl-text)] mt-1">
                  {activeModule.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => toggleModuleComplete(activeModule.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border ${
                  progress.completedModuleIds.includes(activeModule.id)
                    ? 'bg-[var(--tl-success-soft)] text-[var(--tl-success)] border-[var(--tl-success)]/30'
                    : 'bg-[var(--tl-text)] text-[var(--tl-bg)] border-transparent'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {progress.completedModuleIds.includes(activeModule.id)
                    ? 'Completed'
                    : 'Mark as Read'}
                </span>
              </button>
            </div>

            <p className="text-[13px] text-[var(--tl-text-secondary)] leading-relaxed">
              {activeModule.summary}
            </p>

            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[var(--tl-text)]">
                Key Defensive Takeaways
              </h3>
              <ul className="space-y-2 text-xs text-[var(--tl-text-secondary)]">
                {activeModule.keyTakeaways.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--tl-success)] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
              <div className="rounded-md border border-[var(--tl-critical)]/30 bg-[var(--tl-critical-soft)] p-3.5 space-y-1.5 text-xs">
                <div className="font-semibold text-[var(--tl-critical)]">
                  Educational Scam Example
                </div>
                <p className="font-mono text-[11px] text-[var(--tl-text)] leading-relaxed">
                  {activeModule.exampleScam}
                </p>
              </div>
              <div className="rounded-md border border-[var(--tl-success)]/30 bg-[var(--tl-success-soft)] p-3.5 space-y-1.5 text-xs">
                <div className="font-semibold text-[var(--tl-success)]">
                  Genuine Pattern Comparison
                </div>
                <p className="font-mono text-[11px] text-[var(--tl-text)] leading-relaxed">
                  {activeModule.exampleLegit}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {activeTab === 'quiz' && (
        <div className="space-y-4">
          {SCAM_QUIZ_QUESTIONS.map((q, idx) => {
            const answer = progress.quizAnswers[q.id];
            return (
              <div
                key={q.id}
                className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between text-xs text-[var(--tl-text-muted)]">
                  <span>
                    Scenario {idx + 1} of {SCAM_QUIZ_QUESTIONS.length}
                  </span>
                  {answer && (
                    <span
                      className={
                        answer.correct
                          ? 'text-[var(--tl-success)] font-medium'
                          : 'text-[var(--tl-critical)] font-medium'
                      }
                    >
                      {answer.correct
                        ? 'Correct'
                        : `Incorrect (Answer: ${q.correctAnswer})`}
                    </span>
                  )}
                </div>
                <div className="text-sm font-medium text-[var(--tl-text)]">
                  {q.prompt}
                </div>
                <div className="p-3.5 rounded-md bg-[var(--tl-bg)] border border-[var(--tl-border)] font-mono text-xs text-[var(--tl-text)]">
                  {q.messageSnippet}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['Genuine', 'Suspicious', 'Fraudulent'] as const).map(
                    (choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() =>
                          answerQuiz(q.id, choice, q.correctAnswer)
                        }
                        className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                          answer?.selected === choice
                            ? 'border-[var(--tl-accent)] bg-[var(--tl-accent)] text-white'
                            : 'border-[var(--tl-border)] bg-[var(--tl-bg)] text-[var(--tl-text-secondary)] hover:text-[var(--tl-text)]'
                        }`}
                      >
                        {choice}
                      </button>
                    )
                  )}
                </div>
                {answer && (
                  <div className="p-3 rounded-md bg-[var(--tl-bg)] border border-[var(--tl-border)] text-xs text-[var(--tl-text-secondary)] flex items-start gap-2">
                    <HelpCircle className="w-3.5 h-3.5 text-[var(--tl-accent)] shrink-0 mt-0.5" />
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'checklist' && (
        <div className="rounded-lg border border-[var(--tl-border)] bg-[var(--tl-bg-secondary)] p-5 space-y-3">
          <h2 className="text-sm font-medium text-[var(--tl-text)]">
            Personal Cybersecurity Habits Checklist
          </h2>
          <div className="space-y-2">
            {SAFETY_CHECKLIST_ITEMS.map((item) => {
              const checked = progress.checkedHabits.includes(item.id);
              return (
                <label
                  key={item.id}
                  className="flex items-start gap-3 p-3 rounded-md border border-[var(--tl-border)] bg-[var(--tl-bg)] hover:bg-[var(--tl-surface)]/50 cursor-pointer text-xs sm:text-[13px]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleHabit(item.id)}
                    className="mt-0.5 rounded border-[var(--tl-border-strong)] accent-[var(--tl-accent)]"
                  />
                  <span
                    className={
                      checked
                        ? 'line-through text-[var(--tl-text-muted)]'
                        : 'text-[var(--tl-text)]'
                    }
                  >
                    {item.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
