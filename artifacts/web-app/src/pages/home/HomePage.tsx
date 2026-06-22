import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Copy, Check, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { usePlayModal } from "@/components/PlayModalContext";
import logoSrc from "@assets/PixPlace_1_1780413005580.webp";
import PixelBorder from "@/components/ui/PixelBorder";
import wumpusSrc from "@assets/imagediscord_1782047264867.webp";
import bookSrc from "@assets/spray_1782047264871.webp";

/* ─── Floating pixel blocks (CSS-only, compositor-threaded) ── */
const BLOCK_COLORS = [
  "#ff6b6b","#ffd93d","#6bcb77","#4d96ff","#c77dff",
  "#f96e46","#48cae4","#9ef01a","#ff9f1c","#2ec4b6",
  "#e71d36","#a8dadc","#ff99c8","#fcf6bd","#d0f4de",
];

function FloatingBlocks() {
  const blocks = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      color: BLOCK_COLORS[i % BLOCK_COLORS.length],
      size: 10 + (i * 6 % 18),
      left: (i * 43 % 94) + 2,
      delay: -((i * 1.27 * 10 % 110) / 10), // negative = start mid-cycle
      duration: 9 + (i * 1.61 % 9),
      rotate: (i % 2 === 0 ? 1 : -1) * (18 + (i * 13 % 45)),
    })), []);

  const css = blocks.map((b) => `
    @keyframes float-${b.id} {
      0%   { opacity: 0; transform: translateY(0) rotate(0deg); }
      8%   { opacity: 0.5; }
      90%  { opacity: 0.5; }
      100% { opacity: 0; transform: translateY(-860px) rotate(${b.rotate}deg); }
    }
  `).join("");

  return (
    <>
      <style>{css}</style>
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {blocks.map((b) => (
          <div
            key={b.id}
            style={{
              position: "absolute",
              width: b.size,
              height: b.size,
              left: `${b.left}%`,
              bottom: -24,
              background: b.color,
              borderRadius: 3,
              boxShadow: `inset 0 -3px 0 rgba(0,0,0,0.18), inset 3px 0 0 rgba(255,255,255,0.22)`,
              willChange: "transform, opacity",
              animationName: `float-${b.id}`,
              animationDuration: `${b.duration}s`,
              animationDelay: `${b.delay}s`,
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
            } as React.CSSProperties}
          />
        ))}
      </div>
    </>
  );
}

/* ─── News Section ───────────────────────────────────────── */
type NewsItem = { id: number; slug: string; titleFr: string; titleEn: string; contentFr: string; contentEn: string; imagePath: string | null; createdAt: string };

const CAROUSEL_THRESHOLD = 6;

function NewsCard({ item, lang, size = "sm" }: { item: NewsItem; lang: string; size?: "sm" | "lg" }) {
  const title = lang === "en" && item.titleEn ? item.titleEn : item.titleFr;
  const excerpt = lang === "en" && item.contentEn ? item.contentEn : item.contentFr;
  const date = new Date(item.createdAt).toLocaleDateString(
    lang === "en" ? "en-US" : "fr-FR",
    { day: "numeric", month: size === "lg" ? "long" : "short", year: size === "lg" ? "numeric" : undefined }
  );

  if (size === "lg") {
    return (
      <Link href={`/news/${item.slug}`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="group relative w-full rounded-3xl overflow-hidden cursor-pointer shadow-lg hover:shadow-xl transition-shadow duration-300"
          style={{ height: "clamp(200px, 40vw, 320px)" }}
        >
          {item.imagePath ? (
            <img src={item.imagePath} alt={title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-7xl"
              style={{ background: "linear-gradient(135deg, #cbd5e1, #94a3b8)" }}>📰</div>
          )}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.35) 45%, transparent 75%)" }} />
          <div className="absolute inset-0 ring-2 ring-inset ring-white/0 group-hover:ring-white/20 rounded-3xl transition-all duration-300" />
          <div className="relative z-10 flex flex-col justify-end h-full p-7 gap-2">
            <span className="inline-flex items-center gap-1.5 text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block" />
              {lang === "en" ? "Latest" : "À la une"} · {date}
            </span>
            <h2 className="text-white font-black text-xl md:text-2xl leading-snug line-clamp-2"
              style={{ textShadow: "0 2px 12px rgba(0,0,0,0.5)" }}>
              {title || "—"}
            </h2>
            {excerpt && (
              <p className="text-white/70 text-sm leading-relaxed line-clamp-2 max-w-2xl">{excerpt}</p>
            )}
            <div className="flex items-center gap-1.5 text-sm font-bold mt-1"
              style={{ color: "#8AE414" }}>
              {lang === "en" ? "Read more" : "Lire la suite"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        </motion.div>
      </Link>
    );
  }

  return (
    <Link href={`/news/${item.slug}`} className="block w-full h-full">
      <div className="group relative overflow-hidden rounded-2xl cursor-pointer w-full h-full"
        style={{ background: "#e2e8f0" }}>
        {item.imagePath ? (
          <img src={item.imagePath} alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl"
            style={{ background: "linear-gradient(135deg, #cbd5e1, #94a3b8)" }}>📰</div>
        )}
        <div className="absolute inset-0 flex flex-col justify-end p-4"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.1) 55%, transparent 100%)" }}>
          <p className="text-white font-bold text-sm leading-snug line-clamp-2">{title || "News"}</p>
          <p className="text-white/60 text-xs mt-1 font-medium">{date}</p>
        </div>
        <div className="absolute inset-0 ring-2 ring-inset ring-white/0 group-hover:ring-white/30 rounded-2xl transition-all" />
      </div>
    </Link>
  );
}

