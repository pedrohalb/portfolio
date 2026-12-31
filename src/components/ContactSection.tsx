import NetworkLink from "./NetworkLink";
import { email, networks } from "@/data/profile";

const linkClass = "transition-colors duration-150 hover:text-primary";

const ContactSection = () => (
  <section id="contato" className="section on-space flex min-h-[70vh] flex-col items-center justify-center text-center">
    <h2 className="text-xs uppercase tracking-[0.2em] text-foreground/60">Vamos conversar</h2>
    <a href={`mailto:${email}`} className={`mt-6 text-[clamp(1.4rem,4vw,2.8rem)] font-bold leading-tight ${linkClass}`}>
      {email}
    </a>
    <p className="mt-4 text-sm text-foreground/70">Estou aberto a novas oportunidades e projetos interessantes.</p>
    <div className="mt-10 flex gap-10 text-sm">
      <NetworkLink network={networks.github} className={linkClass} />
      <NetworkLink network={networks.linkedin} className={linkClass} />
    </div>
  </section>
);

export default ContactSection;
