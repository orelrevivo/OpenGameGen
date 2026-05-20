"use server";

import { db } from "@/lib/db";
import { chats } from "@/lib/db/schema";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";

import { messages } from "@/lib/db/schema";

export async function createChat(id: string, content: string) {
  const { userId } = await auth();
  
  if (!userId) {
    throw new Error("Unauthorized");
  }

  // Create the chat
  await db.insert(chats).values({
    id,
    userId,
    content, // This acts as the title or initial prompt
  });

  // Save the first user message
  await db.insert(messages).values({
    id: Math.random().toString(36).substring(7),
    chatId: id,
    role: 'user',
    content,
  });

  revalidatePath("/");
}

export async function getUserChats() {
  const { userId } = await auth();
  
  if (!userId) {
    return [];
  }

  return await db.select().from(chats).where(eq(chats.userId, userId)).orderBy(desc(chats.createdAt));
}

export async function getChatMessages(chatId: string) {
  const { userId } = await auth();
  
  if (!userId) {
    throw new Error("Unauthorized");
  }

  return await db.select().from(messages).where(eq(messages.chatId, chatId)).orderBy(messages.createdAt);
}
