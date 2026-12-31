import { useEffect, useRef, useState } from "react";

// Anel que segue o mouse e cresce sobre o que é clicável
const Cursor = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const move = (event: PointerEvent) => {
      ref.current.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      setVisible(true);
      setActive(event.target instanceof Element && event.target.closest("a, button") !== null);
    };
    const leave = () => setVisible(false);

    root.classList.add("has-space-cursor");
    document.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      root.classList.remove("has-space-cursor");
      document.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 top-0 z-[10000] mix-blend-difference ${visible ? "" : "opacity-0"}`}
    >
      <div
        className={`-translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] transition-[width,height,border-color] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
          active ? "h-12 w-12 border-[#ff4500]" : "h-5 w-5 border-white [.over-planet_&]:h-12 [.over-planet_&]:w-12 [.over-planet_&]:border-[#ff4500]"
        }`}
      />
    </div>
  );
};

export default Cursor;
