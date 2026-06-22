import { Helmet } from "react-helmet-async";
import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { motion } from "framer-motion";
import { ChevronLeft, Clock, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { renderMarkdown } from "@/utils/markdown";

type LegalPage = {
  id: number;
  slug: string;
  titleFr: string;
  titleEn: string;
  contentFr: string;
  contentEn: string;
  updatedAt: string;
};

function formatDate(iso: string, lang: string): string {
  try {
    return new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function LegalPage() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<LegalPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/legal/pages/${slug}`)
      .then((r) => {
        if (r.status === 404) { setNotFound(true); setLoading(false); return null; }
        return r.json() as Promise<LegalPage>;
      })
      .then((data) => {
        if (!data) return;
        setPage(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto w-full pt-28 pb-12 px-4">
        <div className="bg-card border border-border rounded-2xl p-8 md:p-10 shadow-sm space-y-4 animate-pulse">
          <div className="h-5 bg-muted rounded w-32" />
          <div className="h-10 bg-muted rounded w-2/3" />
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-4 bg-muted rounded" />)}
        </div>
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="max-w-2xl mx-auto pt-28 pb-12 px-4 text-center space-y-4">
        <h1 className="text-2xl font-bold">
          {lang === "en" ? "Page not found" : "Page introuvable"}
        </h1>
        <p className="text-muted-foreground">
          {lang === "en"
            ? "This legal page doesn't exist or has been removed."
            : "Cette page légale n'existe pas ou a été retirée."}
        </p>
        <Link href="/">
          <Button variant="ghost"><ChevronLeft className="h-4 w-4 mr-1" />
            {lang === "en" ? "Home" : "Accueil"}
          </Button>
        </Link>
      </div>
    );
  }

  const title = lang === "en" && page.titleEn ? page.titleEn : page.titleFr;
  const content = lang === "en" && page.contentEn ? page.contentEn : page.contentFr;
  const html = renderMarkdown(content);

  return (
    <div className="max-w-3xl mx-auto w-full pt-28 pb-16 px-4">
      <Helmet>
        <title>{page ? `${lang === "en" && page.titleEn ? page.titleEn : page.titleFr} | PixPlace` : "Mentions légales | PixPlace"}</title>
        <meta property="og:title" content={page ? `${lang === "en" && page.titleEn ? page.titleEn : page.titleFr} | PixPlace` : "Mentions légales | PixPlace"} />
        <meta property="og:url" content={`https://pixplace.net/legal/${slug}`} />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <Link href="/">
        <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ChevronLeft className="h-4 w-4" />
          {lang === "en" ? "Back to home" : "Retour à l'accueil"}
        </button>
      </Link>

      <motion.article
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-2xl p-8 md:p-12 shadow-sm"
      >
        <div className="flex items-center gap-2 mb-6 pb-6 border-b border-border">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground">
            <Shield className="h-3 w-3" />
            {lang === "en" ? "Legal information" : "Informations légales"}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground ml-auto">
            <Clock className="h-3.5 w-3.5" />
            {lang === "en" ? "Updated" : "Mis à jour le"} {formatDate(page.updatedAt, lang)}
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold mb-8 leading-tight">{title}</h1>

        {html ? (
          <div
            className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-primary"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <p className="text-muted-foreground italic">
            {lang === "en" ? "This page has no content yet." : "Cette page n'a pas encore de contenu."}
          </p>
        )}
      </motion.article>
    </div>
  );
}
