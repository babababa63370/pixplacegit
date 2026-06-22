import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Copy, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

type Step = {
  step: number;
  titleFr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionEn: string;
  imagePath: string | null;
  serverIp: string | null;
  link: string | null;
};

const STEP_EMOJIS = ["⛏️", "👤", "🗺️", "💬"];
const STEP_GRADIENTS = [
  "linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)",
  "linear-gradient(135deg, #eff6ff 0%, #bfdbfe 100%)",
  "linear-gradient(135deg, #fefce8 0%, #fde68a 100%)",
  "linear-gradient(135deg, #fdf4ff 0%, #e9d5ff 100%)",
];

function CopyIp({ ip }: { ip: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(ip).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={copy}
      className="group flex items-center gap-3 px-5 py-3 rounded-xl font-mono font-bold text-sm transition-all w-full"
      style={{
        background: "rgba(0,0,0,0.06)",
        border: "2px dashed rgba(0,0,0,0.15)",
        color: "#92400e",
      }}
    >
      <span className="flex-1 text-left">{ip}</span>
      <span
        className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg transition-all shrink-0"
        style={{ background: copied ? "#fef9c3" : "#fefce8", color: copied ? "#92400e" : "#b45309" }}
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? "Copié !" : "Copier"}
      </span>
    </button>
  );
}

export default function PlayModal({ onClose }: { onClose: () => void }) {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "fr";

  const [steps, setSteps] = useState<Step[]>([]);
  const [current, setCurrent] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/play-guide")
      .then((r) => r.json())
      .then((d: Step[]) => { setSteps(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const close = useCallback(() => onClose(), [onClose]);

  function goTo(idx: number) {
    setDir(idx > current ? 1 : -1);
    setCurrent(idx);
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") goTo(Math.min(current + 1, steps.length - 1));
      if (e.key === "ArrowLeft") goTo(Math.max(current - 1, 0));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [close, current, steps.length]);

  const step = steps[current];
  const title = step ? (lang === "en" && step.titleEn ? step.titleEn : step.titleFr) : "";
  const description = step ? (lang === "en" && step.descriptionEn ? step.descriptionEn : step.descriptionFr) : "";
  const isLast = steps.length > 0 && current === steps.length - 1;
  const totalSteps = steps.length || 4;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl"
          style={{ boxShadow: "0 32px 80px rgba(0,0,0,0.25)" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-6 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                {lang === "en" ? "How to play" : "Comment jouer"}
              </p>
              <h2 className="text-xl font-black text-gray-900 mt-0.5">
                {lang === "en" ? "Join PixPlace" : "Rejoindre PixPlace"}
              </h2>
            </div>
            <button
              onClick={close}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-gray-100"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          {/* Step dots */}
          <div className="flex items-center justify-center gap-2 px-6 pb-4">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className="transition-all duration-300 rounded-full"
                style={{
                  width: i === current ? 28 : 8,
                  height: 8,
                  background: i === current ? "#F59E0B" : i < current ? "#fde68a" : "#e5e7eb",
                }}
              />
            ))}
          </div>

          {/* Image panel */}
          <div
            className="relative mx-4 rounded-2xl overflow-hidden flex items-center justify-center"
            style={{
              height: 160,
              background: STEP_GRADIENTS[current % STEP_GRADIENTS.length],
              transition: "background 0.3s ease",
            }}
          >
            {loading ? null : step ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`img-${current}`}
                  initial={{ opacity: 0, x: dir * 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * -30 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-center justify-center w-full h-full"
                >
                  {step.imagePath ? (
                    <img
                      src={step.imagePath}
                      alt={title}
                      className="w-full h-full object-contain"
                      style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.14))" }}
                    />
                  ) : (
                    <span className="text-6xl select-none" style={{ filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.12))" }}>
                      {STEP_EMOJIS[(step.step - 1) % STEP_EMOJIS.length]}
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : null}
          </div>

          {/* Step content */}
          <div className="px-6 pt-4 pb-2 min-h-[140px] flex flex-col">
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="h-7 w-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : step ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`content-${current}`}
                  initial={{ opacity: 0, x: dir * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * -20 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black shrink-0"
                      style={{
                        background: "linear-gradient(135deg, #FFE135, #F59E0B)",
                        boxShadow: "0 3px 0 #92400e",
                        color: "#78350f",
                      }}
                    >
                      {step.step}
                    </span>
                    <h3 className="text-base font-black text-gray-900 leading-tight">{title || `Étape ${step.step}`}</h3>
                  </div>

                  {step.serverIp && <CopyIp ip={step.serverIp} />}

                  {description && (
                    <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
                  )}

                  {step.link && (
                    <a
                      href={step.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800 underline underline-offset-2 transition-colors"
                    >
                      {lang === "en" ? "Learn more →" : "En savoir plus →"}
                    </a>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : null}
          </div>

          {/* Navigation footer */}
          <div className="px-6 pb-6 pt-3 flex items-center gap-3 border-t border-gray-100 mt-2">
            <button
              onClick={() => goTo(Math.max(current - 1, 0))}
              disabled={current === 0}
              className="flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-800 hover:border-gray-300 transition-all disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {!isLast ? (
              <button
                onClick={() => goTo(Math.min(current + 1, steps.length - 1))}
                className="flex items-center justify-center gap-2 flex-1 h-9 rounded-xl text-sm font-black transition-all"
                style={{
                  background: "linear-gradient(to bottom, #FFE135, #F59E0B)",
                  boxShadow: "0 3px 0 #92400e",
                  color: "#78350f",
                }}
              >
                {lang === "en" ? "Next" : "Suivant"}
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={close}
                className="flex items-center justify-center gap-2 flex-1 h-9 rounded-xl text-sm font-black transition-all"
                style={{ background: "#fef9c3", color: "#b45309" }}
              >
                {lang === "en" ? "✓ Ready to play!" : "✓ Prêt à jouer !"}
              </button>
            )}

            <span className="text-xs font-semibold text-gray-400 shrink-0">
              {current + 1}/{totalSteps}
            </span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
