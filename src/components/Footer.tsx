import { profile } from "@/data/profile";

const Footer = () => (
  <footer className="on-space relative z-10 border-t border-border/60 px-4 py-8 text-center text-sm text-foreground/50">
    © {new Date().getFullYear()} {profile.name}
  </footer>
);

export default Footer;
