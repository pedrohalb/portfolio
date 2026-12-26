import { forwardRef } from "react";
import { experience, journeyId } from "@/data/experience";

/** Nomes que acompanham os planetas no hero. A cena 3D cuida da posição e da visibilidade */
const PlanetLinks = forwardRef<HTMLDivElement>((_, ref) => (
  <div ref={ref} data-no-space>
    {experience.map(({ id, company, period }) => (
      <a
        key={id}
        href={`#${journeyId(id)}`}
        data-planet={id}
        className="on-space group invisible fixed left-0 top-0 z-20 flex flex-col items-center justify-end whitespace-nowrap text-center opacity-0 transition-opacity duration-300"
      >
        <span className="absolute top-full pt-1 text-xs font-medium text-white group-hover:text-primary">
          {company}
          <span className="block text-[11px] font-normal text-white/60">{period}</span>
        </span>
      </a>
    ))}
  </div>
));
PlanetLinks.displayName = "PlanetLinks";

export default PlanetLinks;
