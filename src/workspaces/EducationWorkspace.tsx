import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Panel, PrimaryButton, SecondaryButton } from '../components/ui/Primitives';
import { EDUCATION_MODULES } from '../data/educationModules';
import { useFinSimStore } from '../store/useFinSimStore';
import type { WorkspaceId } from '../types/finance';

export function EducationWorkspace() {
  const quizProgress = useFinSimStore((s) => s.quizProgress);
  const saveQuizResult = useFinSimStore((s) => s.saveQuizResult);
  const setActiveWorkspace = useFinSimStore((s) => s.setActiveWorkspace);

  const [selectedId, setSelectedId] = useState(EDUCATION_MODULES[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedModules, setSubmittedModules] = useState<Record<string, boolean>>({});

  const activeModule =
    EDUCATION_MODULES.find((m) => m.id === selectedId) ?? EDUCATION_MODULES[0];

  const completedCount = Object.values(quizProgress).filter((p) => p.score === p.total).length;
  const isSubmitted = !!submittedModules[activeModule.id];

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleGradeQuiz = () => {
    let score = 0;
    for (const q of activeModule.quiz) {
      if (answers[q.id] === q.correctIndex) score++;
    }
    saveQuizResult(activeModule.id, score, activeModule.quiz.length);
    setSubmittedModules((prev) => ({ ...prev, [activeModule.id]: true }));
  };

  const handleResetQuiz = () => {
    const next = { ...answers };
    for (const q of activeModule.quiz) delete next[q.id];
    setAnswers(next);
    setSubmittedModules((prev) => ({ ...prev, [activeModule.id]: false }));
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Curriculum Sidebar */}
      <Panel
        className="xl:col-span-4"
        title="Financial Engineering Curriculum"
        subtitle={`${completedCount} of ${EDUCATION_MODULES.length} modules mastered`}
      >
        <div className="divide-y divide-[#EAE4F3]">
          {EDUCATION_MODULES.map((mod, idx) => {
            const prog = quizProgress[mod.id];
            const active = mod.id === activeModule.id;
            const mastered = prog && prog.score === prog.total;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedId(mod.id)}
                className={`w-full text-left py-3 px-2.5 first:pt-2 last:pb-2 rounded-lg transition-colors cursor-pointer ${
                  active ? 'bg-[#EEE7FF]' : 'hover:bg-[#FAF8FF]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`text-xs font-semibold ${active ? 'text-[#6D4CC3]' : 'text-[#29243A]'}`}>
                      {String(idx + 1).padStart(2, '0')}. {mod.topic}
                    </p>
                    <p className="text-[11px] text-[#81798F] mt-0.5">
                      {mod.readingMinutes} min study · {mod.quiz.length} quiz question{mod.quiz.length > 1 ? 's' : ''}
                      {prog ? ` · Last score ${prog.score}/${prog.total}` : ''}
                    </p>
                  </div>
                  {mastered && <CheckCircle2 className="w-4 h-4 text-[#2F6441] shrink-0 mt-0.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Active Module Reader + Interactive Quiz */}
      <div className="xl:col-span-8 space-y-6">
        <Panel
          title={activeModule.title}
          subtitle={`${activeModule.topic} · ${activeModule.readingMinutes} min read · Educational reference`}
        >
          <p className="text-sm text-[#564D68] leading-relaxed">{activeModule.summary}</p>

          {/* Key Formula Box */}
          <div className="mt-5 p-4 bg-[#FAF8FF] border border-[#EAE4F3] rounded-xl">
            <p className="text-[11px] font-semibold text-[#81798F] mb-1">Core Mathematical Relationship</p>
            <p className="font-mono text-sm font-medium text-[#6D4CC3]">{activeModule.keyFormula}</p>
          </div>

          {/* Key Principles */}
          <div className="mt-6">
            <h3 className="font-display text-sm font-semibold text-[#29243A] mb-3">Core Principles</h3>
            <ul className="space-y-2.5 text-sm text-[#564D68] list-disc pl-5 leading-relaxed">
              {activeModule.concepts.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          {/* Worked Numerical Example */}
