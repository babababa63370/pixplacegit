import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "wouter";
import { motion } from "framer-motion";
import { ChevronLeft, Clock, FileText, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { renderMarkdown } from "@/utils/markdown";

type ApiArticle = {
  id: number;
  slug: string;
  category: string;
  titleFr: string;
  titleEn: string;
  excerptFr: string;
  excerptEn: string;
  contentFr: string;
  contentEn: string;
  readTime: string;
  updatedAt: string;
};

const categoryIcons: Record<string, React.ReactNode> = {
  survival: <Folder className="h-3.5 w-3.5" />,
  redstone: <Folder className="h-3.5 w-3.5" />,
  mods: <Folder className="h-3.5 w-3.5" />,
  rules: <Folder className="h-3.5 w-3.5" />,
};

const categoryColors: Record<string, string> = {
  survival: "bg-green-500/10 text-green-600 dark:text-green-400",
  redstone: "bg-red-500/10 text-red-600 dark:text-red-400",
  mods: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  rules: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 86400) return "Aujourd'hui";
    if (diff < 172800) return "Hier";
    if (diff < 604800) return `Il y a ${Math.floor(diff / 86400)} jours`;
    if (diff < 2592000) return `Il y a ${Math.floor(diff / 604800)} semaine${Math.floor(diff / 604800) > 1 ? "s" : ""}`;
    return `Il y a ${Math.floor(diff / 2592000)} mois`;
  } catch {
    return "—";
  }
}

export default function WikiArticlePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<ApiArticle | null>(null);
  const [related, setRelated] = useState<ApiArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    let fetched: ApiArticle | null = null;

    fetch(`/api/wiki/articles/${slug}`)
      .then((r) => {
        if (r.status === 404) { setNotFound(true); setLoading(false); return null; }
        return r.json() as Promise<ApiArticle>;
      })
      .then((data) => {
        if (!data) return null;
        fetched = data;
        setArticle(data);
        const t = lang === "en" && data.titleEn ? data.titleEn : data.titleFr;
        document.title = `${t} | Wiki | PixPlace`;
        return fetch("/api/wiki/articles");
      })
      .then((r) => (r as Response | null)?.ok ? (r as Response).json() : [])
      .then((all: ApiArticle[]) => {
        if (fetched && all.length) {
          setRelated(all.filter((a) => a.category === fetched!.category && a.slug !== slug).slice(0, 3));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  const title = article ? (lang === "en" && article.titleEn ? article.titleEn : article.titleFr) : "";
  const excerpt = article ? (lang === "en" && article.excerptEn ? article.excerptEn : article.excerptFr) : "";
  const content = article ? (lang === "en" && article.contentEn ? article.contentEn : article.contentFr) : "";
  const html = renderMarkdown(content);

  if (loading) {
    return (
      <div className="flex flex-col lg:flex-row gap-8 max-w-6xl mx-auto w-full pt-28 pb-12 px-4">
        <div className="flex-1 space-y-6">
          <div className="bg-card border border-border rounded-2xl p-8 md:p-10 shadow-sm space-y-4 animate-pulse">
            <div className="h-5 bg-muted rounded w-32" />
            <div className="h-10 bg-muted rounded w-2/3" />
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => <div key={i} className="h-4 bg-muted rounded" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !article) {
    return (
      <div className="max-w-2xl mx-auto pt-28 pb-12 px-4 text-center space-y-4">
        <h1 className="text-2xl font-bold">Article introuvable</h1>
        <p className="text-muted-foreground">Cet article n'existe pas ou a été supprimé.</p>
        <Link href="/wiki">
          <Button variant="ghost">
            <ChevronLeft className="h-4 w-4 mr-1" /> Retour au Wiki
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 max-w-6xl mx-auto w-full pt-28 pb-12 px-4">
      <Helmet>
        <title>{article ? `${lang === "en" ? article.titleEn || article.titleFr : article.titleFr} | Wiki PixPlace` : "Wiki | PixPlace"}</title>
        <meta name="description" content={article ? (lang === "en" ? article.excerptEn || article.excerptFr : article.excerptFr) : "Wiki PixPlace"} />
        <meta property="og:title" content={article ? `${lang === "en" ? article.titleEn || article.titleFr : article.titleFr} | Wiki PixPlace` : "Wiki | PixPlace"} />
        <meta property="og:url" content={`https://pixplace.net/wiki/${slug}`} />
        <meta property="og:image" content="https://pixplace.net/pixlogo.jpg" />
      </Helmet>
      {/* Main Article */}
      <div className="flex-1 space-y-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/wiki">
            <button className="hover:text-foreground transition-colors">{t("wiki.title")}</button>
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">{t(`wiki.cat.${article.category}`)}</span>
        </div>

        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl p-8 md:p-10 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-3 mb-6 pb-6 border-b border-border">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${categoryColors[article.category]}`}>
              {categoryIcons[article.category]}
              {t(`wiki.cat.${article.category}`)}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {formatDate(article.updatedAt)}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              {article.readTime} {t("wiki.read")}
            </span>
          </div>

          <h1 className="text-2xl md:text-4xl font-bold mb-6 leading-tight">{title}</h1>

          <div className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-primary">
            {excerpt && (
              <p className="lead text-lg text-muted-foreground mb-8 not-prose">{excerpt}</p>
            )}
            {html ? (
              <div dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
              <p className="text-muted-foreground italic">Cet article n'a pas encore de contenu.</p>
            )}
          </div>
        </motion.article>

        <Link href="/wiki">
          <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
            <ChevronLeft className="h-4 w-4 mr-1" />
            {t("wiki.back")}
          </Button>
        </Link>
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-60 shrink-0 space-y-4">
        {related.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
            <h3 className="font-semibold text-sm mb-3">{t("wiki.related")}</h3>
            <div className="space-y-1">
              {related.map((a) => {
                const rTitle = lang === "en" && a.titleEn ? a.titleEn : a.titleFr;
                return (
                  <Link key={a.slug} href={`/wiki/${a.slug}`}>
                    <div className="flex items-start gap-2 px-2 py-2 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer group">
                      <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                      <span className="text-sm group-hover:text-primary transition-colors line-clamp-2">{rTitle}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
          <h3 className="font-semibold text-sm mb-3">{t("wiki.categories")}</h3>
          <div className="space-y-1">
            {(["survival", "redstone", "mods", "rules"] as const).map((catId) => (
              <Link key={catId} href="/wiki">
                <div className="flex items-center gap-2 px-2 py-2 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                  <span className={categoryColors[catId].split(" ")[1]}>{categoryIcons[catId]}</span>
                  {t(`wiki.cat.${catId}`)}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
