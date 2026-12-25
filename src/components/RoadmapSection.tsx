import SectionHeading from "./SectionHeading";
import PhaseMap from "./roadmap/PhaseMap";
import StackTags from "./roadmap/StackTags";
import { roadmap } from "@/data/roadmap";
import { useMediaQuery } from "@/hooks/use-media-query";

const topicCount = roadmap.reduce((sum, phase) => sum + phase.topicos.length, 0);

const RoadmapSection = () => {
  const wide = useMediaQuery("(min-width: 1024px)");

  return (
    <section id="roadmap" className="section">
      <SectionHeading
        title="Meu roadmap de estudos"
        subtitle={`${topicCount} tópicos em ${roadmap.length} fases. Clique em um para ver o foco dele.`}
      />

      <div className="relative mx-auto max-w-[886px]">
        <div aria-hidden="true" className="absolute inset-y-0 left-[17px] w-px bg-border lg:left-1/2" />
        <div className="space-y-14">
          {roadmap.map((phase) => (
            <PhaseMap key={phase.fase} phase={phase} wide={wide} />
          ))}
        </div>
      </div>

      <StackTags />
    </section>
  );
};

export default RoadmapSection;