function NewsCarousel() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  /* ── auto-scroll refs ── */
  const trackRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const posRef = useRef(0);
  const pausedRef = useRef(false);
  const velRef = useRef(0); // extra velocity from arrow clicks (decays each frame)

  useEffect(() => {
    fetch("/api/news")
      .then((r) => r.json())
      .then((d: unknown) => { setItems(Array.isArray(d) ? (d as NewsItem[]) : []); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, []);

  const useScrollMode = items.length >= CAROUSEL_THRESHOLD;
  const featured = items[0] ?? null;
  const rest = items.slice(1);

  /* ── RAF scroll (only in carousel mode) ── */
  useEffect(() => {
    if (!useScrollMode) return;
    const track = trackRef.current;
    if (!track || rest.length === 0) return;

    posRef.current = 0;
    const SPEED = 0.55;
    let lastTime = 0;

    function step(ts: number) {
      if (!track) return;
      const dt = lastTime ? Math.min(ts - lastTime, 50) : 0;
      lastTime = ts;

      // Decay the arrow-click impulse smoothly (exponential ease-out)
      velRef.current *= Math.pow(0.88, dt / 16);
      if (Math.abs(velRef.current) < 0.01) velRef.current = 0;

      const autoAdv = pausedRef.current ? 0 : SPEED * (dt / 16);
      posRef.current += autoAdv + velRef.current * (dt / 16);

      // Infinite loop reset
      const half = track.scrollWidth / 2;
      if (posRef.current >= half) posRef.current -= half;
      if (posRef.current < 0) posRef.current += half;

      track.style.transform = `translateX(-${posRef.current}px)`;
      animRef.current = requestAnimationFrame(step);
    }
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [useScrollMode, rest.length]);

  function nudge(dir: -1 | 1) {
    velRef.current += dir * 18; // impulse — decays smoothly in RAF
  }

  if (!loaded || items.length === 0) return null;

  const CARD_W = 260;
  const CARD_H = 180;

  return (
    <section className="w-full py-10 pb-14" style={{ background: "#F0F4F8" }}>
      <div className="max-w-6xl mx-auto px-4">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-gray-800 uppercase tracking-wider">
            {lang === "en" ? "Latest News" : "Actualités"}
          </h2>
          <Link href="/news" className="flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary/80 transition-colors">
            {lang === "en" ? "All news" : "Toutes les news"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Featured card */}
        {featured && <NewsCard item={featured} lang={lang} size="lg" />}

        {/* Rest — static grid (< threshold) */}
        {!useScrollMode && rest.length > 0 && (
          <div className={`mt-4 grid gap-4 ${
            rest.length === 1 ? "grid-cols-1 max-w-sm" :
            rest.length === 2 ? "grid-cols-1 sm:grid-cols-2" :
            rest.length === 3 ? "grid-cols-1 sm:grid-cols-3" :
            "grid-cols-2 sm:grid-cols-4"
          }`}>
            {rest.map((item) => (
              <motion.div key={item.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.35 }}
                style={{ height: CARD_H }}>
                <NewsCard item={item} lang={lang} size="sm" />
              </motion.div>
            ))}
          </div>
        )}

        {/* Rest — carousel with arrows (≥ threshold) */}
        {useScrollMode && rest.length > 0 && (
          <div className="mt-4 relative">
            <div className="overflow-hidden rounded-2xl"
              onMouseEnter={() => { pausedRef.current = true; }}
              onMouseLeave={() => { pausedRef.current = false; }}
            >
              <div ref={trackRef} className="flex gap-4 w-max will-change-transform">
                {[...rest, ...rest].map((item, i) => (
                  <div key={`${item.id}-${i}`} style={{ width: CARD_W, height: CARD_H, flexShrink: 0 }}>
                    <NewsCard item={item} lang={lang} size="sm" />
                  </div>
                ))}
              </div>
            </div>

            {/* Edge fades */}
            <div className="absolute inset-y-0 left-0 w-16 pointer-events-none rounded-l-2xl"
              style={{ background: "linear-gradient(to right, #F0F4F8, transparent)" }} />
            <div className="absolute inset-y-0 right-0 w-16 pointer-events-none rounded-r-2xl"
              style={{ background: "linear-gradient(to left, #F0F4F8, transparent)" }} />

            {/* Arrow buttons — outside the pause zone so hovering them doesn't stop the scroll */}
            <button
              onClick={() => nudge(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-9 h-9 rounded-full shadow-lg transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(255,255,255,0.95)", border: "1.5px solid #e2e8f0" }}
            >
              <ChevronLeft className="h-5 w-5 text-gray-700" />
            </button>
            <button
              onClick={() => nudge(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-9 h-9 rounded-full shadow-lg transition-all hover:scale-110 active:scale-95"
              style={{ background: "rgba(255,255,255,0.95)", border: "1.5px solid #e2e8f0" }}
            >
              <ChevronRight className="h-5 w-5 text-gray-700" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Simple Card (lift + gradient border) ──────────────── */
function SimpleCard({
  children, shadowColor = "rgba(0,0,0,0.35)",
  borderBg = "linear-gradient(to bottom, #75e8ff 0%, #ffffff 20%, transparent 50%)",
  className = "", onClick,
}: {
  children: React.ReactNode; shadowColor?: string; borderBg?: string; className?: string; onClick?: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`relative h-full w-full select-none ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setPressed(false); }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => { setPressed(false); onClick?.(); }}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => { setPressed(false); onClick?.(); }}
    >
      {/* Border ring wrapper : gradient en fond, padding crée l'anneau */}
      <div
        style={{
          height: "100%",
          borderRadius: "0.88rem",
          padding: "2px",
          background: borderBg,
          transform: `translateY(${pressed ? 2 : hovered ? -6 : 0}px)`,
          transition: "transform 0.15s ease, box-shadow 0.15s ease",
          boxShadow: pressed
            ? `0 2px 8px ${shadowColor}`
            : hovered ? `0 12px 28px ${shadowColor}` : `0 6px 16px ${shadowColor}`,
          boxSizing: "border-box",
        }}
      >
        <div style={{ borderRadius: "calc(0.88rem - 2px)", overflow: "hidden", height: "100%" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ─── Card 3D lift ──────────────────────────────────────── */
function Card3D({
  children, shadowColor = "rgba(0,0,0,0.35)", borderGlow = "rgba(255,255,255,0.5)", className = "", onClick,
}: {
  children: React.ReactNode; shadowColor?: string; borderGlow?: string; className?: string; onClick?: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`relative h-full w-full select-none ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setPressed(false); }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => { setPressed(false); onClick?.(); }}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => { setPressed(false); onClick?.(); }}
    >
      {/* Gloss border — dégradé depuis la couleur claire du widget */}
      <div
        className="h-full w-full"
        style={{
          padding: "2px",
          borderRadius: "0.85rem",
          background: `conic-gradient(from var(--bangle) at 50% 50%, ${shadowColor} 0%, ${borderGlow} 28%, ${borderGlow} 38%, ${shadowColor} 58%, ${shadowColor} 100%)`,
          animation: "spin-border 6s linear infinite",
          transform: `translateY(${pressed ? 2 : hovered ? -6 : 0}px)`,
          transition: "transform 0.15s ease, box-shadow 0.15s ease",
          boxShadow: pressed
            ? `0 2px 8px ${shadowColor}`
            : hovered ? `0 12px 28px ${shadowColor}` : `0 6px 16px ${shadowColor}`,
        }}
      >
        <div className="h-full w-full rounded-xl overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}

/* ─── Play Card (lift effect + gradient border) ─────────── */
function PlayCard({ children }: { children: React.ReactNode }) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="relative h-full w-full select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setPressed(false); }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
    >
      <div
        className="h-full w-full"
        style={{
          padding: "6px",
          borderRadius: "0.85rem",
          background: "linear-gradient(to bottom, #8AE414, #228815)",
          transform: `translateY(${pressed ? 2 : hovered ? -6 : 0}px)`,
          transition: "transform 0.15s ease, box-shadow 0.15s ease",
          boxShadow: pressed
            ? "0 2px 8px rgba(34,136,21,0.4)"
            : hovered
            ? "0 12px 28px rgba(34,136,21,0.5)"
            : "0 6px 16px rgba(34,136,21,0.35)",
        }}
      >
        <div style={{ borderRadius: "0.55rem", overflow: "hidden", height: "100%" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ─── Play Now ─────────────────────────────────────────── */
type McStatus = { online: boolean; players: number | null; max: number | null };

function PlayWidget() {
  const { t } = useTranslation();
  const { openPlayModal } = usePlayModal();
  const [sparks, setSparks] = useState(false);
  const [mcStatus, setMcStatus] = useState<McStatus | null>(null);

  useEffect(() => {
    fetch("/api/minecraft/status")
      .then((r) => r.json())
      .then((d: McStatus) => setMcStatus(d))
      .catch(() => setMcStatus({ online: false, players: null, max: null }));
  }, []);

  const playersLabel = (() => {
    if (mcStatus === null) return "…";
    if (!mcStatus.online) return t("home.play.offline", "Serveur éteint");
    if (mcStatus.players !== null && mcStatus.max !== null)
      return `${mcStatus.players}/${mcStatus.max} ${t("home.play.playersOnline", "joueurs en ligne")}`;
    return t("home.play.offline", "Serveur éteint");
  })();

  return (
    <div
      onClick={() => { setSparks(true); openPlayModal(); }}
      className="relative h-full w-full flex flex-col justify-center overflow-hidden cursor-pointer"
      style={{ background: "linear-gradient(to bottom, #8AE414, #68C212)" }}
    >
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "linear-gradient(160deg, rgba(255,255,255,0.18) 0%, transparent 50%)" }} />
      {sparks && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 rounded-full bg-yellow-300"
              style={{ left: "50%", top: "50%" }}
              initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
              animate={{ scale: [0, 1, 0], x: Math.cos((i / 6) * Math.PI * 2) * 36, y: Math.sin((i / 6) * Math.PI * 2) * 36, opacity: [1, 1, 0] }}
              transition={{ duration: 0.5, onComplete: i === 5 ? () => setSparks(false) : undefined }}
            />
          ))}
        </div>
      )}
      <div className="relative z-10 w-full px-4 py-4 flex flex-col items-center text-center gap-1">
        <p className="font-black uppercase tracking-wider"
          style={{ fontSize: "clamp(1.4rem, 3.5vw, 2rem)", color: "#228815", textShadow: "0 1px 2px rgba(0,0,0,0.15)" }}>
          {t("home.play.title")}
        </p>
        <p className="text-xs font-semibold" style={{ color: "#228815" }}>{playersLabel}</p>
        <p className="text-xs font-medium" style={{ color: "#228815", opacity: 0.75 }}>play.pixplace.net</p>
      </div>
    </div>
  );
}

/* ─── Discord ───────────────────────────────────────────── */
function DiscordWidget() {
  const [online, setOnline] = useState<number | null>(null);
  useEffect(() => {
    fetch("/api/discord/stats").then((r) => r.json()).then((d: { online: number | null }) => setOnline(d.online)).catch(() => {});
  }, []);
  return (
    <a href="https://discord.gg/jzahCy8upd" target="_blank" rel="noopener noreferrer"
      className="relative h-full w-full flex flex-col justify-end overflow-hidden"
      style={{ background: "linear-gradient(160deg, #5865F2 0%, #4752C4 60%, #3C45A5 100%)" }}>
      <img src={wumpusSrc} alt="Wumpus"
        className="absolute inset-0 w-full h-full object-contain object-center pointer-events-none"
        style={{ filter: "drop-shadow(0 6px 20px rgba(0,0,0,0.4))", padding: "4px 4px 80px" }} />
      <div className="relative z-10 w-full px-4 pb-4 flex flex-col items-center"
        style={{ background: "linear-gradient(0deg, rgba(60,69,165,0.85) 0%, transparent 100%)" }}>
        <p className="text-white font-black uppercase leading-none tracking-wider"
          style={{ fontSize: "clamp(1rem, 2.5vw, 1.35rem)", textShadow: "0 2px 0 rgba(0,0,0,0.35), 0 4px 12px rgba(0,0,0,0.3)" }}>
          Discord
        </p>
        <p className="text-white/70 text-xs mt-0.5 font-medium">Rejoins la communauté</p>
        {online !== null && (
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-white font-bold"
              style={{ fontSize: "clamp(0.7rem, 1.5vw, 0.85rem)", textShadow: "0 1px 4px rgba(0,0,0,0.4)" }}>
              {online.toLocaleString()} en ligne
            </span>
          </div>
        )}
      </div>
    </a>
  );
}

/* ─── Join (logo with easter egg) ──────────────────────── */
function JoinWidget() {
  const [clicks, setClicks] = useState(0);
  const [shaking, setShaking] = useState(false);

  function handleClick() {
    const next = clicks + 1;
    setClicks(next);
    if (next >= 5) {
      setShaking(true);
      setTimeout(() => { setShaking(false); setClicks(0); }, 700);
    }
    document.getElementById("presentation")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div onClick={handleClick}
      className="relative h-full w-full flex flex-col items-center justify-center overflow-hidden px-4 cursor-pointer"
      style={{ background: "linear-gradient(160deg, #FFD700 0%, #F59E0B 55%, #D97706 100%)" }}>
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.25) 0%, transparent 55%)" }} />
      <motion.img
        src={logoSrc} alt="PixPlace" draggable={false}
        className="relative z-10 w-36 md:w-52 object-contain select-none"
        style={{ filter: "drop-shadow(0 8px 28px rgba(0,0,0,0.3))" }}
        animate={shaking ? { rotate: [-6, 6, -5, 5, -3, 3, 0], scale: [1, 1.08, 1.08, 1] } : {}}
        transition={{ duration: 0.5 }}
        whileHover={{ scale: 1.04 }}
      />
      {clicks >= 3 && clicks < 5 && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs font-bold text-amber-900 bg-yellow-200/90 px-3 py-1 rounded-full whitespace-nowrap">
          encore {5 - clicks}× 👀
        </motion.div>
      )}
      {shaking && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-5xl">🎊</span>
        </div>
      )}
    </div>
  );
}

/* ─── Wiki ─────────────────────────────────────────────── */
function WikiWidget() {
  const { t } = useTranslation();
  return (
    <div className="relative h-full w-full overflow-hidden cursor-pointer"
      style={{ background: "linear-gradient(145deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)" }}>

      {/* ── Mobile layout : titre haut / image / bouton bas ── */}
      <div className="flex md:hidden flex-col items-center justify-between h-full px-3 pt-3 pb-3">
        <h3 className="text-white font-black uppercase tracking-widest text-sm text-center"
          style={{ textShadow: "0 2px 0 rgba(0,0,0,0.35)" }}>
          {t("home.wiki.widget.title_long")}
        </h3>
        <img src={bookSrc} alt="Wiki"
          className="flex-1 min-h-0 w-full object-contain pointer-events-none py-1"
          style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.35))" }} />
        <span className="inline-flex items-center gap-1.5 text-xs bg-white text-blue-600 font-bold px-3 py-1.5 rounded-lg shrink-0"
          style={{ boxShadow: "0 3px 0 rgba(0,0,0,0.15)" }}>
          {t("home.wiki.widget.explore")}
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
        </span>
      </div>

      {/* ── Desktop layout : image gauche / texte droite ── */}
      <div className="hidden md:flex flex-row items-stretch h-full">
        <div className="flex-shrink-0 flex items-end justify-center"
          style={{ width: "42%", padding: "8px 0 8px 8px" }}>
          <img src={bookSrc} alt="Wiki"
            className="h-full w-full object-contain object-bottom pointer-events-none"
            style={{ filter: "drop-shadow(0 6px 20px rgba(0,0,0,0.35))", maxHeight: "100%" }} />
        </div>
        <div className="flex flex-col justify-center flex-1 px-4 py-4"
          style={{ background: "linear-gradient(270deg, rgba(29,78,216,0.7) 0%, transparent 100%)" }}>
          <h3 className="text-white font-black uppercase leading-none tracking-wider"
            style={{ fontSize: "clamp(0.85rem, 2vw, 1.2rem)", textShadow: "0 2px 0 rgba(0,0,0,0.35), 0 4px 12px rgba(0,0,0,0.3)" }}>
            {t("home.wiki.widget.title_long")}
          </h3>
          <p className="text-white/70 text-xs mt-1 font-medium leading-snug">{t("home.wiki.widget.desc")}</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="text-xs bg-white/20 text-white font-bold px-2.5 py-1 rounded-full">16 {t("home.wiki.widget.articles")}</span>
            <span className="text-xs bg-white/20 text-white font-bold px-2.5 py-1 rounded-full">4 {t("home.wiki.widget.categories")}</span>
            <span className="inline-flex items-center gap-1.5 text-xs bg-white text-blue-600 font-bold px-3 py-1.5 rounded-lg mt-1"
              style={{ boxShadow: "0 3px 0 rgba(0,0,0,0.15)" }}>
              {t("home.wiki.widget.explore")}
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}

