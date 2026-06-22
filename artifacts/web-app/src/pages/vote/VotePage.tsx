import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, ExternalLink, Loader2, Star, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

type VoteHistoryEntry = {
  username: string;
  votedAt: number;
};

type LeaderboardEntry = {
  username: string;
  count: number;
};

function timeAgo(unixSeconds: number): string {
  const diffSeconds = Math.floor(Date.now() / 1000) - unixSeconds;
  if (diffSeconds < 60) return "À l'instant";
  if (diffSeconds < 3600) {
    const m = Math.floor(diffSeconds / 60);
    return `Il y a ${m} min`;
  }
  if (diffSeconds < 86400) {
    const h = Math.floor(diffSeconds / 3600);
    return `Il y a ${h}h`;
  }
  const d = Math.floor(diffSeconds / 86400);
  return `Il y a ${d}j`;
}

type SiteInfo = {
  id: number;
  name: string;
  voteUrl: string | null;
  available: boolean;
  hasVoted: boolean;
  nextVoteSeconds: number;
};

type SiteState =
  | { kind: "hidden" }
  | { kind: "loading" }
  | { kind: "loaded"; sites: SiteInfo[] };

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.ceil((seconds % 3600) / 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function SiteButton({ site, index }: { site: SiteInfo; index: number }) {
  const isFirst = index === 0;

  if (!site.available || !site.voteUrl) {
    return (
      <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted/40 border border-border/40 opacity-50 cursor-not-allowed">
        <span className="text-xs font-bold text-muted-foreground">{site.name}</span>
        <span className="text-[10px] text-muted-foreground">Bientôt</span>
      </div>
    );
  }

  if (site.hasVoted && site.nextVoteSeconds > 0) {
    return (
      <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
        <span className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
          {isFirst && <Star className="h-3 w-3 fill-current" />}
          {site.name}
        </span>
        <span className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-500 font-medium">
          <Clock className="h-3 w-3" />
          {formatTime(site.nextVoteSeconds)}
        </span>
      </div>
    );
  }

  return (
    <a
      href={site.voteUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-colors cursor-pointer group"
    >
      <span className="text-xs font-bold text-primary flex items-center gap-1">
        {isFirst && <Star className="h-3 w-3 fill-current" />}
        {site.name}
      </span>
      <span className="flex items-center gap-1 text-[10px] text-primary/80 font-medium group-hover:text-primary transition-colors">
        Voter <ExternalLink className="h-2.5 w-2.5" />
      </span>
    </a>
  );
}

const RANK_COLORS: Record<number, string> = {
  1: "#F5A623",
  2: "#7B8FA1",
  3: "#9C5C2E",
};
const RANK_SHADOWS: Record<number, string> = {
  1: "0 4px 20px rgba(245,166,35,0.45)",
  2: "0 4px 20px rgba(123,143,161,0.35)",
  3: "0 4px 20px rgba(156,92,46,0.35)",
};

const ROW_HEIGHT_TOP3 = 72;
const ROW_HEIGHT_REST = 56;
// Affiche la moitié haute du skin (tête + torse) : on charge le skin complet
// à 170px mais on le coupe à 85px via overflow:hidden sur le container
const SKIN_FULL_H = 170;
const SKIN_CROP_H = 85; // = top half visible

function LeaderboardRow({ entry, rank, delay }: { entry: LeaderboardEntry; rank: number; delay: number }) {
  const isTop3 = rank <= 3;
  const bg = RANK_COLORS[rank] ?? "#3B82F6";
  const shadow = RANK_SHADOWS[rank] ?? "0 4px 16px rgba(59,130,246,0.3)";
  const rowH = isTop3 ? ROW_HEIGHT_TOP3 : ROW_HEIGHT_REST;

  return (
    <div style={{ position: "relative" }}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.35, ease: "easeOut" }}
        style={{
          position: "relative",
          background: bg,
          boxShadow: shadow,
          borderRadius: 16,
          height: rowH,
          display: "flex",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, paddingLeft: isTop3 ? 72 : 20, paddingRight: 20 }}>
          <span style={{ fontWeight: 900, color: "white", fontSize: 17, minWidth: 36 }}>#{rank}</span>
          <span style={{ fontWeight: 900, color: "white", fontSize: 17, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.username}</span>
          <span style={{ fontWeight: 900, color: "white", fontSize: 17, whiteSpace: "nowrap" }}>{entry.count} votes</span>
        </div>
      </motion.div>

      {/* Skin : container clippe la moitié basse, seule la moitié haute est visible */}
      {isTop3 && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 8,
            width: 58,
            height: SKIN_CROP_H,
            overflow: "hidden",
            zIndex: 10,
            pointerEvents: "none",
            filter: "drop-shadow(2px 4px 6px rgba(0,0,0,0.4))",
          }}
        >
          <img
            src={`https://mc-heads.net/body/${encodeURIComponent(entry.username)}`}
            alt={entry.username}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: SKIN_FULL_H,
              objectFit: "contain",
              objectPosition: "top center",
            }}
            onError={(e) => { (e.target as HTMLImageElement).src = "https://mc-heads.net/body/Steve"; }}
          />
        </div>
      )}
    </div>
  );
}

