import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { profile } from "@/data/profile";
import { sectionIds, sections } from "@/data/sections";
import { useActiveSection } from "@/hooks/use-active-section";

const navItems = sections.filter((section) => section.id !== "home");

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);
  const active = useActiveSection(sectionIds);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // <dialog> modal: o navegador prende o foco, fecha no Esc e devolve o foco
  useEffect(() => {
    if (open) menuRef.current?.showModal();
    else menuRef.current?.close();
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const linkColor = (id: string) => (active === id ? "text-primary" : "text-[#d1d5db] hover:text-white");

  return (
    <>
      <header
        id="navbar"
        className={`fixed inset-x-0 top-0 z-[100] flex items-center justify-between px-10 py-[1.2rem] transition-colors duration-300 ${
          scrolled ? "bg-[rgba(5,5,5,.55)] backdrop-blur-[12px]" : ""
        }`}
      >
        <a href="#home" className="font-bold leading-6">
          {profile.name}
        </a>

        <nav aria-label="Seções" className="hidden gap-10 md:flex">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              className={`text-sm transition-colors ${linkColor(item.id)}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <button onClick={() => setOpen(true)} aria-label="Abrir menu" aria-expanded={open} className="md:hidden">
          <Menu size={24} />
        </button>
      </header>

      <dialog
        ref={menuRef}
        onClose={() => setOpen(false)}
        aria-label="Menu"
        data-no-space
        className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-[rgba(5,5,5,.92)] text-foreground backdrop-blur-[12px] md:hidden"
      >
        <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="absolute right-10 top-[1.2rem]">
          <X size={24} />
        </button>
        <nav aria-label="Seções" className="flex h-full flex-col items-center justify-center gap-10">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => setOpen(false)}
              className={`text-lg ${linkColor(item.id)}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </dialog>
    </>
  );
};

export default Navbar;