/* ─── Vote ─────────────────────────────────────────────── */
function QuickVoteWidget() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const trimmed = username.trim();

  const handleVote = () => {
    navigate(`/vote${trimmed ? `?username=${encodeURIComponent(trimmed)}` : ""}`);
  };

  return (
    <div
      className="relative h-full w-full flex flex-col overflow-hidden"
      style={{ background: "linear-gradient(145deg, #60a5fa 0%, #2563eb 55%, #1e40af 100%)" }}
    >
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.16) 0%, transparent 50%)" }} />

      <div className="relative z-10 flex-1 flex flex-col justify-between px-4 py-3 gap-2">
        {/* Title */}
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 24" fill="#fde68a" className="w-3.5 h-3.5 shrink-0">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <p className="text-white font-black uppercase leading-none tracking-wider"
            style={{ fontSize: "clamp(0.7rem, 1.8vw, 0.9rem)", textShadow: "0 2px 0 rgba(0,0,0,0.35)" }}>
            {t("vote.cta.btn")}
          </p>
        </div>

        {/* Avatar head + input */}
        <div className="flex items-center gap-2">
          <div
            className="shrink-0 w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.3)", border: "1.5px solid rgba(255,255,255,0.15)" }}
          >
            {trimmed ? (
              <img
                src={`https://mc-heads.net/head/${encodeURIComponent(trimmed)}`}
                alt={trimmed}
                className="w-full h-full object-contain"
              />
            ) : (
              <svg fill="rgba(255,255,255,0.3)" viewBox="0 0 24 24" className="w-5 h-5">
                <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
              </svg>
            )}
          </div>
          <input
            type="text"
            placeholder={t("home.quickvote.placeholder")}
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && trimmed) handleVote(); }}
            onClick={e => e.stopPropagation()}
            onMouseDown={e => e.stopPropagation()}
            className="flex-1 min-w-0 h-9 px-3 rounded-lg text-sm font-medium outline-none select-auto"
            style={{
              background: "rgba(0,0,0,0.25)",
              color: "white",
              border: "1.5px solid rgba(255,255,255,0.15)",
              caretColor: "white",
            }}
          />
        </div>

        {/* Vote button */}
        <button
          onClick={e => { e.stopPropagation(); handleVote(); }}
          onMouseDown={e => e.stopPropagation()}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg font-bold text-xs py-2 transition-all active:translate-y-px"
          style={{ background: "white", color: "#1e40af", boxShadow: "0 3px 0 rgba(0,0,0,0.25)" }}
        >
          <svg viewBox="0 0 24 24" fill="#f59e0b" className="w-3 h-3">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          {t("vote.cta.btn")}
        </button>
      </div>
    </div>
  );
}

