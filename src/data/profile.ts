import { Github, Linkedin } from "lucide-react";

// Nos textos, **trecho** vira destaque e [Nome] vira a marca com ícone (brands.ts)

export const profile = {
  name: "Pedro Henrique",
  role: "desenvolvedor fullstack há mais de 2 anos 👨‍💻",
  // TODO(Pedro): trocar o modelo pelas fotos reais (hero em 4:5, sobre em 300x358)
  heroPhoto: "/foto-modelo.svg",
  aboutPhoto: "/foto-modelo-2.svg",
  intro: [
    "Construo **produtos SaaS usados por milhares de usuários**, na web e no mobile.",
    "Hoje estou no [Grupo Awtech], depois de passar pelo [Grupo Glorium]. Trabalho principalmente com [React], [React Native], [TypeScript], [NestJS] e [Laravel], do frontend à infraestrutura com [Docker].",
  ],
  about: [
    "Sou o Pedro Henrique Alves Barbosa, **desenvolvedor fullstack** com mais de 2 anos de experiência em produtos SaaS web e mobile de alto volume.",
    "Me formei em **Ciência da Computação** pela UNIFAL-MG (2022 – 2026) e estou em Alfenas, MG.",
    "Tenho perfil **investigativo**: gosto de achar a causa raiz do problema e deixar a solução confiável em produção.",
    "Falo português (nativo) e inglês (intermediário).",
  ],
};

export const email = "pedroohalb@gmail.com";

export const networks = {
  github: { icon: Github, label: "GitHub", href: "https://github.com/pedrohalb" },
  linkedin: {
    icon: Linkedin,
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/pedro-henrique-alves-barbosa-3056aa26a/",
  },
};

export type Network = (typeof networks)[keyof typeof networks];
