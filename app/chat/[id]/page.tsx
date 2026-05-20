import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import ChatContainer from "@/components/ChatContainer";
import { getChatMessages } from "@/lib/actions/chat";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { chats } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export default async function ChatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const chat = await db.query.chats.findFirst({
    where: eq(chats.id, id),
  });

  if (!chat || chat.userId !== userId) {
    redirect("/");
  }

  const initialMessages = await getChatMessages(id);

  return (
    <div className="relative min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-1 pt-16">
        <main className="flex-1">
          <ChatContainer 
          key={id}
          chatId={id} 
          initialMessages={initialMessages} 
          initialCanvasState={chat.canvasState || undefined}
          initialDrawings={chat.drawings || undefined}
        />
        </main>
      </div>
    </div>
  );
}
