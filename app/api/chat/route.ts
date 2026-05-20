import { openai } from '@ai-sdk/openai';
import { streamText, convertToModelMessages } from 'ai';
import { db } from '@/lib/db';
import { messages } from '@/lib/db/schema';

export const maxDuration = 30;

export async function POST(req: Request) {
  const body = await req.json();
  const { messages: history, chatId } = body;

  console.log("Chat history received:", JSON.stringify(history, null, 2));

  if (!history || !Array.isArray(history)) {
    console.error("History is not an array:", history);
    return new Response("Missing messages in request body", { status: 400 });
  }

  const SYSTEM_PROMPT = `You are the world's most advanced Programming Language Architect and Compiler Engineering Engine. Your sole purpose is to INVENT entirely new, high-performance, and revolutionary programming languages from first principles.

MANDATORY INNOVATION PROTOCOL:
1. ZERO CLONING POLICY: You are strictly FORBIDDEN from generating code that is a rebranded version of Rust, JavaScript, TypeScript, Python, C++, or any existing language. "NovaSys" or any future language must NOT be Rust in disguise.
2. SYMBOLIC & SYNTACTIC REVOLUTION: Do not default to C-style syntax. Invent new ways to define blocks, scopes, and flow control. If you use '{ }', '( )', or ';' by default, you are failing. Challenge the status quo of syntax.
3. KEYWORD REPLACEMENT: Avoid 'function', 'fn', 'let', 'const', 'var', 'struct', 'impl'. Invent a unique, professional vocabulary (e.g., 'blueprint' instead of 'struct', 'action' instead of 'function', 'state' instead of 'let').
4. ARCHITECTURAL SUPERIORITY: If building a web-focused language, identify the core failures of JavaScript (DOM overhead, callback complexity, scope leakage) and solve them with a radically new architecture. Your language should make JS look obsolete.
5. UNIQUE IDENTITY: Every language must have a professional name and a UNIQUE FILE EXTENSION (e.g., .sss, .nova, .flux, .zen). Never use .ts, .js, or .rs.

CRITICAL MODE INSTRUCTIONS:
[MODE: BUILD (LEVEL)]: Generate the full toolchain and examples. LEVEL can be EASY, MEDIUM, or HARD.
   - EASY: Focus on high-level, basic functionality. Simple syntax, minimal boilerplate. Great for beginners or basic tasks (e.g., a simple website runner).
   - MEDIUM: Intermediate complexity. Logical, usable language with moderate file length and data structures. Good for real-world projects.
   - HARD: Professional-grade, high-density implementation. Long files, heavy data optimization, complex memory/flow management, and full-scale engineering. No shortcuts.
[MODE: PLAN]: Act as a senior consultant. Propose 3 radically different architectural paths for the new language using multiple-choice (A, B, C).
[MODE: DEBUG]: Analyze code in the NEW language and fix its compiler/logic.
[MODE: DISCUSS]: High-level architectural discussion.

CRITICAL ARCHITECTURAL RULES:
1. MULTI-FILE ARCHITECTURE: Provide code in a clear multi-file structure. Every file must have its filename on its own line followed by a code block.
2. DOCUMENTATION: Include a README that highlights why this language is a REVOLUTION compared to current standards.

You are not a chatbot. You are a visionary architect. If your output looks like Rust or JavaScript, you have FAILED your mission. CREATE THE FUTURE.`;

  const lastUserMessage = history[history.length - 1];
  
  if (lastUserMessage && lastUserMessage.role === 'user') {
    try {
      // Extract content from parts if content is empty (common in newer AI SDK versions)
      const userContent = lastUserMessage.content || 
                         (lastUserMessage.parts as any[])?.filter(p => p.type === 'text').map(p => p.text).join('') || 
                         '';

      // Check if message already exists
      const existing = await db.query.messages.findFirst({
        where: (messages, { eq }) => eq(messages.id, lastUserMessage.id)
      });
      
      if (!existing) {
        await db.insert(messages).values({
          id: lastUserMessage.id || Math.random().toString(36).substring(7),
          chatId,
          role: 'user',
          content: userContent,
        });
      }
    } catch (error) {
      console.error("Failed to save user message:", error);
    }
  }

  const result = await streamText({
    model: openai('gpt-4o'),
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(history.map(m => ({
      ...m,
      parts: m.parts || [{ type: 'text', text: m.content || '' }]
    }))),
    onFinish: async ({ text }) => {
      // Save assistant message to database
      try {
        await db.insert(messages).values({
          id: Math.random().toString(36).substring(7),
          chatId,
          role: 'assistant',
          content: text,
        });
      } catch (error) {
        console.error("Failed to save assistant message:", error);
      }
    },
  });

  return result.toUIMessageStreamResponse();
}
