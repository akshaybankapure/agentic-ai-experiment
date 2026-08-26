import React from "react";
import { BookOpen, Calendar, CheckCircle2, FileQuestion, FileText } from "lucide-react";

interface StarterPromptsProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

const PROMPTS = [
  {
    icon: BookOpen,
    label: "Computer Science Programs",
    query: "Hi, what programs do you offer in computer science?",
    description: "Curriculum, prerequisites, and tuition details",
  },
  {
    icon: Calendar,
    label: "Application Deadlines",
    query: "What's the application deadline for that?",
    description: "Submission deadlines and decision release dates",
  },
  {
    icon: CheckCircle2,
    label: "Check Status (APP-1042)",
    query: "I already applied. My ID is APP-1042. What's my status?",
    description: "Verify pending requirements and current decision",
  },
  {
    icon: FileQuestion,
    label: "Fee Waiver Inquiry",
    query: "Can I get a fee waiver?",
    description: "Policy verification and counselor escalation",
  },
  {
    icon: FileText,
    label: "Pending Documents",
    query: "What documents do I still need to submit?",
    description: "Review required checklist items",
  },
];

export const StarterPrompts: React.FC<StarterPromptsProps> = ({
  onSelectPrompt,
  disabled,
}) => {
  return (
    <div className="my-auto py-8">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-100 mb-3 shadow-2xs">
          <span>Apex University Admissions Intelligence</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-800">
          How can we help with your application today?
        </h2>
        <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
          Inquire about degree catalog details, submission deadlines, or look up your live application record.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
        {PROMPTS.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={index}
              id={`starter-prompt-${index}`}
              onClick={() => onSelectPrompt(item.query)}
              disabled={disabled}
              className="flex items-start text-left p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-xs transition-all text-xs text-slate-700 group disabled:opacity-50"
            >
              <div className="p-2 rounded-lg bg-blue-50 text-[#1E3A8A] group-hover:bg-blue-600 group-hover:text-white mr-3 shrink-0 transition-colors shadow-2xs">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="block font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {item.label}
                </span>
                <span className="block text-slate-500 mt-0.5 leading-relaxed text-[11px]">
                  "{item.query}"
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
