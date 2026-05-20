"use server";

import { db } from "@/lib/db";
import { chats } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function saveCanvasState(chatId: string, state: string, drawings?: string) {
  try {
    await db.update(chats)
      .set({ 
        canvasState: state,
        drawings: drawings || null
      })
      .where(eq(chats.id, chatId));
    return { success: true };
  } catch (error) {
    console.error("Failed to save canvas state:", error);
    return { success: false, error };
  }
}
