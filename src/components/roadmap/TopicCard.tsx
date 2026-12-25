import { ArrowRight } from "lucide-react";
import Foldable from "./Foldable";
import type { Topic } from "@/data/roadmap";

const TopicCard = ({ topic, color }: { topic: Topic; color: string }) => (
  <Foldable
    color={color}
    className="border-border bg-card backdrop-blur-[12px]"
    buttonClassName="gap-2.5 px-2.5 hover:bg-[color-mix(in_srgb,var(--phase)_8%,transparent)] aria-expanded:bg-[color-mix(in_srgb,var(--phase)_8%,transparent)]"
    header={(open) => (
      <>
        <span className="w-4 shrink-0 text-xs text-foreground/60">{topic.n}</span>
        <span
          className="text-[14.5px] font-semibold leading-[17px] tracking-normal"
          style={{ color: open ? color : undefined }}
        >
          {topic.nome}
        </span>
      </>
    )}
  >
    <div className="space-y-2 px-2.5 pb-2.5 text-sm leading-[22px]">
      <p className="text-foreground/80">{topic.foco}</p>
      {topic.url ? (
        <a
          href={topic.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center justify-between gap-3 rounded border border-[color-mix(in_srgb,var(--phase)_40%,transparent)] bg-[color-mix(in_srgb,var(--phase)_6%,transparent)] px-2.5 py-2 transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--phase)_11%,transparent)]"
        >
          {topic.material}
          <ArrowRight size={16} aria-hidden="true" className="shrink-0 transition-transform duration-150 group-hover:translate-x-1" />
        </a>
      ) : (
        <p className="text-xs leading-5 text-foreground/70">Material: {topic.material}</p>
      )}
    </div>
  </Foldable>
);

export default TopicCard;
