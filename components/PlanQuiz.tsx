"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Send } from "lucide-react";
import { updateMessageContent } from "@/lib/actions/messages";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function parsePlanQuestions(content: string) {
  const questionBlocks = [];
  const regex = /(\d+)\.\s*\*\*(.*?)\*\*(.*?)(?=\d+\.\s*\*\*|$)/gs;
  let match;

  while ((match = regex.exec(content)) !== null) {
    const qNum = match[1];
    const qTitle = match[2].trim();
    const qOptionsText = match[3];

    // Extract A), B), C) options
    const optRegex = /([A-D])\)\s*([^A-D]+(?=\s+[A-D]\)|$))/g;
    const options = [];
    let optMatch;
    while ((optMatch = optRegex.exec(qOptionsText)) !== null) {
      options.push({ letter: optMatch[1], text: optMatch[2].trim().replace(/^-/, '').replace(/\s*-$/, '').trim() });
    }

    if (options.length > 0) {
      questionBlocks.push({ id: qNum, title: qTitle, options });
    }
  }

  // Extract answers if they were saved in the content string
  const answersMatch = content.match(/\[ANSWERS:\s*(\{.*\})\s*\]/);
  let savedAnswers = null;
  if (answersMatch) {
    try {
      savedAnswers = JSON.parse(answersMatch[1]);
    } catch (e) { }
  }

  // Remove the [ANSWERS: ...] block from display content
  const cleanContent = content.replace(/\[ANSWERS:\s*(\{.*\})\s*\]/, '');

  return { questions: questionBlocks, savedAnswers, cleanContent };
}

interface PlanQuizProps {
  messageId: string;
  rawContent: string;
  onAnswersSubmitted: (answersStr: string) => void;
}

export default function PlanQuiz({ messageId, rawContent, onAnswersSubmitted }: PlanQuizProps) {
  const { questions, savedAnswers, cleanContent } = parsePlanQuestions(rawContent);
  const [answers, setAnswers] = useState<Record<string, string>>(savedAnswers || {});
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCompleted = !!savedAnswers;

  if (questions.length === 0) return null;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const answersJSON = JSON.stringify(answers);
      const newContent = `${rawContent}\n\n[ANSWERS: ${answersJSON}]`;

      // Update DB
      await updateMessageContent(messageId, newContent);

      // Notify parent to send the answers to AI
      const answersStr = Object.entries(answers)
        .map(([qId, ans]) => `${qId}. ${ans}`)
        .join(', ');

      onAnswersSubmitted(`[MODE: BUILD] Here are my answers for the plan: ${answersStr}. Please build it now.`);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-4 p-4 bg-white rounded-lg border border-zinc-200">
      <h4 className="font-semibold text-sm mb-3 text-zinc-800">
        {isCompleted ? "Your Answers" : "Please answer to proceed:"}
      </h4>

      <div className="flex flex-col gap-3">
        {questions.map((q) => (
          <div key={q.id} className="flex items-center justify-between gap-4 p-2 bg-white rounded-md border">
            <span className="text-xs font-medium text-zinc-700">{q.id}. {q.title}</span>

            <DropdownMenu>
              <DropdownMenuTrigger asChild disabled={isCompleted}>
                <Button variant="outline" size="sm" className={`text-xs h-7 ${answers[q.id] ? 'bg-[#096CFF] text-white hover:bg-[#096CFF] hover:text-white' : ''}`}>
                  {answers[q.id] ? (
                    <span className="truncate max-w-[120px]">{answers[q.id]}</span>
                  ) : (
                    "Select Answer"
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 z-50">
                {q.options.map(opt => (
                  <DropdownMenuItem
                    key={opt.letter}
                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: `${opt.letter}) ${opt.text}` }))}
                    className="text-xs py-2 cursor-pointer"
                  >
                    <span className="font-bold mr-2">{opt.letter})</span>
                    <span className="truncate">{opt.text}</span>
                    {answers[q.id]?.startsWith(opt.letter) && <Check className="ml-auto w-3 h-3" />}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <div className="p-2 flex gap-2">
                  <input
                    type="text"
                    placeholder="Custom answer..."
                    className="flex-1 text-xs px-2 py-1 border rounded focus:outline-none focus:border-zinc-400"
                    value={customInputs[q.id] || ''}
                    onChange={e => setCustomInputs(prev => ({ ...prev, [q.id]: e.target.value }))}
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && customInputs[q.id]) {
                        e.stopPropagation();
                        setAnswers(prev => ({ ...prev, [q.id]: `Custom: ${customInputs[q.id]}` }));
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    className="h-6 px-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (customInputs[q.id]) {
                        setAnswers(prev => ({ ...prev, [q.id]: `Custom: ${customInputs[q.id]}` }));
                      }
                    }}
                  >
                    Set
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>

      {!isCompleted && Object.keys(answers).length === questions.length && (
        <Button
          className="w-full mt-4 h-8 text-xs font-semibold"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : "Submit & Build"} <Send className="w-3 h-3 ml-2" />
        </Button>
      )}
    </div>
  );
}
