import { useState, useEffect } from "react";
import { Star, Trophy, Clock, TrendingUp } from "lucide-react";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type VoteEntry = { username: string; votedAt: number };
type LeaderEntry = { username: string; count: number };
type Stats = { history: VoteEntry[]; leaderboard: LeaderEntry[]; monthlyCount: number; total: number };

function PlayerHead({ username, size = 32 }: { username: string; size?: number }) {
  return (
    <img
      src={`https://mc-heads.net/avatar/${username}/${size}`}
      alt={username}
      className="rounded-md shrink-0"
      style={{ width: size, height: size }}
      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
    />
  );
}

function timeAgo(ts: number): string {
  const diff = Math.floor(Date.now() / 1000) - ts;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return `il y a ${Math.floor(diff / 86400)} j`;
}

export default function AdminVote() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"leaderboard" | "history">("leaderboard");

  useEffect(() => {
    const token = getToken();
    fetch("/api/admin/vote/stats", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { setStats(d as Stats); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-7 w-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-6 text-sm">
        Impossible de charger les statistiques de vote.
      </div>
    );
  }

  const noToken = stats.total === 0 && stats.monthlyCount === 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-1 text-gray-900">Votes</h2>
        <p className="text-gray-500 text-sm">Statistiques des votes depuis serveur-prive.net</p>
      </div>

      {noToken && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-5 text-sm">
          <p className="font-semibold mb-1">Token non configuré</p>
          <p>Ajoutez la variable d'environnement <code className="bg-amber-100 px-1 rounded">SPTOKEN</code> pour activer les statistiques de vote.</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: <Star className="h-5 w-5" />, label: "Votes ce mois", value: stats.monthlyCount, color: "text-yellow-600", bg: "bg-yellow-50" },
          { icon: <TrendingUp className="h-5 w-5" />, label: "Votes total", value: stats.total, color: "text-blue-600", bg: "bg-blue-50" },
          { icon: <Trophy className="h-5 w-5" />, label: "Votants uniques", value: stats.leaderboard.length, color: "text-purple-600", bg: "bg-purple-50" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
            <div className={`${s.bg} ${s.color} p-2.5 rounded-xl`}>{s.icon}</div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider">{s.label}</p>
              <p className="text-xl font-bold mt-0.5 text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-200">
          {(["leaderboard", "history"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 px-4 py-3 text-sm font-semibold transition-colors ${tab === t ? "bg-primary/5 text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-800"}`}
            >
              {t === "leaderboard" ? "🏆 Classement" : "⏱ Historique récent"}
            </button>
          ))}
        </div>

        <div className="p-4">
          {tab === "leaderboard" && (
            <>
              {stats.leaderboard.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Aucun vote enregistré.</p>
              ) : (
                <div className="space-y-2">
                  {stats.leaderboard.map((entry, i) => (
                    <div
                      key={entry.username}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl ${i === 0 ? "bg-yellow-50 border border-yellow-200" : i === 1 ? "bg-gray-50 border border-gray-200" : i === 2 ? "bg-amber-50 border border-amber-100" : "bg-gray-50/50 border border-gray-100"}`}
                    >
                      <span className={`w-7 text-center font-bold text-sm ${i === 0 ? "text-yellow-600" : i === 1 ? "text-gray-500" : i === 2 ? "text-amber-600" : "text-gray-400"}`}>
                        {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                      </span>
                      <PlayerHead username={entry.username} size={32} />
                      <span className="flex-1 font-semibold text-sm text-gray-800">{entry.username}</span>
                      <span className="text-sm font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                        {entry.count} vote{entry.count > 1 ? "s" : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "history" && (
            <>
              {stats.history.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Aucun vote enregistré.</p>
              ) : (
                <div className="space-y-1">
                  {stats.history.map((v, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                      <PlayerHead username={v.username} size={28} />
                      <span className="flex-1 font-medium text-sm text-gray-800">{v.username}</span>
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Clock className="h-3 w-3" />
                        {timeAgo(v.votedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
