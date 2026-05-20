"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createChat } from '@/lib/actions/chat';
import styles from './ChatInput.module.css';
import { Square, ArrowUp, Settings2, Lightbulb, Bug, MessageSquare } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface ChatInputProps {
  chatId?: string;
  onSend?: (content: string) => void;
  status?: string;
  onStop?: () => void;
}

export default function ChatInput({ chatId, onSend, status, onStop }: ChatInputProps) {
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'Build Mode' | 'Plan Mode' | 'Debug Mode' | 'Discuss Mode'>('Build Mode');
  const [complexity, setComplexity] = useState<'easy' | 'medium' | 'hard'>('medium');
  const isGenerating = status === 'streaming' || status === 'submitted';
  const router = useRouter();

  const handleSend = async () => {
    if (isGenerating) {
      onStop?.();
      return;
    }

    if (!text.trim() || isLoading) return;

    setIsLoading(true);
    // Prepend the mode and complexity invisibly so the backend AI logic can parse it
    let modeTag = `[MODE: ${mode.split(' ')[0].toUpperCase()}]`;
    if (mode === 'Build Mode') {
      modeTag = `[MODE: BUILD (${complexity.toUpperCase()})]`;
    }

    const content = `${modeTag}\n${text}`;
    const rawText = text;
    setText("");

    if (chatId) {
      onSend?.(content);
      setIsLoading(false);
    } else {
      const newId = Math.random().toString(36).substring(7);
      try {
        await createChat(newId, rawText); // DB only needs the user text
        router.push(`/chat/${newId}`);
      } catch (error) {
        console.error("Failed to create chat:", error);
        router.push(`/chat/${newId}`);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className={`${styles.container} ${chatId ? styles.small : ""}`}>
      <textarea
        className={styles.textarea}
        placeholder={`Enter ${mode}${mode === 'Build Mode' ? ` (${complexity})` : ''} instructions for your language...`}
        rows={4}
        value={text}
        disabled={isLoading}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }}
      />
      <div style={{ position: 'absolute', bottom: '22px', right: '55px', display: 'flex', alignItems: 'center', gap: '3px' }}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="rounded-full bg-[#F6F4ED] hover:bg-[#F6F4ED] border-none text-zinc-500 hover:text-zinc-900"
              title="Select Mode"
            >
              {mode === 'Build Mode' ? <Square size={16} /> : mode === 'Plan Mode' ? <Lightbulb size={16} /> : mode === 'Debug Mode' ? <Bug size={16} /> : <MessageSquare size={16} />}
              <span className="text-xs font-medium text-zinc-700">{mode}{mode === 'Build Mode' ? ` (${complexity})` : ''}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 z-50">
            <DropdownMenuItem
              onClick={() => setMode('Build Mode')}
              onSelect={(e) => e.preventDefault()}
              className={mode === 'Build Mode' ? 'bg-[#0099ff] text-white' : ''}
            >
              <Square size={16} />
              Build Mode
            </DropdownMenuItem>

            {mode === 'Build Mode' && (
              <div className="flex flex-col gap-1 mb-2 px-2 animate-in slide-in-from-top-1 duration-200">
                {(['easy', 'medium', 'hard'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setComplexity(level)}
                    className={`w-full text-center py-1.5 text-[10px] font-bold tracking-wider rounded-md transition-all ${complexity === level
                      ? 'bg-[#0099ff] text-white shadow-md'
                      : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
                      }`}
                  >
                    {level.toUpperCase()}
                  </button>
                ))}
              </div>
            )}

            <DropdownMenuItem onClick={() => setMode('Plan Mode')} className={mode === 'Plan Mode' ? 'bg-[#0099ff] text-white' : ''}>
              <Lightbulb size={16} />
              Plan Mode
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setMode('Debug Mode')} className={mode === 'Debug Mode' ? 'bg-[#0099ff] text-white' : ''}>
              <Bug size={16} />
              Debug Mode
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setMode('Discuss Mode')} className={mode === 'Discuss Mode' ? 'bg-[#0099ff] text-white' : ''}>
              <MessageSquare size={16} />
              Discuss Mode
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <button
        className={styles.sendButton}
        onClick={handleSend}
        disabled={isLoading && !isGenerating}
      >
        {isGenerating ? <Square size={16} fill="currentColor" /> : <ArrowUp size={16} strokeWidth={2.5} />}
      </button>
    </div>
  );
}
