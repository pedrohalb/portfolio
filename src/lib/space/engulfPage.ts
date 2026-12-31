import { gsap } from "gsap";

// Singularidade: o conteúdo da página voa até o centro da tela e some

const PIECES = "h1, h2, h3, h4, p, li, a, img, button, [data-no-space], [data-piece]";
const FADING = "main section, #navbar, footer, #section-rail";

/** Anima a página sendo engolida e chama `onDone` quando a última peça some */
export const engulfPage = (onDone: () => void) => {
  document.documentElement.style.overflow = "hidden";
  const center = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

  const all = [...document.querySelectorAll<HTMLElement>("main, #navbar, footer")].flatMap((root) => [
    ...root.querySelectorAll<HTMLElement>(PIECES),
  ]);
  const pieces = all.filter((el) => {
    // Só a peça mais externa voa: um link dentro de um card vai junto com ele
    if (all.some((other) => other !== el && other.contains(el))) return false;
    // O que está longe da tela some junto com a seção
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.bottom > -window.innerHeight && box.top < window.innerHeight * 2;
  });

  const timeline = gsap.timeline({ onComplete: onDone });
  timeline.to(FADING, { opacity: 0, duration: 3, delay: 1 }, 0);

  for (const el of pieces) {
    const box = el.getBoundingClientRect();
    const dx = center.x - (box.left + box.width / 2);
    const dy = center.y - (box.top + box.height / 2);
    const delay = gsap.utils.random(1, 1.5);
    const duration = 3 + Math.hypot(dx, dy) / 800;
    timeline.to(
      el,
      {
        x: `+=${dx}`,
        y: `+=${dy}`,
        rotation: gsap.utils.random(-540, 540),
        color: "#ff8811",
        textShadow: "0 0 20px #ff8811",
        duration,
        ease: "power2.in",
      },
      delay,
    );
    timeline.to(el, { scale: 0, opacity: 0, filter: "blur(10px)", duration: duration * 0.3, ease: "power2.in" }, delay + duration * 0.7);
  }
};
