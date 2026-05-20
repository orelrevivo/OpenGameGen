import { db } from "@/lib/db";
import { chats, messages } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import ChatContainer from "@/components/ChatContainer";
import Header from "@/components/Header";

export default async function DesignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const chat = await db.query.chats.findFirst({
    where: eq(chats.id, id),
  });

  if (!chat || chat.userId !== userId) {
    notFound();
  }

  const chatMessages = await db.query.messages.findMany({
    where: eq(messages.chatId, id),
    orderBy: (messages, { asc }) => [asc(messages.createdAt)],
  });

  return (
    <div className="relative h-screen flex flex-col bg-white overflow-hidden">
      <Header />
      <div className="flex-1 pt-16 h-full">
        {/* We use a specialized "design" mode for the container */}
        <ChatContainer 
          key={id}
          chatId={id} 
          initialMessages={chatMessages} 
          designMode={true}
          initialCanvasState={chat.canvasState || undefined}
          initialDrawings={chat.drawings || undefined}
        />
      </div>
    </div>
  );
}
