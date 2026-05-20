"use server";

import { db } from "@/lib/db";
import { messages } from "@/lib/db/schema";
import { auth } from "@clerk/nextjs/server";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function updateMessageContent(messageId: string, newContent: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  // Update the message in the db
  await db.update(messages)
    .set({ content: newContent })
    .where(eq(messages.id, messageId));

  revalidatePath("/");
}
