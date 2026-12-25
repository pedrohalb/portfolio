import SpaceBackground from "@/components/space/SpaceBackground";
import Navbar from "@/components/Navbar";
import SectionRail from "@/components/SectionRail";
import HeroSection from "@/components/HeroSection";
import ProjectsSection from "@/components/ProjectsSection";
import RoadmapSection from "@/components/RoadmapSection";
import AboutSection from "@/components/AboutSection";
import JourneySection from "@/components/JourneySection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

const Index = () => (
  <>
    <SpaceBackground />
    <Navbar />
    <SectionRail />
    <main className="relative z-10">
      <HeroSection />
      <ProjectsSection />
      <RoadmapSection />
      <AboutSection />
      <JourneySection />
      <ContactSection />
    </main>
    <Footer />
  </>
);

export default Index;
