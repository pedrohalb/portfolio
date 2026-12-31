import { useEffect, useRef, useState } from "react";
import type { SpaceScene } from "@/lib/space/scene";
import { prefersReducedMotion } from "@/lib/utils";
import Cursor from "./Cursor";
import PlanetLinks from "./PlanetLinks";
import SingularityButton from "./SingularityButton";

// Fundo 3D da página inteira e tudo que flutua sobre ele. Um só por página.
const SpaceBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SpaceScene | null>(null);
  const [ready, setReady] = useState(false);
  const [reducedMotion] = useState(() => prefersReducedMotion());
  const planetLinksRef = useRef<HTMLDivElement>(null);
  const [touch] = useState(() => window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    let cancelled = false;

    import("@/lib/space/scene")
      .then(({ createSpaceScene }) => {
        if (cancelled) return;
        sceneRef.current = createSpaceScene({
          canvas: canvasRef.current,
          reducedMotion,
          planetLinks: planetLinksRef.current,
        });
        setReady(true);
      })
      // Sem WebGL a página continua legível sobre o fundo #050505
      .catch((error) => console.warn("Cena 3D indisponível:", error));

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  return (
    <>
      <canvas
        id="three-canvas"
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 -z-[2] h-screen w-screen"
      />
      <PlanetLinks ref={planetLinksRef} />
      {ready && !reducedMotion && <SingularityButton onStart={() => sceneRef.current?.startEngulf()} />}
      {!touch && <Cursor />}
    </>
  );
};

export default SpaceBackground;
