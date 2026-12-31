import { useEffect, useState } from "react";

/** Id da seção que cruza a faixa central da tela, ou "" quando nenhuma cruza */
export const useActiveSection = (ids: string[]) => {
  const [active, setActive] = useState("");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) setActive(target.id);
          else setActive((current) => (current === target.id ? "" : current));
        }
      },
      { rootMargin: "-40% 0px -59% 0px" },
    );
    ids.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [ids]);

  return active;
};