/* ─── Copy IP inline ────────────────────────────────────── */
function CopyIpInline({ ip }: { ip: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    navigator.clipboard.writeText(ip).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [ip]);
  return (
    <button onClick={copy}
      className="group flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-sm transition-all w-full mt-2"
      style={{ background: "rgba(0,0,0,0.05)", border: "2px dashed rgba(0,0,0,0.15)", color: "#92400e" }}>
      <span className="flex-1 text-left truncate">{ip}</span>
      <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg shrink-0 transition-all"
        style={{ background: copied ? "#fef9c3" : "#fefce8", color: copied ? "#92400e" : "#b45309" }}>
        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
        {copied ? "Copié !" : "Copier"}
      </span>
    </button>
  );
}

/* ─── Join Guide Inline ─────────────────────────────────── */
type GuideStep = {
  step: number; titleFr: string; titleEn: string;
  descriptionFr: string; descriptionEn: string;
  imagePath: string | null; serverIp: string | null; link: string | null;
};

const STEP_EMOJIS = ["⛏️", "👤", "🗺️", "💬"];
const STEP_GRADIENTS = [
  "linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)",
  "linear-gradient(135deg, #eff6ff 0%, #bfdbfe 100%)",
  "linear-gradient(135deg, #fefce8 0%, #fde68a 100%)",
  "linear-gradient(135deg, #fdf4ff 0%, #e9d5ff 100%)",
];

