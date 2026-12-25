import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/utils";

/** Digita o nome uma vez, letra a letra, com intervalo irregular */
const TypedName = ({ name }: { name: string }) => {
  const [count, setCount] = useState(() => (prefersReducedMotion() ? name.length : 0));

  useEffect(() => {
    if (count >= name.length) return;
    const timer = setTimeout(() => setCount(count + 1), 50 + Math.random() * 90);
    return () => clearTimeout(timer);
  }, [count, name]);

  return (
    <span className="relative inline-block">
      <span className="sr-only">{name}</span>
      {/* Cópia invisível: reserva a largura para nada pular */}
      <span aria-hidden="true" className="invisible">
        {name}|
      </span>
      <span aria-hidden="true" className="absolute left-0 top-0 whitespace-nowrap">
        {name.slice(0, count)}
        <span className="typed-cursor">|</span>
      </span>
    </span>
  );
};

export default TypedName;
