import { Link } from "wouter";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import logoSrc from "@assets/PixPlace_1_1780413005580.webp";

export default function NotFound() {
  const { i18n } = useTranslation();
  const fr = !i18n.language?.startsWith("en");

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden"
      style={{ background: "#75e8ff" }}
    >
      {/* Floating pixel blocks */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { color: "#ff6b6b", size: 18, left: 8,  delay: 0,    dur: 11 },
          { color: "#ffd93d", size: 14, left: 22, delay: -3.2, dur: 9  },
          { color: "#6bcb77", size: 22, left: 37, delay: -6.1, dur: 13 },
          { color: "#4d96ff", size: 12, left: 55, delay: -1.5, dur: 10 },
          { color: "#c77dff", size: 16, left: 70, delay: -4.8, dur: 12 },
          { color: "#f96e46", size: 20, left: 84, delay: -7.3, dur: 9  },
          { color: "#48cae4", size: 10, left: 92, delay: -2.0, dur: 14 },
        ].map((b, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: b.size,
              height: b.size,
              left: `${b.left}%`,
              bottom: -24,
              background: b.color,
              borderRadius: 3,
              boxShadow: `inset 0 -3px 0 rgba(0,0,0,0.18), inset 3px 0 0 rgba(255,255,255,0.22)`,
              animation: `float404 ${b.dur}s ${b.delay}s linear infinite`,
            }}
          />
        ))}
        <style>{`
          @keyframes float404 {
            0%   { opacity: 0; transform: translateY(0) rotate(0deg); }
            8%   { opacity: 0.55; }
            90%  { opacity: 0.55; }
            100% { opacity: 0; transform: translateY(-100vh) rotate(40deg); }
          }
        `}</style>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 flex flex-col items-center text-center gap-6 max-w-md w-full"
      >
        {/* Card */}
        <div
          className="w-full rounded-3xl px-10 py-12 flex flex-col items-center gap-6"
          style={{
            background: "rgba(255,255,255,0.85)",
            backdropFilter: "blur(16px)",
            border: "2px solid rgba(255,255,255,0.9)",
            boxShadow: "0 12px 48px rgba(0,0,0,0.12)",
          }}
        >
          <img src={logoSrc} alt="PixPlace" className="w-28 object-contain" style={{ filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.12))" }} />

          <div>
            <motion.h1
              className="font-black text-gray-900 leading-none"
              style={{ fontSize: "clamp(4rem, 12vw, 7rem)", lineHeight: 1 }}
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            >
              404
            </motion.h1>
            <p className="text-lg font-bold text-gray-600 mt-2">
              {fr ? "Page introuvable" : "Page not found"}
            </p>
            <p className="text-sm text-gray-400 mt-1 leading-relaxed">
              {fr
                ? "Cette page n'existe pas ou a été déplacée."
                : "This page doesn't exist or has been moved."}
            </p>
          </div>

          <Link href="/">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-white text-sm uppercase tracking-wide"
              style={{
                background: "linear-gradient(to bottom, #8AE414, #228815)",
                boxShadow: "0 4px 0 #155a0f, 0 6px 16px rgba(34,136,21,0.35)",
              }}
            >
              ← {fr ? "Retour à l'accueil" : "Back to home"}
            </motion.button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
