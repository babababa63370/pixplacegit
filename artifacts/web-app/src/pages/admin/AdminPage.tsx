import { useState, useEffect } from "react";
import { Lock, LogOut, Shield, LayoutDashboard, BookOpen, Star, Scale, Languages, Gamepad2, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import logoSrc from "@assets/PixPlace_1_1780413005580.webp";
import AdminOverview from "./AdminOverview";
import AdminWiki from "./AdminWiki";
import AdminVote from "./AdminVote";
import AdminLegal from "./AdminLegal";
import AdminI18n from "./AdminI18n";
import AdminPlayGuide from "./AdminPlayGuide";
import AdminNews from "./AdminNews";

const TOKEN_KEY = "pixplace_admin_token";

function getToken(): string | null { return sessionStorage.getItem(TOKEN_KEY); }
function setToken(t: string) { sessionStorage.setItem(TOKEN_KEY, t); }
function clearToken() { sessionStorage.removeItem(TOKEN_KEY); }

async function apiLogin(email: string, password: string): Promise<{ token?: string; error?: string }> {
  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json() as { token?: string; error?: string };
    if (!res.ok) return { error: data.error ?? "Erreur inconnue" };
    return data;
  } catch {
    return { error: "Impossible de contacter le serveur" };
  }
}

async function apiMe(token: string): Promise<boolean> {
  try {
    const res = await fetch("/api/admin/me", { headers: { Authorization: `Bearer ${token}` } });
    return res.ok;
  } catch {
    return false;
  }
}

function AdminFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white mt-auto">
      <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src={logoSrc} alt="PixPlace" className="h-6 w-auto object-contain" />
          <span className="text-sm text-gray-400 font-medium">PixPlace © {new Date().getFullYear()}</span>
        </div>
        <p className="text-xs text-gray-400">Interface d'administration — Accès restreint</p>
      </div>
    </footer>
  );
}

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await apiLogin(email, password);
    setLoading(false);
    if (result.error) { setError(result.error); return; }
    if (result.token) { setToken(result.token); onSuccess(); }
  }

  return (
    <div className="relative min-h-screen bg-gray-50 flex flex-col">
      <div className="absolute top-5 left-6">
        <img src={logoSrc} alt="PixPlace" className="h-9 w-auto object-contain" />
      </div>
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4">
              <Lock className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Administration</h1>
            <p className="text-sm text-gray-500 text-center">Accès restreint — PixPlace</p>
          </div>
          <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Adresse e-mail</label>
              <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com" required
                className="bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus-visible:ring-primary" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Mot de passe</label>
              <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••" required
                className="bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus-visible:ring-primary" />
            </div>
            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>
            )}
            <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-white font-semibold h-11 rounded-xl">
              {loading ? "Connexion…" : "Se connecter"}
            </Button>
          </form>
        </div>
      </div>
      <AdminFooter />
    </div>
  );
}

type Tab = "overview" | "news" | "play-guide" | "wiki" | "vote" | "legal" | "i18n";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "overview",   label: "Vue d'ensemble",  icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "news",       label: "News",             icon: <Newspaper className="h-4 w-4" /> },
  { id: "play-guide", label: "Guide de jeu",     icon: <Gamepad2 className="h-4 w-4" /> },
  { id: "wiki",       label: "Wiki",             icon: <BookOpen className="h-4 w-4" /> },
  { id: "vote",       label: "Votes",            icon: <Star className="h-4 w-4" /> },
  { id: "legal",      label: "Légal",            icon: <Scale className="h-4 w-4" /> },
  { id: "i18n",       label: "i18n",             icon: <Languages className="h-4 w-4" /> },
];

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <header className="border-b border-gray-200 bg-white px-6 py-0 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-0 overflow-x-auto">
          <img src={logoSrc} alt="PixPlace" className="h-8 w-auto object-contain mr-5 shrink-0" />
          <div className="flex items-center gap-1 text-gray-400 mr-4 shrink-0">
            <Shield className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-sm text-gray-700">Admin</span>
          </div>
          <nav className="flex items-center">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 h-14 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? "border-primary text-primary"
                    : "border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </nav>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLogout}
          className="text-gray-500 hover:text-gray-900 hover:bg-gray-100 shrink-0 ml-4"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Déconnexion
        </Button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        {tab === "overview"   && <AdminOverview />}
        {tab === "news"       && <AdminNews />}
        {tab === "play-guide" && <AdminPlayGuide />}
        {tab === "wiki"          && <AdminWiki />}
        {tab === "vote"          && <AdminVote />}
        {tab === "legal"         && <AdminLegal />}
        {tab === "i18n"          && <AdminI18n />}
      </main>

      <AdminFooter />
    </div>
  );
}

export default function AdminPage() {
  const [status, setStatus] = useState<"checking" | "login" | "dashboard">("checking");

  useEffect(() => {
    const token = getToken();
    if (!token) { setStatus("login"); return; }
    apiMe(token).then((valid) => setStatus(valid ? "dashboard" : "login"));
  }, []);

  if (status === "checking") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (status === "login") return <LoginForm onSuccess={() => setStatus("dashboard")} />;
  return <AdminDashboard onLogout={() => { clearToken(); setStatus("login"); }} />;
}
