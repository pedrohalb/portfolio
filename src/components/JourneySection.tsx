import SectionHeading from "./SectionHeading";
import PhotoStrip from "./journey/PhotoStrip";
import { experience, journeyId, type Experience } from "@/data/experience";

// Posição da linha: na borda no celular; depois da coluna da empresa (14rem) e do vão (40px) no resto
const lineX = "left-0 md:left-[calc(14rem+40px)]";

const JourneyItem = ({ item }: { item: Experience }) => (
  <li id={journeyId(item.id)} className="relative scroll-mt-24 pb-16 pl-8 last:pb-0 md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10 md:pl-0">
    <span aria-hidden="true" className={`absolute inset-y-0 w-0.5 bg-[#2c3b4d] ${lineX}`} />
    <span
      aria-hidden="true"
      className={`absolute top-2 h-3 w-3 -translate-x-[5px] rounded-full bg-primary ring-4 ring-[#1b2632] ${lineX}`}
    />

    <div className="mb-6 self-start md:sticky md:top-24 md:mb-0 md:text-right">
      <h3 className="flex items-center gap-2 text-xl font-bold leading-7 md:justify-end">
        {item.logo && <img src={item.logo} alt="" loading="lazy" className="h-6 w-6 rounded object-cover" />}
        {item.company}
      </h3>
      <p className="text-sm leading-7 text-foreground/60">{item.period}</p>
    </div>

    <div className="md:pl-8">
      {item.photos && <PhotoStrip photos={item.photos} />}
      <h4 className="text-lg font-bold leading-7">{item.role}</h4>
      <p className="text-sm text-foreground/60">
        {item.period}
        {item.place && ` · ${item.place}`}
      </p>
      <ul className="mt-4 space-y-3 text-sm leading-7 text-foreground/80">
        {item.bullets.map((bullet) => (
          <li key={bullet} className="flex gap-2">
            <span aria-hidden="true" className="text-primary">
              ▸
            </span>
            {bullet}
          </li>
        ))}
      </ul>
    </div>
  </li>
);

const JourneySection = () => (
  <section id="jornada" className="section on-space">
    <SectionHeading title="Jornada:" align="left" />
    <ol>
      {experience.map((item) => (
        <JourneyItem key={item.company} item={item} />
      ))}
    </ol>
  </section>
);

export default JourneySection;
