import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Player } from "@/components/player/Player";
import { PresentationPanel } from "@/components/presentation/PresentationPanel";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 pb-24">
        {children}
      </main>
      <Footer />
      <Player />
      <PresentationPanel />
    </div>
  );
}
