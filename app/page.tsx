import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { WorkflowSection } from "@/components/landing/WorkflowSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { Footer } from "@/components/landing/Footer";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#08183A]">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <WorkflowSection />
        <FeaturesSection />
      </main>
      <Footer />
    </div>
  );
}