function JoinGuideInline() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";
  const [steps, setSteps] = useState<GuideStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);

  useEffect(() => {
    fetch("/api/play-guide")
      .then(r => r.json())
      .then((d: GuideStep[]) => { setSteps(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  function goTo(idx: number) {
    setDir(idx > active ? 1 : -1);
    setActive(idx);
  }
  function next() { if (active < steps.length - 1) goTo(active + 1); }
  function prev() { if (active > 0) goTo(active - 1); }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-7 w-7 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (steps.length === 0) return null;

  const s = steps[active];
  const title = lang === "en" && s.titleEn ? s.titleEn : s.titleFr;
  const desc = lang === "en" && s.descriptionEn ? s.descriptionEn : s.descriptionFr;
  const isLast = active === steps.length - 1;

  return (
    <div className="w-full">
      {/* Section label */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 h-px bg-gray-200" />
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-gray-400">
          {lang === "en" ? "How to join" : "Comment rejoindre"}
        </p>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* Widget */}
      <div className="w-full rounded-2xl overflow-hidden flex flex-col sm:flex-row"
        style={{ border: "1.5px solid #e2e8f0", minHeight: 220 }}>

        {/* Left — image / emoji panel */}
        <div
          className="relative sm:w-2/5 shrink-0 flex items-center justify-center overflow-hidden"
          style={{ background: STEP_GRADIENTS[active % STEP_GRADIENTS.length], minHeight: 180 }}
        >
          {/* Step badge */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
            {steps.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className="transition-all"
                style={{
                  width: i === active ? 20 : 8,
                  height: 8,
                  borderRadius: 99,
                  background: i === active ? "#F59E0B" : "rgba(0,0,0,0.18)",
                }}
              />
            ))}
          </div>

          <motion.div
            key={`img-${active}`}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="flex items-center justify-center w-full h-full p-4 pt-10"
          >
            {s.imagePath ? (
              <img src={s.imagePath} alt={title}
                className="w-full h-full object-contain max-h-40 sm:max-h-52 drop-shadow-md"
                style={{ filter: "drop-shadow(0 6px 16px rgba(0,0,0,0.14))" }} />
            ) : (
              <span className="text-7xl select-none" style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.12))" }}>
                {STEP_EMOJIS[active % STEP_EMOJIS.length]}
              </span>
            )}
          </motion.div>
        </div>

        {/* Right — content */}
        <div className="flex flex-col justify-between flex-1 p-4 sm:p-6 bg-white gap-4">
          <motion.div
            key={`content-${active}`}
            initial={{ opacity: 0, x: dir * 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="flex flex-col gap-3"
          >
            {/* Step number + title */}
            <div className="flex items-center gap-3">
              <span
                className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-base font-black"
                style={{ background: "linear-gradient(135deg, #FFE135, #F59E0B)", boxShadow: "0 3px 0 #92400e", color: "#78350f" }}
              >
                {s.step}
              </span>
              <h4 className="font-black text-gray-900 text-base md:text-lg leading-snug">
                {title || `Étape ${s.step}`}
              </h4>
            </div>

            {/* Description */}
            {desc && (
              <p className="text-sm text-gray-500 leading-relaxed">
                {desc}
              </p>
            )}

            {/* Copy IP */}
            {s.serverIp && <CopyIpInline ip={s.serverIp} />}

            {/* Link */}
            {s.link && (
              <a href={s.link} target="_blank" rel="noopener noreferrer"
                className="text-xs font-semibold text-green-700 hover:text-green-800 underline underline-offset-2 transition-colors">
                {lang === "en" ? "Learn more →" : "En savoir plus →"}
              </a>
            )}
          </motion.div>

          {/* Navigation */}
          <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
            <button
              onClick={prev}
              disabled={active === 0}
              className="flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-800 hover:border-gray-300 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              onClick={next}
              disabled={isLast}
              className="flex items-center gap-2 px-5 h-9 rounded-xl font-black text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-1 justify-center"
              style={isLast ? { background: "#fef9c3", color: "#b45309" } : {
                background: "linear-gradient(to bottom, #FFE135, #F59E0B)",
                boxShadow: "0 3px 0 #92400e",
                color: "#78350f",
              }}
            >
              {isLast
                ? (lang === "en" ? "✓ Ready to play!" : "✓ Prêt à jouer !")
                : (lang === "en" ? "Next" : "Suivant")}
              {!isLast && <ChevronRight className="h-4 w-4" />}
            </button>

            <span className="text-xs font-semibold text-gray-400 shrink-0">
              {active + 1}/{steps.length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Présentation ─────────────────────────────────────── */
function PresentationSection() {
  return (
    <section id="presentation" className="flex flex-col items-center pt-20 pb-10 px-4 max-w-6xl mx-auto w-full">
      <motion.div
        className="w-full bg-white border-2 border-yellox rounded-3xl shadow-2xl px-4 sm:px-10 py-10 sm:py-14 flex flex-col items-center text-center gap-8 sm:gap-10"
        style={{ boxShadow: "0 8px 48px 0 rgba(0,0,0,0.10), 0 0 0 2px rgba(255,255,255,0.9)" }}
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-gray-400">Présentation</p>
        <motion.img src={logoSrc} alt="PixPlace" className="w-56 md:w-72 object-contain"
          style={{ filter: "drop-shadow(0 12px 32px rgba(0,0,0,0.12))" }}
          initial={{ opacity: 0, scale: 0.85 }} whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.5, ease: "easeOut" }} />
        <div className="max-w-2xl space-y-4 text-gray-600">
          <p className="text-lg md:text-xl font-semibold leading-relaxed text-gray-800">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
          </p>
          <p className="text-sm md:text-base leading-relaxed">
            Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
          </p>
        </div>
      </motion.div>
    </section>
  );
}

/* ─── Join Tutorial Section ─────────────────────────────── */
function JoinTutorialSection() {
  return (
    <section className="flex flex-col items-center pb-20 px-4 max-w-6xl mx-auto w-full">
      <motion.div
        className="w-full bg-white border-2 border-yellox rounded-3xl shadow-2xl px-4 sm:px-10 py-8 sm:py-12"
        style={{ boxShadow: "0 8px 48px 0 rgba(0,0,0,0.10), 0 0 0 2px rgba(255,255,255,0.9)" }}
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <JoinGuideInline />
      </motion.div>
    </section>
  );
}

/* ─── Scroll arrow ─────────────────────────────────────── */
function ScrollArrow() {
  return (
    <motion.div className="fixed bottom-8 left-1/2 -translate-x-1/2 pointer-events-none z-40"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.5 }}>
      <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.25))" }}>
          <path d="M12 5v14M5 12l7 7 7-7" />
        </svg>
      </motion.div>
    </motion.div>
  );
}

