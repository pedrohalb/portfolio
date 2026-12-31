import { useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";
import Foldable from "./Foldable";
import TopicCard from "./TopicCard";
import type { Phase, Topic } from "@/data/roadmap";

const ROW = 46; // altura de um card fechado e do nó
const GAP = 10;

/** Curva horizontal com os dois pontos de controle no meio do vão */
const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const middle = (x1 + x2) / 2;
  return `M${x1} ${y1} C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
};

/** Uma fase: o nó e seus tópicos. `wide` separa ímpares à esquerda e pares à direita */
const PhaseMap = ({ phase, wide }: { phase: Phase; wide: boolean }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const { topicos, cor } = phase;
  const odd = topicos.filter((topic) => topic.n % 2 === 1);
  const even = topicos.filter((topic) => topic.n % 2 === 0);
  const rows = Math.max(odd.length, even.length);
  // Centro da fase com tudo fechado: o nó não sai do lugar quando um card abre
  const nodeTop = wide ? ((rows - 1) * (ROW + GAP)) / 2 : 0;

  // Escreve direto no SVG: o observer roda antes da pintura, então a curva acompanha cada quadro
  useEffect(() => {
    if (!wide) return;
    const box = boxRef.current;
    const node = box.querySelector("[data-node]");
    const cards = [...box.querySelectorAll("[data-topic]")];
    const paths = box.querySelectorAll("path");

    const draw = () => {
      const origin = box.getBoundingClientRect();
      const from = node.getBoundingClientRect();
      const nodeY = from.top - origin.top + ROW / 2;
      cards.forEach((card, i) => {
        const to = card.getBoundingClientRect();
        const onLeft = to.left < from.left;
        const start = (onLeft ? from.left : from.right) - origin.left;
        const end = (onLeft ? to.right : to.left) - origin.left;
        paths[i].setAttribute("d", curve(start, nodeY, end, to.top - origin.top + ROW / 2));
      });
    };

    const observer = new ResizeObserver(draw);
    [box, ...cards].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [wide]);

  const renderColumn = (topics: Topic[], className = "") => (
    <ul className={`flex flex-col gap-2.5 ${className}`}>
      {topics.map((topic) => (
        <li key={topic.n} data-topic>
          <TopicCard topic={topic} color={cor} />
        </li>
      ))}
    </ul>
  );

  return (
    <div
      ref={boxRef}
      className="relative grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_216px_minmax(0,1fr)] lg:items-start lg:gap-x-10 xl:gap-x-16"
    >
      {wide && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          {/* Mesma ordem dos cards no DOM: ímpares, depois pares */}
          {[...odd, ...even].map((topic) => (
            <path key={topic.n} fill="none" stroke="#3a4a5d" />
          ))}
        </svg>
      )}

      <div data-node className="relative w-[216px] lg:col-start-2 lg:row-start-1" style={{ marginTop: nodeTop }}>
        <Foldable
          color={cor}
          className="border-[color-mix(in_srgb,var(--phase)_40%,transparent)] bg-popover"
          buttonClassName="gap-[5px] hover:bg-[color-mix(in_srgb,var(--phase)_6%,transparent)]"
          header={(open) => (
            <>
              <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[3px] bg-[color-mix(in_srgb,var(--phase)_12%,transparent)] text-xs font-semibold tracking-normal text-[color:var(--phase)]">
                0{phase.fase}
              </span>
              <span className="flex-1 text-[13px] font-semibold uppercase leading-4 tracking-[1px] text-[color:var(--phase)]">
                {phase.titulo}
              </span>
              <ChevronRight
                size={12}
                aria-hidden="true"
                className={`shrink-0 text-[color:var(--phase)] transition-transform duration-150 ${open ? "rotate-90" : ""}`}
              />
            </>
          )}
        >
          <p className="px-2 pb-2 text-[13px] leading-5 text-foreground/80">
            {phase.emoji} {phase.descricao}
          </p>
        </Foldable>
      </div>

      {wide ? (
        <>
          {renderColumn(odd, "col-start-1 row-start-1")}
          {renderColumn(even, "col-start-3 row-start-1")}
        </>
      ) : (
        renderColumn(topicos, "pl-[34px]")
      )}
    </div>
  );
};

export default PhaseMap;
