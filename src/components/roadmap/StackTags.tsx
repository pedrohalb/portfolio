import { brands } from "@/data/brands";
import { stack } from "@/data/stack";

const StackTags = () => (
  <div className="mt-16">
    <h3 className="on-space mb-6 text-center text-xl font-bold">Stack atual</h3>
    <dl className="mx-auto max-w-[886px] space-y-5">
      {stack.map((group) => (
        <div key={group.category} className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <dt className="on-space w-20 shrink-0 text-sm leading-[30px] text-foreground/70">{group.category}</dt>
          <dd className="flex flex-wrap gap-2">
            {group.items.map((name) => (
              <span
                key={name}
                data-no-space
                className="inline-flex h-[30px] items-center gap-2 rounded-full bg-card px-3 text-sm ring-1 ring-border"
              >
                {brands[name] && (
                  <img src={brands[name].icon} alt="" loading="lazy" className={`h-4 w-4 ${brands[name].invert ? "invert" : ""}`} />
                )}
                {name}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

export default StackTags;
