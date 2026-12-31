export interface Project {
  title: string;
  description: string;
  tags: string[];
  github: string;
  live?: string;
  image: string;
  /** Card maior, na primeira linha */
  featured?: boolean;
}

export const projects: Project[] = [
  {
    title: "Bela Pedra",
    description: "Sistema de gestão de marmoraria em produção: dashboard com KPIs, clientes, materiais, estoque e pedidos. Roda em VPS com nginx e CI/CD.",
    tags: ["React", "TypeScript", "Tailwind CSS", "shadcn/ui", "Node.js", "Prisma", "PostgreSQL", "Docker"],
    github: "https://github.com/pedrohalb/bela-pedra-front",
    live: "https://app.marmorariabelapedra.tech/login",
    image: "/belapedra.png",
    featured: true,
  },
  {
    title: "NutriGo",
    description: "App mobile gamificado de educação nutricional, meu TCC. Lições geradas por IA (Claude), com filas BullMQ e Redis.",
    tags: ["React Native", "Expo", "TypeScript", "Node.js", "Express", "PostgreSQL", "Prisma", "BullMQ", "Redis"],
    github: "https://github.com/pedrohalb/nutrigo",
    image: "/nutrigo.png",
    featured: true,
  },
  {
    title: "COAP",
    description: "Site da COAP INFOTECH para venda e manutenção de notebooks seminovos, com foco em transparência e contato fácil.",
    tags: ["JavaScript", "React"],
    github: "https://github.com/pedrohalb/COAP",
    live: "https://www.coapinfotech.com.br",
    image: "/1 (3).png",
  },
  {
    title: "Elasticsearch",
    description: "Busca e indexação de dados explorando as funcionalidades do Elasticsearch.",
    tags: ["JavaScript", "Elasticsearch", "Search"],
    github: "https://github.com/pedrohalb/elasticsearch",
    live: "https://elastic-front.vercel.app",
    image: "/1 (2).jpeg",
  },
  {
    title: "Artificial Intelligence",
    description: "Modelos de IA supervisionada para identificar câncer de mama e avaliar aprovação de crédito.",
    tags: ["Python", "Jupyter", "Machine Learning"],
    github: "https://github.com/pedrohalb/artificial-intelligence",
    image: "/1 (1).png",
  },
];
