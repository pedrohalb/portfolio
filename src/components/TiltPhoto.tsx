import { useRef, type PointerEvent } from "react";
import { prefersReducedMotion } from "@/lib/utils";

const MAX_TILT = 24; // graus entre uma borda e a outra (±12)

/** Foto que se inclina em 3D na direção do mouse */
const TiltPhoto = ({ src, alt, className = "" }: { src: string; alt: string; className?: string }) => {
  const ref = useRef<HTMLImageElement>(null);

  const tilt = (event: PointerEvent) => {
    if (event.pointerType === "touch" || prefersReducedMotion()) return;
    // currentTarget é o contêiner: ele não gira, então a medida não oscila
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width;
    const py = (event.clientY - box.top) / box.height;
    ref.current.style.transform = `perspective(800px) rotateX(${(0.5 - py) * MAX_TILT}deg) rotateY(${(px - 0.5) * MAX_TILT}deg) scale(1.03)`;
  };

  const reset = () => {
    ref.current.style.transform = "";
  };

  return (
    <div data-no-space onPointerMove={tilt} onPointerLeave={reset} className="shrink-0">
      <img
        ref={ref}
        src={src}
        alt={alt}
        className={`object-cover shadow-[0_20px_25px_-5px_rgba(0,0,0,.1),0_8px_10px_-6px_rgba(0,0,0,.1)] transition-transform duration-200 ease-out ${className}`}
      />
    </div>
  );
};

export default TiltPhoto;
