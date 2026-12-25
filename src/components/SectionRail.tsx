import { sectionIds, sections } from "@/data/sections";
import { useActiveSection } from "@/hooks/use-active-section";

/** Trilha na lateral esquerda: um ponto por seção, com o nome da atual */
const SectionRail = () => {
  const active = useActiveSection(sectionIds);

  return (
    <nav
      id="section-rail"
      aria-label="Trilha de seções"
      data-no-space
      className="fixed left-[1.6rem] top-1/2 z-[997] hidden -translate-y-1/2 flex-col gap-[1.7rem] before:absolute before:-bottom-6 before:-top-6 before:left-[6px] before:w-px before:bg-white/[.12] min-[900px]:flex"
    >
      {sections.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-label={label}
          aria-current={id === active ? "location" : undefined}
          className="group relative flex h-[17px] items-center gap-3 text-xs"
        >
          <span
            className={`ml-0.5 h-[9px] w-[9px] rounded-full border transition-colors duration-300 ${
              id === active
                ? "border-[#ff4500] bg-[#ff4500] shadow-[0_0_10px_#ff4500]"
                : "border-[#9ca3af] bg-[#050505] group-hover:border-[#ff4500]"
            }`}
          />
          {/* Abaixo de 1280px a margem é estreita e o nome cairia em cima do conteúdo */}
          {id === active && <span className="on-space hidden whitespace-nowrap text-white xl:inline">{label}</span>}
        </a>
      ))}
    </nav>
  );
};

export default SectionRail;
