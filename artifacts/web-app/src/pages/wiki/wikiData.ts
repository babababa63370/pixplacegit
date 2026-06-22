export interface WikiArticle {
  slug: string;
  title: string;
  excerpt: string;
  updated: string;
  readTime: string;
}

export interface WikiCategory {
  id: string;
  icon: string;
  color: string;
  articles: WikiArticle[];
}

export const wikiCategories: WikiCategory[] = [
  {
    id: "survival",
    icon: "Pickaxe",
    color: "text-green-500",
    articles: [
      { slug: "debuter-sur-le-serveur", title: "Débuter sur le serveur", excerpt: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Tout ce qu'il faut savoir pour commencer.", updated: "Il y a 2 jours", readTime: "5 min" },
      { slug: "economie-et-shops", title: "Économie & Shops", excerpt: "Ut enim ad minim veniam, quis nostrud exercitation. Créez votre boutique et gagnez des pièces.", updated: "Il y a 1 semaine", readTime: "7 min" },
      { slug: "systeme-de-claims", title: "Système de claims", excerpt: "Duis aute irure dolor in reprehenderit. Protégez votre terrain contre les griefs.", updated: "Il y a 3 jours", readTime: "4 min" },
      { slug: "se-proteger-la-nuit", title: "Survivre la première nuit", excerpt: "Consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore.", updated: "Il y a 5 jours", readTime: "3 min" },
    ],
  },
  {
    id: "redstone",
    icon: "Zap",
    color: "text-red-500",
    articles: [
      { slug: "portes-logiques", title: "Portes logiques", excerpt: "Lorem ipsum dolor sit amet. Comprenez les circuits AND, OR et NOT en Redstone.", updated: "Il y a 4 jours", readTime: "8 min" },
      { slug: "pistons-avances", title: "Pistons avancés", excerpt: "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium.", updated: "Il y a 2 semaines", readTime: "6 min" },
      { slug: "automatisation-des-fermes", title: "Automatisation des fermes", excerpt: "Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit.", updated: "Il y a 1 semaine", readTime: "10 min" },
      { slug: "hoppers-et-entonnoirs", title: "Hoppers & Entonnoirs", excerpt: "Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis.", updated: "Il y a 3 jours", readTime: "5 min" },
    ],
  },
  {
    id: "mods",
    icon: "Package",
    color: "text-purple-500",
    articles: [
      { slug: "liste-des-plugins", title: "Liste des plugins", excerpt: "Lorem ipsum dolor sit amet consectetur. Tous les plugins installés sur le serveur.", updated: "Il y a 1 jour", readTime: "4 min" },
      { slug: "mcmmo-guide", title: "Guide McMMO", excerpt: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.", updated: "Il y a 6 jours", readTime: "12 min" },
      { slug: "jobs-et-metiers", title: "Jobs & Métiers", excerpt: "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui.", updated: "Il y a 2 jours", readTime: "7 min" },
      { slug: "auctions-et-ventes", title: "Auctions & Ventes", excerpt: "Sunt in culpa qui officia deserunt mollit anim id est laborum.", updated: "Il y a 4 jours", readTime: "5 min" },
    ],
  },
  {
    id: "rules",
    icon: "ScrollText",
    color: "text-amber-500",
    articles: [
      { slug: "reglement-general", title: "Règlement général", excerpt: "Lorem ipsum dolor sit amet. Lisez attentivement les règles avant de jouer.", updated: "Il y a 1 mois", readTime: "6 min" },
      { slug: "regles-du-chat", title: "Règles du chat", excerpt: "Consectetur adipiscing elit sed do eiusmod. Respectez la communauté.", updated: "Il y a 3 semaines", readTime: "3 min" },
      { slug: "anti-cheat-et-sanctions", title: "Anti-cheat & Sanctions", excerpt: "Ut enim ad minim veniam quis nostrud exercitation ullamco laboris.", updated: "Il y a 2 semaines", readTime: "4 min" },
      { slug: "politique-de-reset", title: "Politique de reset", excerpt: "Duis aute irure dolor in reprehenderit in voluptate velit esse.", updated: "Il y a 1 semaine", readTime: "3 min" },
    ],
  },
];

export function findArticle(slug: string): { article: WikiArticle; category: WikiCategory } | null {
  for (const category of wikiCategories) {
    const article = category.articles.find((a) => a.slug === slug);
    if (article) return { article, category };
  }
  return null;
}
