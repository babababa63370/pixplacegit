import { ReactNode, useEffect, useState } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import Navbar from "./Navbar";
import logoSrc from "@assets/PixPlace_1_1780413005580.webp";

type LegalLink = { id: number; slug: string; titleFr: string; titleEn: string };

export default function Layout({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const [legalLinks, setLegalLinks] = useState<LegalLink[]>([]);

  useEffect(() => {
    fetch("/api/legal/pages")
      .then((r) => r.ok ? r.json() : [])
      .then((d: LegalLink[]) => setLegalLinks(d))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <Navbar />
      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={logoSrc} alt="PixPlace" className="h-8 w-auto object-contain" />
            <span className="text-sm text-muted-foreground font-medium">
              PixPlace © {new Date().getFullYear()}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <a href="/wiki" className="hover:text-foreground transition-colors">Wiki</a>
            <a href="/vote" className="hover:text-foreground transition-colors">
              {lang === "en" ? "Vote" : "Voter"}
            </a>
            <a href="#" className="hover:text-foreground transition-colors">Discord</a>
            {legalLinks.length > 0 && (
              <span className="text-border select-none hidden sm:inline">|</span>
            )}
            {legalLinks.map((p) => {
              const title = lang === "en" && p.titleEn ? p.titleEn : p.titleFr;
              return (
                <Link key={p.id} href={`/legal/${p.slug}`}>
                  <span className="hover:text-foreground transition-colors cursor-pointer">{title}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-col items-end gap-1">
            <p className="text-xs text-muted-foreground">play.pixplace.net</p>
            <p className="text-xs text-muted-foreground/60">
              {lang === "en" ? "Not affiliated with Mojang" : "Non affilié à Mojang"}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
