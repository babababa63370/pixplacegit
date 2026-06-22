import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Book, Search, FileText, Folder, ChevronDown, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

type ApiArticle = {
  id: number;
  slug: string;
  category: string;
  titleFr: string;
  titleEn: string;
  excerptFr: string;
  excerptEn: string;
  readTime: string;
  sortOrder: number;
  updatedAt: string;
};

type Category = {
  id: string;
  articles: ApiArticle[];
};

const categoryIcons: Record<string, React.ReactNode> = {
  survival: <Folder className="h-4 w-4" />,
  redstone: <Folder className="h-4 w-4" />,
  mods: <Folder className="h-4 w-4" />,
  rules: <Folder className="h-4 w-4" />,
};

const categoryColors: Record<string, string> = {
  survival: "text-green-500",
  redstone: "text-red-500",
  mods: "text-purple-500",
  rules: "text-amber-500",
};

function CategorySection({ category, lang, defaultOpen = false }: { category: Category; lang: string; defaultOpen?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className={categoryColors[category.id]}>{categoryIcons[category.id]}</span>
          <span className="font-semibold text-base">{t(`wiki.cat.${category.id}`)}</span>
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {category.articles.length} {t("wiki.articles")}
          </span>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border divide-y divide-border/60">
              {category.articles.map((article, i) => {
                const title = lang === "en" && article.titleEn ? article.titleEn : article.titleFr;
                const excerpt = lang === "en" && article.excerptEn ? article.excerptEn : article.excerptFr;
                return (
                  <motion.div
                    key={article.slug}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Link href={`/wiki/${article.slug}`}>
                      <div className="flex items-start gap-4 px-6 py-4 hover:bg-muted/30 transition-colors cursor-pointer group">
                        <div className={`mt-0.5 shrink-0 ${categoryColors[category.id]}`}>
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium group-hover:text-primary transition-colors truncate">{title}</p>
                          <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">{excerpt}</p>
                        </div>
                        <div className="shrink-0 flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {article.readTime}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function SidebarCategory({ category, lang }: { category: Category; lang: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-muted/50 transition-colors text-sm"
      >
        <span className={categoryColors[category.id]}>{categoryIcons[category.id]}</span>
        <span className="flex-1 text-left font-medium">{t(`wiki.cat.${category.id}`)}</span>
        <span className="text-xs text-muted-foreground">{category.articles.length}</span>
        <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="pb-1">
              {category.articles.map((article) => {
                const title = lang === "en" && article.titleEn ? article.titleEn : article.titleFr;
                return (
                  <Link key={article.slug} href={`/wiki/${article.slug}`}>
                    <div className="flex items-center gap-2 pl-9 pr-4 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer">
                      <FileText className="h-3 w-3 shrink-0" />
                      <span className="truncate">{title}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const CATEGORY_ORDER = ["survival", "redstone", "mods", "rules"];

export default function WikiPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const [search, setSearch] = useState("");
  const [allArticles, setAllArticles] = useState<ApiArticle[]>([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    fetch("/api/wiki/articles")
      .then((r) => r.ok ? r.json() : [])
      .then((d: ApiArticle[]) => { setAllArticles(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const categories: Category[] = CATEGORY_ORDER.map((id) => ({
    id,
    articles: allArticles
      .filter((a) => a.category === id)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  })).filter((c) => c.articles.length > 0);

  const filtered = search.trim()
    ? categories
        .map((cat) => ({
          ...cat,
          articles: cat.articles.filter((a) => {
            const title = lang === "en" ? a.titleEn : a.titleFr;
            const excerpt = lang === "en" ? a.excerptEn : a.excerptFr;
            const q = search.toLowerCase();
            return title.toLowerCase().includes(q) || excerpt.toLowerCase().includes(q);
          }),
        }))
        .filter((cat) => cat.articles.length > 0)
    : categories;

  const totalArticles = allArticles.length;

  return (
    <div className="flex flex-col lg:flex-row gap-8 max-w-6xl mx-auto w-full pt-28 pb-12 px-4">
      <Helmet>
        <title>Wiki | PixPlace</title>
        <meta name="description" content="Explore le wiki de PixPlace : guides de survie, redstone, mods et règles du serveur." />
        <meta property="og:title" content="Wiki | PixPlace" />
        <meta property="og:description" content="Explore le wiki de PixPlace : guides de survie, redstone, mods et règles du serveur." />
        <meta property="og:url" content="https://pixplace.net/wiki" />
        <meta property="og:image" content="https://pixplace.net/pixlogo.jpg" />
      </Helmet>
      {/* Sidebar */}
      <div className="w-full lg:w-60 shrink-0 space-y-4">
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="font-bold text-sm text-muted-foreground uppercase tracking-wider">{t("wiki.categories")}</h2>
          </div>
          <nav className="divide-y divide-border/60">
            {loading ? (
              <div className="px-4 py-3 space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-4 bg-muted rounded animate-pulse" />
                ))}
              </div>
            ) : (
              categories.map((cat) => <SidebarCategory key={cat.id} category={cat} lang={lang} />)
            )}
          </nav>
        </div>
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 text-sm text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground">{totalArticles} {t("wiki.total_articles")}</p>
          <p>{categories.length} {t("wiki.total_categories")}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Book className="h-6 w-6 text-primary" />
            <h1 className="text-2xl md:text-3xl font-bold">{t("wiki.title")}</h1>
          </div>
          <div className="relative flex-1 sm:w-52">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("wiki.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-muted/50 border-transparent focus-visible:border-primary rounded-xl"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-5">
                <div className="h-5 bg-muted rounded w-40 animate-pulse mb-3" />
                <div className="space-y-2">
                  {[1, 2].map((j) => <div key={j} className="h-4 bg-muted rounded animate-pulse" />)}
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Search className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>{t("wiki.no_results")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((category, i) => (
              <CategorySection key={category.id} category={category} lang={lang} defaultOpen={i === 0} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
