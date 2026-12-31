import { useId, useState, type CSSProperties, type ReactNode } from "react";

interface FoldableProps {
  color: string;
  className: string;
  buttonClassName: string;
  header: (open: boolean) => ReactNode;
  children: ReactNode;
}

/** Caixa com cabeçalho clicável que abre o conteúdo ali mesmo */
const Foldable = ({ color, className, buttonClassName, header, children }: FoldableProps) => {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <div data-no-space className={`rounded border p-[3px] ${className}`} style={{ "--phase": color } as CSSProperties}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={contentId}
        className={`flex min-h-[38px] w-full items-center rounded-[2px] text-left transition-colors duration-[160ms] ease-out ${buttonClassName}`}
      >
        {header(open)}
      </button>
      <div id={contentId} className="fold" data-open={open} {...(open ? {} : { inert: "" })}>
        <div>{children}</div>
      </div>
    </div>
  );
};

export default Foldable;
