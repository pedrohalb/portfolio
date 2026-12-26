export interface Experience {
  /** Identifica o item na página e o planeta dele no fundo 3D */
  id: string;
  company: string;
  logo?: string;
  role: string;
  period: string;
  place?: string;
  bullets: string[];
  /** Largura e altura originais: reservam o espaço antes de a foto carregar */
  photos?: { src: string; alt: string; width: number; height: number }[];
}

/** Id do item na seção Jornada */
export const journeyId = (id: string) => `jornada-${id}`;

// Do mais recente para o mais antigo
// TODO(Pedro): fotos da Awtech e da Glorium, se quiser a faixa de fotos nelas também
export const experience: Experience[] = [
  {
    id: "awtech",
    company: "Grupo Awtech",
    logo: "/awtech.jpeg",
    role: "Desenvolvedor Fullstack",
    period: "JUN 2025 – ATUAL",
    place: "Alfenas, MG",
    bullets: [
      "Desenvolvi e mantive funcionalidades de um SaaS usado por milhares de usuários, com React, Vue.js e TypeScript no frontend.",
      "Desenvolvi e mantive dezenas de endpoints REST com Node.js (NestJS + Prisma) e PHP (Laravel), com dados em PostgreSQL, MySQL/MariaDB e Cassandra e cache em Redis.",
      "Integrei as APIs do Banco do Brasil, Santander e Bradesco para boletos, conciliação bancária e extrato: centenas de boletos processados por mês.",
      "Melhorei o desempenho das consultas do produto, otimizando SQL em tabelas com centenas de milhares de registros em MySQL e PostgreSQL.",
      "Levei funcionalidades do SaaS para o app mobile com React Native, Expo e TypeScript, para a mesma base de usuários.",
      "Publiquei mais de uma dezena de releases mensais com Docker, monitorando erros da web e do mobile com Sentry e validando cada uma após o deploy.",
      "Investiguei bugs em produção até a causa raiz, otimizei queries em MongoDB e gerenciei filas com RabbitMQ.",
    ],
  },
  {
    id: "glorium",
    company: "Grupo Glorium",
    logo: "/images.png",
    role: "Estagiário Fullstack",
    period: "OUT 2024 – MAR 2025",
    place: "Remoto",
    bullets: [
      "Desenvolvi uma plataforma web de gestão de editais jurídicos usada por centenas de usuários, com React e TypeScript.",
      "Integrei a WhatsApp Business API ao SaaS próprio de disparos e automações: milhares de mensagens enviadas por mês.",
      "Integrei a API do Asaas via REST para gerar centenas de boletos por mês.",
      "Configurei containers Docker, pipelines de CI/CD com GitHub Actions e servidores Linux/VPS via aaPanel.",
    ],
  },
  {
    id: "unifal",
    company: "UNIFAL-MG",
    role: "Bacharelado em Ciência da Computação",
    period: "2022 – 2026",
    place: "Alfenas, MG",
    bullets: ["Formado em Ciência da Computação pela Universidade Federal de Alfenas."],
    photos: [{ src: "/unifal.jpg", alt: "Prédio da UNIFAL-MG em Alfenas", width: 550, height: 366 }],
  },
];
