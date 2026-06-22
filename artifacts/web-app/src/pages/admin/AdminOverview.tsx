import { useState, useEffect, useRef } from "react";
import { Users, Star, FileText, Download, Upload, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type Stats = { articles: number; monthlyVotes: number };

export default function AdminOverview() {
  const [stats, setStats] = useState<Stats>({ articles: 0, monthlyVotes: 0 });
  const [exportLoading, setExportLoading] = useState(false);
  const [importState, setImportState] = useState<"idle" | "confirm" | "loading" | "ok" | "error">("idle");
  const [importError, setImportError] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = getToken();
    Promise.all([
      fetch("/api/admin/wiki/articles", { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.ok ? r.json() : [])
        .then((d: unknown[]) => d.length),
      fetch("/api/admin/vote/stats", { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.ok ? r.json() : { monthlyCount: 0 })
        .then((d: { monthlyCount: number }) => d.monthlyCount ?? 0),
    ]).then(([articles, monthly]) => setStats({ articles, monthlyVotes: monthly }));
  }, []);

  async function handleExport() {
    setExportLoading(true);
    try {
      const token = getToken();
      const res = await fetch("/api/admin/db/export", { headers: { Authorization: `Bearer ${token}` } });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const today = new Date().toISOString().split("T")[0];
      a.download = `pixplace-backup-${today}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportLoading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setImportState("confirm");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function confirmImport() {
    if (!pendingFile) return;
    setImportState("loading");
    try {
      const text = await pendingFile.text();
      const json = JSON.parse(text) as unknown;
      const token = getToken();
      const res = await fetch("/api/admin/db/import", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(json),
      });
      if (!res.ok) {
        const err = await res.json() as { error?: string };
        setImportError(err.error ?? "Erreur inconnue");
        setImportState("error");
        return;
      }
      setImportState("ok");
      setTimeout(() => { setImportState("idle"); setPendingFile(null); }, 3000);
    } catch {
      setImportError("Fichier JSON invalide");
      setImportState("error");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1 text-gray-900">Vue d'ensemble</h2>
        <p className="text-gray-500 text-sm">Bienvenue dans l'interface d'administration PixPlace.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: <Users className="h-5 w-5" />, label: "Joueurs en ligne", value: "—", color: "text-green-600", bg: "bg-green-50" },
          { icon: <Star className="h-5 w-5" />, label: "Votes ce mois", value: stats.monthlyVotes > 0 ? String(stats.monthlyVotes) : "—", color: "text-yellow-600", bg: "bg-yellow-50" },
          { icon: <FileText className="h-5 w-5" />, label: "Articles Wiki", value: String(stats.articles), color: "text-blue-600", bg: "bg-blue-50" },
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

      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <h3 className="font-semibold text-base mb-1 text-gray-900 flex items-center gap-2">
          <Download className="h-4 w-4 text-primary" /> Sauvegarde de la base de données
        </h3>
        <p className="text-sm text-gray-400 mb-5">Exportez ou importez toutes les données du site (articles wiki, etc.).</p>

        <div className="flex flex-wrap gap-3 items-start">
          <Button
            onClick={handleExport}
            disabled={exportLoading}
            className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl"
          >
            <Download className="h-4 w-4 mr-2" />
            {exportLoading ? "Export…" : "Télécharger la sauvegarde (JSON)"}
          </Button>

          <div>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />
            <Button
              variant="outline"
              onClick={() => fileRef.current?.click()}
              className="font-semibold rounded-xl border-gray-200"
            >
              <Upload className="h-4 w-4 mr-2" />
              Importer une sauvegarde
            </Button>
          </div>
        </div>

        {importState === "confirm" && pendingFile && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
            <p className="text-sm font-semibold text-amber-800">
              Importer « {pendingFile.name} » ?
            </p>
            <p className="text-xs text-amber-700">
              Cette action va <strong>écraser toutes les données actuelles</strong>. Cette opération est irréversible.
            </p>
            <div className="flex gap-2">
              <Button size="sm" onClick={confirmImport} className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg">
                Confirmer l'import
              </Button>
              <Button size="sm" variant="outline" onClick={() => { setImportState("idle"); setPendingFile(null); }} className="rounded-lg border-amber-300">
                Annuler
              </Button>
            </div>
          </div>
        )}

        {importState === "loading" && (
          <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
            <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Import en cours…
          </div>
        )}

        {importState === "ok" && (
          <div className="mt-4 flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
            <CheckCircle className="h-4 w-4" /> Import réussi !
          </div>
        )}

        {importState === "error" && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertCircle className="h-4 w-4" /> {importError}
            </div>
            <Button size="sm" variant="outline" onClick={() => setImportState("idle")} className="rounded-lg text-sm">
              Fermer
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