export default function VotePage() {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState("");
  const [displayedUsername, setDisplayedUsername] = useState("");
  const [siteState, setSiteState] = useState<SiteState>({ kind: "hidden" });
  const [history, setHistory] = useState<VoteHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [showAllLeaderboard, setShowAllLeaderboard] = useState(false);


  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const u = params.get("username");
    if (u) {
      setInputValue(u);
      setDisplayedUsername(u);
    }
  }, []);

  useEffect(() => {
    fetch("/api/vote/history")
      .then((r) => r.json())
      .then((d: { votes?: VoteHistoryEntry[] }) => setHistory(d.votes ?? []))
      .catch(() => setHistory([]))
      .finally(() => setHistoryLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/vote/leaderboard")
      .then((r) => r.json())
      .then((d: { leaderboard?: LeaderboardEntry[] }) => setLeaderboard(d.leaderboard ?? []))
      .catch(() => setLeaderboard([]))
      .finally(() => setLeaderboardLoading(false));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDisplayedUsername(inputValue);
    }, 600);
    return () => clearTimeout(timer);
  }, [inputValue]);

  const trimmed = displayedUsername.trim();

  async function handleVote() {
    if (!trimmed) return;
    setSiteState({ kind: "loading" });

    try {
      const res = await fetch("/api/vote/sites");
      if (!res.ok) throw new Error("api error");
      const data = await res.json() as SiteInfo[];
      setSiteState({ kind: "loaded", sites: data });
    } catch {
      setSiteState({
        kind: "loaded",
        sites: [
          { id: 1, name: "Site 1", voteUrl: "https://serveur-prive.net/minecraft/pixplace", available: true, hasVoted: false, nextVoteSeconds: 0 },
          { id: 2, name: "Site 2", voteUrl: null, available: false, hasVoted: false, nextVoteSeconds: 0 },
          { id: 3, name: "Site 3", voteUrl: null, available: false, hasVoted: false, nextVoteSeconds: 0 },
        ],
      });
    }
  }


  return (
    <div className="max-w-4xl mx-auto w-full space-y-10 pt-28 pb-16 px-4">
      <Helmet>
        <title>Voter | PixPlace</title>
        <meta name="description" content="Vote pour PixPlace et soutiens le serveur Minecraft communautaire. Chaque vote compte !" />
        <meta property="og:title" content="Voter | PixPlace" />
        <meta property="og:description" content="Vote pour PixPlace et soutiens le serveur. Chaque vote compte !" />
        <meta property="og:url" content="https://pixplace.net/vote" />
        <meta property="og:image" content="https://pixplace.net/pixlogo.jpg" />
      </Helmet>
      <div className="text-center space-y-3">
        <h1 className="text-4xl md:text-5xl font-bold text-primary">{t("vote.title")}</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          {t("vote.server.desc")}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Pseudo + Skin + Vote */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-card border-2 border-primary/20 rounded-3xl p-8 shadow-lg flex flex-col items-center gap-4"
        >
          <div className="w-full space-y-2">
            <label className="text-sm font-medium">{t("vote.link.mc")}</label>
            <Input
              placeholder="Ex: Notch"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setSiteState({ kind: "hidden" });
              }}
              className="bg-muted/50 border-border h-12 rounded-xl"
            />
          </div>

          {/* Skin area */}
          <div className="flex-1 flex flex-col items-center justify-center min-h-[160px] w-full">
            <AnimatePresence mode="wait">
              {trimmed ? (
                <motion.div
                  key={trimmed}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-2"
                >
                  <img
                    src={`https://mc-heads.net/body/${encodeURIComponent(trimmed)}`}
                    alt={`Skin de ${trimmed}`}
                    className="h-36 w-auto object-contain drop-shadow-lg"
                  />
                  <div className="flex items-center gap-2">
                    <img
                      src={`https://mc-heads.net/head/${encodeURIComponent(trimmed)}`}
                      alt=""
                      className="w-5 h-5 rounded"
                    />
                    <span className="font-bold text-sm">{trimmed}</span>
                  </div>
                </motion.div>
              ) : (
                <motion.p
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-muted-foreground text-sm text-center"
                >
                  {t("vote.check.enter_name")}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Main vote button */}
          <Button
            className="w-full h-12 font-bold bg-accent text-accent-foreground hover:bg-accent/90 border-b-4 border-accent-foreground/20 active:border-b-0 active:translate-y-1 transition-all rounded-xl disabled:opacity-50"
            onClick={handleVote}
            disabled={!trimmed || siteState.kind === "loading"}
          >
            {siteState.kind === "loading" ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("vote.check.loading")}
              </span>
            ) : (
              t("vote.cta.btn")
            )}
          </Button>

          {/* Site buttons */}
          <AnimatePresence>
            {siteState.kind !== "hidden" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="w-full overflow-hidden"
              >
                {siteState.kind === "loading" ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted/40 border border-border/40 animate-pulse"
                      >
                        <div className="h-3 w-10 bg-muted-foreground/20 rounded" />
                        <div className="h-2.5 w-8 bg-muted-foreground/20 rounded" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {siteState.sites.map((site, i) => (
                      <SiteButton key={site.id} site={site} index={i} />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Mini historique */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col"
        >
          <h3 className="font-bold text-sm text-muted-foreground uppercase tracking-wider mb-4">
            {t("vote.log.title")}
          </h3>

          {historyLoading ? (
            <div className="flex flex-col gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded bg-muted shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-24 bg-muted rounded" />
                    <div className="h-2.5 w-16 bg-muted rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-muted-foreground text-sm">
              <Clock className="h-8 w-8 mb-2 opacity-40" />
              <p>Aucun vote récent</p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/60">
              {[...history].sort((a, b) => b.votedAt - a.votedAt).slice(0, 8).map((row, i) => (
                <div key={i} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <img
                    src={`https://mc-heads.net/head/${encodeURIComponent(row.username)}`}
                    alt={row.username}
                    className="w-9 h-9 rounded shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "https://mc-heads.net/head/Steve";
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{row.username}</p>
                    <p className="text-xs text-muted-foreground">{timeAgo(row.votedAt)}</p>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
                    Vote ✓
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Leaderboard ── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white border border-border/60 rounded-3xl p-6 shadow-sm"
      >
        <div className="flex items-center gap-2 mb-5">
          <Trophy className="h-5 w-5 text-amber-400 fill-amber-400" />
          <h2 className="text-lg font-bold">Leaderboard</h2>
          <span className="text-sm text-muted-foreground ml-auto">Meilleurs voteurs</span>
        </div>

        {leaderboardLoading ? (
          <div className="flex flex-col gap-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Trophy className="h-12 w-12 mb-3 opacity-20" />
            <p className="text-sm">Aucun vote enregistré pour l'instant</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4" style={{ paddingTop: 36 }}>
              {(showAllLeaderboard ? leaderboard : leaderboard.slice(0, 5)).map((entry, i) => (
                <LeaderboardRow
                  key={entry.username}
                  entry={entry}
                  rank={i + 1}
                  delay={i * 0.07}
                />
              ))}
            </div>
            {leaderboard.length > 5 && (
              <button
                onClick={() => setShowAllLeaderboard((v) => !v)}
                className="mt-4 w-full py-2.5 rounded-xl text-sm font-semibold text-muted-foreground border border-border/60 hover:bg-muted/40 transition-colors"
              >
                {showAllLeaderboard ? "Afficher moins ▲" : `Afficher plus (${leaderboard.length - 5} de plus) ▼`}
              </button>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
