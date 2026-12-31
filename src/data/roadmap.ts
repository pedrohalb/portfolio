export interface Topic {
  n: number;
  nome: string;
  foco: string;
  material: string;
  url: string | null;
}

export interface Phase {
  fase: number;
  emoji: string;
  titulo: string;
  cor: string;
  descricao: string;
  topicos: Topic[];
}

// TODO(Pedro): preencher as URLs dos materiais. Com null, o link não aparece
export const roadmap: Phase[] = [
  {
    fase: 1,
    emoji: "🧠",
    titulo: "Sistemas, Performance, Cloud",
    cor: "#7FA8E0",
    descricao: "A base: performance, cloud com AWS e concorrência com Go.",
    topicos: [
      { n: 1, nome: "MIT: Performance Engineering", foco: "Ponto de partida do roadmap.", material: "MIT 6.172: Performance Engineering of Software Systems", url: null },
      { n: 2, nome: "AWS: Solutions Architect Associate", foco: "Depois de performance e fundamentos de sistemas.", material: "AWS Solutions Architect Associate: Full Course", url: null },
      { n: 3, nome: "Go", foco: "Concurrency, goroutines, channels, HTTP, testing e benchmarking.", material: "Melhores cursos gratuitos de Go", url: null },
    ],
  },
  {
    fase: 2,
    emoji: "🔐",
    titulo: "SaaS, Segurança e Produção",
    cor: "#FFB162",
    descricao: "Segurança em SaaS, autenticação, pagamentos, deploy e APIs para terceiros.",
    topicos: [
      { n: 4, nome: "OWASP: Can SaaS Ever Be Secure?", foco: "Introdução à segurança específica de SaaS.", material: "Can SaaS Ever Be Secure? (OWASP)", url: null },
      { n: 5, nome: "SaaS Security Capability Framework", foco: "Complementa a visão de segurança SaaS.", material: "SaaS Security Capability Framework (CSA)", url: null },
      { n: 6, nome: "Supabase", foco: "Auth, PostgreSQL, RLS, Storage e Realtime.", material: "Supabase Full Course (PedroTech)", url: null },
      { n: 7, nome: "Firebase", foco: "Auth, Firestore e Security Rules, comparando com Supabase.", material: "Firebase Auth Tutorial (Net Ninja)", url: null },
      { n: 8, nome: "Stripe + Firebase + Next.js", foco: "Pagamentos, subscriptions e integração com backend.", material: "Stripe & Firebase Tutorial (pixegami)", url: null },
      { n: 9, nome: "Vercel / Production Deployment", foco: "Deploy, environment variables, produção e CI/CD.", material: "Next.js Full Course: Production Deployment to Vercel", url: null },
      { n: 10, nome: "APIs / SDKs", foco: "Projetar APIs para serem consumidas por terceiros.", material: "Building HTTP API SDKs That Really Are a Kit (GOTO)", url: null },
      { n: 11, nome: "OpenAPI / Contract First", foco: "Complementa SDKs e specs.", material: "Contract First API Design with OpenAPI V3 (NDC)", url: null },
    ],
  },
  {
    fase: 3,
    emoji: "🤖",
    titulo: "IA, LLM, RAG",
    cor: "#9D91F5",
    descricao: "Apps com LLM, embeddings, busca e RAG pronto para produção.",
    topicos: [
      { n: 12, nome: "Building LLM-Powered Apps", foco: "Entrada na parte de IA.", material: "Building LLM-Powered Apps (Weights & Biases)", url: null },
      { n: 13, nome: "Production RAG + Vector Databases", foco: "Embeddings, indexing, retrieval, vector DB, hybrid search e observability.", material: "Production RAG with LangChain & Vector Databases", url: null },
      { n: 14, nome: "RAG: Best-Practice Stack", foco: "RAG de produção, reranking e avaliação.", material: "RAG: The 2025 Best-Practice Stack", url: null },
    ],
  },
  {
    fase: 4,
    emoji: "🔌",
    titulo: "Agents, MCP e Automação",
    cor: "#5FC492",
    descricao: "MCP, do conceito à prática, e automação com agents.",
    topicos: [
      { n: 15, nome: "MCP + Claude + VS Code", foco: "Entender MCP conceitualmente.", material: "Building the future of AI coding with MCP (Anthropic)", url: null },
      { n: 16, nome: "MCP: setup e implementação", foco: "Parte hands-on.", material: "How to Use Anthropic's Model Context Protocol", url: null },
      { n: 17, nome: "n8n + AI Agents", foco: "Juntar LLM, agents, APIs e automação.", material: "How to Build AI Agents with n8n (AI Foundations)", url: null },
    ],
  },
  {
    fase: 5,
    emoji: "🐹",
    titulo: "Go + Sistemas Distribuídos",
    cor: "#F0819D",
    descricao: "Retomar Go com o contexto das fases anteriores.",
    topicos: [
      { n: 18, nome: "Go: retomada", foco: "Voltar ao curso de Go, agora com muito mais contexto.", material: "Melhores cursos gratuitos de Go", url: null },
    ],
  },
];
