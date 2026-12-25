import { ExternalLink, Github } from "lucide-react";
import type { Project } from "@/data/projects";

const linkClass = "inline-flex items-center gap-1.5 text-foreground/70 transition-colors duration-150 hover:text-primary";

const ProjectCard = ({ project }: { project: Project }) => (
  <li
    data-no-space
    className={`group flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-border backdrop-blur-[12px] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,0,0,.5)] hover:ring-foreground/40 ${
      project.featured ? "lg:col-span-3" : "lg:col-span-2"
    }`}
  >
    <div className="aspect-[2/1] shrink-0 overflow-hidden border-b border-border">
      <img
        src={project.image}
        alt={`Tela de ${project.title}`}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
      />
    </div>
    <div className="flex flex-1 flex-col p-5">
      <h3 className="font-semibold leading-6 transition-colors duration-150 group-hover:text-primary">{project.title}</h3>
      <p className="mt-1 text-sm leading-6 text-foreground/70">{project.description}</p>
      <p className="mt-3 text-xs leading-5 text-foreground/60">{project.tags.join(" · ")}</p>
      <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-4 text-sm">
        <a href={project.github} target="_blank" rel="noopener noreferrer" className={linkClass}>
          <Github size={16} aria-hidden="true" /> GitHub
        </a>
        {project.live && (
          <a href={project.live} target="_blank" rel="noopener noreferrer" className={linkClass}>
            <ExternalLink size={16} aria-hidden="true" /> Abrir site
          </a>
        )}
      </div>
    </div>
  </li>
);

export default ProjectCard;
