import { Helmet } from "react-helmet-async";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Calendar, ArrowRight } from "lucide-react";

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

export default function NewsListPage() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/news")
      .then((r) => r.json())
      .then((d: NewsItem[]) => { setItems(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "#F0F4F8" }}>
      <Helmet>
        <title>Actualités | PixPlace</title>
        <meta name="description" content="Toutes les dernières actualités et annonces du serveur PixPlace." />
        <meta property="og:title" content="Actualités | PixPlace" />
        <meta property="og:description" content="Toutes les dernières actualités et annonces du serveur PixPlace." />
        <meta property="og:url" content="https://pixplace.net/news" />
        <meta property="og:image" content="https://pixplace.net/pixlogo.jpg" />
      </Helmet>
      <div className="max-w-5xl mx-auto px-4 pt-24 pb-14">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <Link href="/">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-gray-700 transition-colors mb-6 cursor-pointer">
              ← {lang === "en" ? "Back to home" : "Retour à l'accueil"}
            </span>
          </Link>
          <h1 className="text-4xl font-black text-gray-900 uppercase tracking-wide">
            {lang === "en" ? "News" : "Actualités"}
          </h1>
          {!loading && (
            <p className="text-gray-400 text-sm mt-2 font-medium">
              {items.length} {lang === "en" ? "article" : "article"}{items.length > 1 ? "s" : ""}
            </p>
          )}
        </motion.div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Empty */}
        {!loading && items.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-24 text-gray-400"
          >
            <span className="text-6xl mb-4">📰</span>
            <p className="font-semibold text-lg">
              {lang === "en" ? "No news yet" : "Aucune actualité pour l'instant"}
            </p>
          </motion.div>
        )}

        {/* Grid */}
        {!loading && items.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item, i) => {
              const title = lang === "en" && item.titleEn ? item.titleEn : item.titleFr;
              const excerpt = lang === "en" && item.contentEn ? item.contentEn : item.contentFr;
              const date = new Date(item.createdAt).toLocaleDateString(
                lang === "en" ? "en-US" : "fr-FR",
                { day: "numeric", month: "long", year: "numeric" }
              );

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.4 }}
                >
                  <Link href={`/news/${item.slug}`}>
                    <div className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer h-full flex flex-col"
                      style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}>
                      {/* Image */}
                      <div className="relative overflow-hidden" style={{ aspectRatio: "16/9" }}>
                        {item.imagePath ? (
                          <img
                            src={item.imagePath}
                            alt={title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center text-5xl"
                            style={{ background: "linear-gradient(135deg, #e2e8f0, #cbd5e1)" }}
                          >
                            📰
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-5 flex flex-col gap-3 flex-1">
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{date}</span>
                        </div>

                        <h2 className="font-black text-gray-900 text-base leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                          {title || "—"}
                        </h2>

                        {excerpt && (
                          <p className="text-sm text-gray-500 leading-relaxed line-clamp-3 flex-1">
                            {excerpt}
                          </p>
                        )}

                        <div className="flex items-center gap-1.5 text-xs font-bold text-primary mt-auto pt-1">
                          {lang === "en" ? "Read more" : "Lire la suite"}
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
