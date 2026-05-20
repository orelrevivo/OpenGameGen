"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import ChatInput from "@/components/ChatInput";
import { useEffect, useState, useRef } from "react";
import styles from "./ChatContainer.module.css";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Download, Check } from "lucide-react";
import { useChatStore } from "@/lib/store";
import { saveCanvasState } from "@/lib/actions/canvas";
import { useUser } from "@clerk/nextjs";
import { Bot, User } from "lucide-react";

import CodeCanvas from "./CodeCanvas";
import PlanQuiz, { parsePlanQuestions } from '@/components/PlanQuiz';

interface Message {
  id: string;
  role: "user" | "assistant" | "system" | "data";
  content: string;
}

export default function ChatContainer({
  chatId,
  initialMessages,
  designMode = false,
  initialCanvasState,
  initialDrawings
}: {
  chatId: string;
  initialMessages: any[];
  designMode?: boolean;
  initialCanvasState?: string;
  initialDrawings?: string;
}) {
  const { messages, sendMessage, status, regenerate, stop } = useChat({
    id: chatId,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { chatId },
    }),
    messages: initialMessages.map(m => ({
      id: m.id,
      role: m.role,
      content: m.content,
      parts: [{ type: 'text', text: m.content }]
    })),
    onError: (err) => {
      console.error("Chat error:", err);
    }
  });

  const isLoading = status === 'streaming' || status === 'submitted';
  const { user } = useUser();
  const { files, addFile, setFiles, setDesignMode, drawings, addDrawing, clearStore, designMode: isDesignMode } = useChatStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const triggered = useRef(false);

  // Initialize store with design mode and state
  useEffect(() => {
    // Clear previous chat data before loading new one
    clearStore();

    setDesignMode(designMode);
    if (initialCanvasState) {
      try {
        const parsed = JSON.parse(initialCanvasState);
        setFiles(parsed);
      } catch (e) {
        console.error("Failed to parse canvas state:", e);
      }
    }
    if (initialDrawings) {
      try {
        const parsed = JSON.parse(initialDrawings);
        parsed.forEach((d: string) => addDrawing(d));
      } catch (e) {
        console.error("Failed to parse drawings:", e);
      }
    }
  }, [chatId, designMode, initialCanvasState, initialDrawings, setDesignMode, setFiles, addDrawing, clearStore]);

  // Auto-save canvas state when files or drawings change
  useEffect(() => {
    if (!chatId) return;

    const saveTimer = setTimeout(() => {
      if (Object.keys(files).length > 0 || drawings.length > 0) {
        console.log("Saving canvas data for chat:", chatId);
        saveCanvasState(chatId, JSON.stringify(files), JSON.stringify(drawings));
      }
    }, 1000);

    return () => clearTimeout(saveTimer);
  }, [files, drawings, chatId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Extract multiple files from messages
  useEffect(() => {
    const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
    if (lastAssistantMessage) {
      const content = lastAssistantMessage.parts
        ? lastAssistantMessage.parts.filter(p => p.type === 'text').map(p => p.type === 'text' ? p.text : '').join('')
        : (lastAssistantMessage as any).content;

      if (content) {
        // Find all code blocks with potential filenames before them
        // Pattern: [filename] \n ```[lang] ... ```
        const blocks = Array.from(content.matchAll(/(?:(?:\n|^)([a-zA-Z0-9._-]+)\s*\n)?```(\w*)\n?([\s\S]*?)```/g));

        blocks.forEach((block, index) => {
          const fileName = block[1] || `file-${index + 1}`;
          const language = block[2] || "javascript";
          const codeContent = block[3] || "";

          // We only add if it doesn't exist or content changed
          // This prevents overriding existing positions from initialCanvasState
          addFile({
            name: fileName,
            content: codeContent,
            language,
            x: 50 + (index * 250),
            y: 50 + (index * 50)
          });
        });
      }
    }
  }, [messages, addFile]);

  // Handle first AI response automatically
  useEffect(() => {
    // If we only have one message (from user) and we are ready, trigger response
    if (messages.length === 1 && messages[0].role === 'user' && status === 'ready' && !triggered.current) {
      triggered.current = true;
      // sendMessage(null) triggers a request for the last message
      sendMessage(null);
    }
  }, [messages.length, status, sendMessage]);

  return (
    <div className={`${styles.wrapper} ${isDesignMode ? styles.designView : ""}`}>
      {/* Left Side: Chat (Hidden in design mode) */}
      {!isDesignMode && (
        <div className={styles.chatSection}>
          <div className={styles.messageList} ref={scrollRef}>
            {messages.map((m) => (
              <div
                key={m.id}
                className={`${styles.message} ${m.role === 'user' ? styles.user : styles.assistant}`}
              >
                <div className={styles.avatar}>
                  {m.role === 'user' ? (
                    user?.imageUrl ? (
                      <img src={user.imageUrl} alt="User" className={styles.avatarImage} />
                    ) : (
                      <div className={styles.avatarFallback}><User size={16} /></div>
                    )
                  ) : (
                    <img src="/icons/logo.png" alt="AI" className={styles.avatarImage} />
                  )}
                </div>
                <div className={styles.messageContent}>
                  {(() => {
                    const fullContent = m.parts
                      ? m.parts.map((p: any) => p.text).join('')
                      : (m as any).content || "";

                    // Strip fully closed code blocks (and their optional preceding filenames)
                    let cleanText = fullContent.replace(/(?:(?:\n|^)([a-zA-Z0-9._-]+)\s*\n)?```[\s\S]*?```/g, "");
                    // Strip any unclosed code block at the end of the stream (and its optional filename)
                    cleanText = cleanText.replace(/(?:(?:\n|^)([a-zA-Z0-9._-]+)\s*\n)?```[\s\S]*$/, "");
                    cleanText = cleanText.trim();

                    // Strip the [MODE: ...] tag from the view (both for user and assistant messages)
                    cleanText = cleanText.replace(/^\[MODE:\s*(BUILD|PLAN|DEBUG|DISCUSS)\]\s*/i, "");

                    const isAssistant = m.role === 'assistant';
                    const { questions, cleanContent } = isAssistant ? parsePlanQuestions(cleanText) : { questions: [], cleanContent: cleanText };

                    return (
                      <>
                        <span style={{ whiteSpace: 'pre-wrap' }}>{cleanContent}</span>
                        {isAssistant && questions.length > 0 && !isLoading && (
                          <PlanQuiz
                            messageId={m.id}
                            rawContent={cleanText}
                            onAnswersSubmitted={(answersStr) => sendMessage({ text: answersStr })}
                          />
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            ))}
            {isLoading && messages[messages.length - 1]?.role === 'user' && (
              <div className={`${styles.message} ${styles.assistant}`}>
                <div className={styles.avatar}>
                  <img src="/icons/logo.png" alt="AI" className={styles.avatarImage} />
                </div>
                <div className={styles.messageContent}>Thinking...</div>
              </div>
            )}
          </div>
          <div className={styles.inputContainer}>
            {isLoading && (
              <div className={styles.typingIndicator}>
                <div className={styles.dot}></div>
                <div className={styles.dot}></div>
                <div className={styles.dot}></div>
              </div>
            )}
            <ChatInput
              chatId={chatId}
              onSend={(content) => sendMessage({ text: content })}
              status={status}
              onStop={stop}
            />
          </div>
        </div>
      )}

      {/* Right Side: Code Canvas */}
      <div className={styles.codeSection}>
        <CodeCanvas isLoading={isLoading} />
      </div>
    </div>
  );
}
