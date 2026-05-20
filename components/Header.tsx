"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { Copy, Download, Check, Maximize2 } from "lucide-react";
import { useChatStore } from "@/lib/store";
import { useState } from "react";

export default function Header() {
  const { isSignedIn, isLoaded } = useUser();
  const pathname = usePathname();
  const isChatPage = pathname?.startsWith("/chat/");
  const { files, activeFile, fileOrder } = useChatStore();
  const currentFile = activeFile ? files[activeFile] : (fileOrder.length > 0 ? files[fileOrder[0]] : null);
  const code = currentFile?.content || "";
  const language = currentFile?.language || "javascript";
  const [copied, setCopied] = useState(false);

  // Extract chat ID from pathname
  const chatId = pathname?.split("/chat/")[1]?.split("/")[0];

  const handleDesign = () => {
    if (chatId) {
      window.open(`/chat/${chatId}/design`, '_blank');
    }
  };

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!code) return;
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project.${language === 'typescript' ? 'ts' : 'js'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 bg-white/80 backdrop-blur-sm border-b border-zinc-100">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-xl font-bold tracking-tight text-black">
          xClub
        </Link>
      </div>

      <nav className="flex items-center gap-6">
        {isChatPage && (
          <div className="flex items-center gap-3 mr-2">
            <button
              onClick={handleDesign}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:text-black hover:bg-zinc-50 rounded-md transition-all border border-zinc-200"
            >
              <Maximize2 size={14} />
              Design
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white bg-black hover:bg-zinc-800 rounded-md transition-all"
            >
              <Download size={14} />
            </button>
          </div>
        )}

        {!isLoaded ? (
          <div className="w-20 h-8 bg-zinc-100 animate-pulse rounded-lg" />
        ) : !isSignedIn ? (
          <>
            <SignInButton mode="modal">
              <button className="text-sm font-medium text-zinc-600 hover:text-black transition-colors">
                Sign-in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button className="rounded-lg px-5 bg-black text-white hover:bg-zinc-800">
                Sign up
              </Button>
            </SignUpButton>
          </>
        ) : (
          <UserButton />
        )}
      </nav>
    </header>
  );
}
