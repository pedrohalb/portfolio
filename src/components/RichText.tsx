import { brands } from "@/data/brands";

const BrandName = ({ name }: { name: string }) => {
  const brand = brands[name];
  if (!brand) return <>{name}</>;
  return (
    <span className="whitespace-nowrap" style={{ color: brand.color }}>
      <img
        src={brand.icon}
        alt=""
        className={`mr-1 inline-block h-[1.15em] w-[1.15em] rounded-[3px] align-[-0.2em] ${brand.invert ? "invert" : ""}`}
      />
      {name}
    </span>
  );
};

/** **trecho** vira destaque; [Nome] vira a marca com ícone e cor */
const RichText = ({ text }: { text: string }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*|\[[^\]]+\])/).map((part, i) => {
      if (part.startsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-primary">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("[")) return <BrandName key={i} name={part.slice(1, -1)} />;
      return part;
    })}
  </>
);

export default RichText;
