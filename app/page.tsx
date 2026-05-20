import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Sidebar from "@/components/Sidebar";
import { auth } from "@clerk/nextjs/server";

export default async function Home() {
  const { userId } = await auth();

  return (
    <div 
      className="relative min-h-screen flex flex-col"
      style={{
        backgroundImage: 'url("/bg/bg-img-main-landing-page.png")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        backgroundRepeat: 'no-repeat'
      }}
    >
      <Header />
      <div className="flex flex-1 pt-16">
        {userId && <Sidebar />}
        <main className="flex flex-1 flex-col items-center justify-center">
          <Hero />
        </main>
      </div>
    </div>
  );
}
