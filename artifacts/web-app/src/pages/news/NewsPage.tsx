import { Helmet } from "react-helmet-async";
import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Calendar } from "lucide-react";
import { motion } from "framer-motion";

type NewsItem = {
  id: number;
  slug: string;
  titleFr: string;
  titleEn: string;
  contentFr: string;
  contentEn: string;
  imagePath: string | null;
  published: boolean;
  createdAt: string;
};

export default function NewsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const [news, setNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/news/${slug}`)
      .then((r) => {
        if (!r.ok) { setNotFound(true); setLoading(false); return null; }
        return r.json() as Promise<NewsItem>;
      })
      .then((d) => { if (d) { setNews(d); setLoading(false); } })
      .catch(() => { setNotFound(true); setLoading(false); });
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || !news) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-2xl font-bold text-gray-700 mb-4">News introuvable</p>
        <Link href="/" className="text-primary font-semibold hover:underline">← Retour à l'accueil</Link>
      </div>
    );
  }

  const title = lang === "en" && news.titleEn ? news.titleEn : news.titleFr;
  const content = lang === "en" && news.contentEn ? news.contentEn : news.contentFr;
  const date = new Date(news.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "fr-FR", {
    day: "numeric", month: "long", year: "numeric",
  });

  return (
    <div className="min-h-screen" style={{ background: "#F0F4F8" }}>
      <Helmet>
        <title>{news ? `${lang === "en" ? news.titleEn || news.titleFr : news.titleFr} | PixPlace` : "Actualités | PixPlace"}</title>
        <meta name="description" content={news ? (lang === "en" ? news.contentEn || news.contentFr : news.contentFr).slice(0, 160) : ""} />
        <meta property="og:title" content={news ? `${lang === "en" ? news.titleEn || news.titleFr : news.titleFr} | PixPlace` : "Actualités | PixPlace"} />
        <meta property="og:url" content={`https://pixplace.net/news/${slug}`} />
        <meta property="og:image" content={news?.imagePath ? `https://pixplace.net${news.imagePath}` : "https://pixplace.net/pixlogo.jpg"} />
      </Helmet>
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link href="/">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors mb-8 cursor-pointer">
              <ArrowLeft className="h-4 w-4" />
              {lang === "en" ? "Back to home" : "Retour à l'accueil"}
            </span>
          </Link>

          <article className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
            {news.imagePath && (
              <div className="w-full" style={{ aspectRatio: "16/7" }}>
                <img
                  src={news.imagePath}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="px-4 sm:px-8 py-6 sm:py-10 space-y-6">
              <div className="flex items-center gap-2 text-xs text-gray-400 font-medium">
                <Calendar className="h-3.5 w-3.5" />
                <span>{date}</span>
              </div>

              <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight">
                {title}
              </h1>

              {content && (
                <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed whitespace-pre-wrap text-base">
                  {content}
                </div>
              )}
            </div>
          </article>
        </motion.div>
      </div>
    </div>
  );
}
