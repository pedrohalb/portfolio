// Ícone e cor de cada tecnologia ou empresa citada no site

const devicon = (slug: string) => `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${slug}.svg`;

export interface Brand {
  icon: string;
  /** Cor do nome quando aparece no meio do texto, já legível no fundo escuro */
  color?: string;
  /** Ícone preto no original: inverte para aparecer no fundo escuro */
  invert?: boolean;
}

export const brands: Record<string, Brand> = {
  // Empresas
  "Grupo Awtech": { icon: "/awtech.jpeg", color: "#6fa8dc" },
  "Grupo Glorium": { icon: "/images.png", color: "#d9d4c7" },

  // Backend
  "Node.js": { icon: devicon("nodejs/nodejs-original"), color: "#7fc46b" },
  NestJS: { icon: devicon("nestjs/nestjs-original"), color: "#ff5c7c" },
  TypeScript: { icon: devicon("typescript/typescript-original"), color: "#5c9fe6" },
  JavaScript: { icon: devicon("javascript/javascript-original") },
  PHP: { icon: devicon("php/php-original") },
  Laravel: { icon: devicon("laravel/laravel-original"), color: "#ff6a5e" },
  Express: { icon: devicon("express/express-original"), invert: true },
  Fastify: { icon: devicon("fastify/fastify-original"), invert: true },
  Prisma: { icon: devicon("prisma/prisma-original"), invert: true },
  RabbitMQ: { icon: devicon("rabbitmq/rabbitmq-original") },
  Java: { icon: devicon("java/java-original") },
  Python: { icon: devicon("python/python-original") },
  "API REST": { icon: devicon("swagger/swagger-original") },

  // Frontend e mobile
  React: { icon: devicon("react/react-original"), color: "#61dafb" },
  "React Native": { icon: devicon("reactnative/reactnative-original"), color: "#61dafb" },
  Expo: { icon: devicon("expo/expo-original"), invert: true },
  "Vue.js": { icon: devicon("vuejs/vuejs-original") },
  "Tailwind CSS": { icon: devicon("tailwindcss/tailwindcss-original") },
  Vite: { icon: devicon("vitejs/vitejs-original") },
  HTML: { icon: devicon("html5/html5-original") },
  CSS: { icon: devicon("css3/css3-original") },
  Bootstrap: { icon: devicon("bootstrap/bootstrap-original") },

  // Bancos
  PostgreSQL: { icon: devicon("postgresql/postgresql-original") },
  MySQL: { icon: devicon("mysql/mysql-original") },
  MariaDB: { icon: devicon("mariadb/mariadb-original"), invert: true },
  MongoDB: { icon: devicon("mongodb/mongodb-original") },
  Cassandra: { icon: devicon("cassandra/cassandra-original") },
  Redis: { icon: devicon("redis/redis-original") },

  // Infra
  Docker: { icon: devicon("docker/docker-original"), color: "#4db2f5" },
  Kubernetes: { icon: devicon("kubernetes/kubernetes-plain") },
  "GitHub Actions": { icon: devicon("githubactions/githubactions-original") },
  // A versão "original" tem 194 KB; esta tem 3 KB
  Linux: { icon: devicon("linux/linux-plain"), invert: true },
  nginx: { icon: devicon("nginx/nginx-original") },
  Sentry: { icon: devicon("sentry/sentry-original"), invert: true },
  Git: { icon: devicon("git/git-original") },
  GitHub: { icon: devicon("github/github-original"), invert: true },
};