/* ─── Page ──────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>PixPlace — Serveur Minecraft</title>
        <meta name="description" content="Rejoins PixPlace, le serveur Minecraft communautaire. Survie, redstone, mods et bien plus. Connecte-toi sur play.pixplace.net !" />
        <meta property="og:title" content="PixPlace — Serveur Minecraft" />
        <meta property="og:description" content="Rejoins PixPlace, le serveur Minecraft communautaire. Survie, redstone, mods et bien plus." />
        <meta property="og:url" content="https://pixplace.net/" />
        <meta property="og:image" content="https://pixplace.net/pixlogo.jpg" />
      </Helmet>
      {/* Hero — always exactly one viewport tall */}
      <div className="relative w-full flex flex-col" style={{ height: "100dvh", backgroundColor: "#75e8ff", overflow: "hidden" }}>
        <FloatingBlocks />
        <ScrollArrow />

        {/* Inner container fills all remaining height after navbar (pt-24) */}
        <div className="relative z-10 max-w-6xl mx-auto w-full flex-1 flex flex-col px-4 pt-24 pb-16 min-h-0">

          {/* Mobile — 2 widgets haut | Play pleine largeur | 2 widgets bas */}
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="md:hidden flex-1 min-h-0 grid grid-cols-2 gap-3"
            style={{
              gridTemplateAreas: `"wiki discord" "play play" "join vote"`,
              gridTemplateRows: "1fr 1.1fr 1fr",
            }}>
            <Link href="/wiki" style={{ gridArea: "wiki" }} className="block min-h-0">
              <SimpleCard shadowColor="rgba(30,58,138,0.45)" borderBg="linear-gradient(to bottom, #75e8ff 0%, #ffffff 15%, #3b82f6 30%, #1d4ed8 55%, #1d4ed8 100%)">
                <WikiWidget />
              </SimpleCard>
            </Link>
            <div style={{ gridArea: "discord" }} className="min-h-0">
              <SimpleCard shadowColor="rgba(45,56,153,0.45)" borderBg="linear-gradient(to bottom, #75e8ff 0%, #ffffff 15%, #5865F2 30%, #3C45A5 55%, #3C45A5 100%)">
                <DiscordWidget />
              </SimpleCard>
            </div>
            <div style={{ gridArea: "play" }} className="min-h-0">
              <PlayCard><PlayWidget /></PlayCard>
            </div>
            <div style={{ gridArea: "join" }} className="min-h-0">
              <Card3D shadowColor="#b45309" borderGlow="#fde68a"><JoinWidget /></Card3D>
            </div>
            <div style={{ gridArea: "vote" }} className="min-h-0">
              <SimpleCard shadowColor="rgba(30,64,175,0.45)" borderBg="linear-gradient(to bottom, #75e8ff 0%, #ffffff 15%, #60a5fa 30%, #1e40af 100%)">
                <QuickVoteWidget />
              </SimpleCard>
            </div>
          </motion.div>

          {/* Desktop — flex-1 fills all remaining height, fr rows keep proportions */}
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="hidden md:grid flex-1 min-h-0"
            style={{
              gridTemplateColumns: "1fr 1.7fr 1.1fr",
              gridTemplateRows: "1.7fr 1fr 1fr",
              gridTemplateAreas: `"join wiki wiki" "join play discord" "join vote discord"`,
              gap: 16,
            }}>
            <div style={{ gridArea: "join" }} className="min-h-0"><Card3D shadowColor="#b45309" borderGlow="#fde68a"><JoinWidget /></Card3D></div>
            <Link href="/wiki" style={{ gridArea: "wiki", display: "block" }} className="min-h-0"><SimpleCard shadowColor="rgba(30,58,138,0.45)" borderBg="linear-gradient(to bottom, #75e8ff 0%, #ffffff 15%, #3b82f6 30%, #1d4ed8 55%, #1d4ed8 100%)"><WikiWidget /></SimpleCard></Link>
            <div style={{ gridArea: "play" }} className="min-h-0">
              <PlayCard><PlayWidget /></PlayCard>
            </div>
            <div style={{ gridArea: "discord" }} className="min-h-0"><SimpleCard shadowColor="rgba(45,56,153,0.45)" borderBg="linear-gradient(to bottom, #75e8ff 0%, #ffffff 15%, #5865F2 30%, #3C45A5 55%, #3C45A5 100%)"><DiscordWidget /></SimpleCard></div>
            <div style={{ gridArea: "vote" }} className="min-h-0"><SimpleCard shadowColor="rgba(30,64,175,0.45)" borderBg="linear-gradient(to bottom, #75e8ff 0%, #ffffff 15%, #60a5fa 30%, #1e40af 100%)"><QuickVoteWidget /></SimpleCard></div>
          </motion.div>
        </div>
      </div>

      <PixelBorder />

      <div className="w-full" style={{ background: "#F0F4F8" }}>
        <PresentationSection />
        <JoinTutorialSection />
        <NewsCarousel />
      </div>
    </>
  );
}
