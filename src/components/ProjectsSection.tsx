import NetworkLink from "./NetworkLink";
import SectionHeading from "./SectionHeading";
import ProjectCard from "./projects/ProjectCard";
import StarBadge from "./projects/StarBadge";
import { networks } from "@/data/profile";
import { projects } from "@/data/projects";

const ProjectsSection = () => (
  <section id="projetos" className="section">
    <SectionHeading
      title="Projetos"
      subtitle={
        <>
          Pessoais e acadêmicos, com código aberto no{" "}
          <NetworkLink network={networks.github} className="text-link">
            meu GitHub
          </NetworkLink>
          <StarBadge user="pedrohalb" />
        </>
      }
    />

    {/* Seis colunas: dois cards em destaque na primeira linha, três na seguinte */}
    <ul className="grid gap-4 lg:grid-cols-6">
      {projects.map((project) => (
        <ProjectCard key={project.title} project={project} />
      ))}
    </ul>
  </section>
);

export default ProjectsSection;
