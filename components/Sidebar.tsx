import { getUserChats } from "@/lib/actions/chat";
import Link from "next/link";

export default async function Sidebar() {
  const chats = await getUserChats();

  if (chats.length === 0) {
    return (
      <aside className="w-64 h-screen border-r border-zinc-100 p-6 flex flex-col">
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Recent Chats</h2>
        <p className="text-sm text-zinc-500 italic">No chats yet.</p>
      </aside>
    );
  }

  return (
    <aside className="w-64 h-screen border-r border-zinc-100 p-6 flex flex-col bg-white">
      <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">Recent Chats</h2>
      <div className="flex flex-col gap-2 overflow-y-auto">
        {chats.map((chat) => (
          <Link
            key={chat.id}
            href={`/chat/${chat.id}`}
            className="text-sm p-3 rounded-lg border border-zinc-50 hover:bg-zinc-50 transition-colors truncate"
          >
            {chat.content}
          </Link>
        ))}
      </div>
    </aside>
  );
}
