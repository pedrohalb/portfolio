import { forwardRef } from "react";
import { experience, journeyId } from "@/data/experience";

/**
 * Nomes dos planetas: fixos no hero e, no resto da página, só com o mouse em cima.
 * A cena 3D cuida da posição, da visibilidade e do clique no planeta em si; aqui só o
 * nome fixo recebe o ponteiro, e o link serve ao teclado.
 */
const PlanetLinks = forwardRef<HTMLDivElement>((_, ref) => (
  <div ref={ref}>
    {experience.map(({ id, company, period }) => (
      <a
        key={id}
        href={`#${journeyId(id)}`}
        data-planet={id}
        className="on-space group pointer-events-none invisible fixed left-0 top-0 z-20 flex flex-col items-center justify-end whitespace-nowrap text-center opacity-0 transition-opacity duration-300"
      >
        <span className="absolute top-full rounded px-2 py-1 text-xs font-medium text-white hover:text-primary group-data-[state=fixed]:pointer-events-auto group-data-[state=floating]:bg-background/90">
          {company}
          <span className="block text-[11px] font-normal text-white/60">{period}</span>
        </span>
      </a>
    ))}
  </div>
));
PlanetLinks.displayName = "PlanetLinks";

export default PlanetLinks;
