import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { prefersReducedMotion } from "@/lib/utils";

const COUNT_MS = 1250;

const fetchStars = async (user: string) => {
  const response = await fetch(`https://api.github.com/users/${user}/repos?per_page=100`);
  if (!response.ok) return 0;
  const repos: { stargazers_count: number }[] = await response.json();
  return repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);
};

/** Soma das estrelas dos repositórios. Com zero estrelas ou erro na API, não aparece */
const StarBadge = ({ user }: { user: string }) => {
  const [total, setTotal] = useState(0);
  const [shown, setShown] = useState(0);
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    fetchStars(user).then(setTotal, () => setTotal(0));
  }, [user]);

  // Conta uma vez só, quando entra na tela
  useEffect(() => {
    if (!ref.current) return;
    if (prefersReducedMotion()) {
      setShown(total);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(Math.max((now - start) / COUNT_MS, 0), 1);
        setShown(Math.round(total * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [total]);

  if (total === 0) return null;

  return (
    <a
      ref={ref}
      href={`https://github.com/${user}?tab=repositories`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${total} estrelas no GitHub`}
      className="ml-3 inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-2.5 py-[3px] align-middle text-xs font-medium text-foreground"
    >
      <Star size={14} aria-hidden="true" /> Star
      <span className="rounded-full bg-secondary px-1.5 tabular-nums">{shown}</span>
    </a>
  );
};

export default StarBadge;
