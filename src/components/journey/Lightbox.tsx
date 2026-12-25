import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Experience } from "@/data/experience";

interface LightboxProps {
  photos: NonNullable<Experience["photos"]>;
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

const buttonClass = "absolute flex h-11 w-11 items-center justify-center text-white/85 transition-colors hover:text-white";

const Lightbox = ({ photos, index, onChange, onClose }: LightboxProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const photo = photos[index];
  const many = photos.length > 1;
  const go = (step: number) => onChange((index + step + photos.length) % photos.length);

  // <dialog> modal: o navegador prende o foco e fecha no Esc.
  // O close() devolve o foco para a foto clicada, e precisa rodar antes de o React remover o elemento
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = "";
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!many) return;
    if (event.key === "ArrowLeft") go(-1);
    if (event.key === "ArrowRight") go(1);
  };

  const onClick = (event: MouseEvent) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={ref}
      data-no-space
      aria-label="Foto ampliada"
      onCancel={onClose}
      onKeyDown={onKeyDown}
      onClick={onClick}
      className="lightbox fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none place-items-center bg-[rgba(27,38,50,.95)] p-4 text-foreground backdrop-blur-[12px] open:grid"
    >
      <img src={photo.src} alt={photo.alt} className="max-h-[80dvh] max-w-full rounded-[8px] object-contain" />

      <button onClick={onClose} aria-label="Fechar" className={`${buttonClass} right-4 top-4`}>
        <X size={28} />
      </button>
      {many && (
        <>
          <button onClick={() => go(-1)} aria-label="Foto anterior" className={`${buttonClass} left-2 top-1/2 -translate-y-1/2`}>
            <ChevronLeft size={36} />
          </button>
          <button onClick={() => go(1)} aria-label="Próxima foto" className={`${buttonClass} right-2 top-1/2 -translate-y-1/2`}>
            <ChevronRight size={36} />
          </button>
          <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-sm text-foreground/70">
            {index + 1} / {photos.length}
          </p>
        </>
      )}
    </dialog>
  );
};

export default Lightbox;
