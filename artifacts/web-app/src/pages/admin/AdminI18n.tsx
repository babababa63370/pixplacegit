import { useState, useEffect, useCallback } from "react";
import { Download, RotateCcw, Save, Languages, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import frStatic from "@/i18n/locales/fr.json";
import enStatic from "@/i18n/locales/en.json";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type Overrides = Record<string, string>;
type LangMap = { fr: Overrides; en: Overrides };

type AdminI18nData = {
  dynamic: boolean;
  overrides: LangMap;
};

const ALL_KEYS = Object.keys(frStatic) as (keyof typeof frStatic)[];

function groupKeys(keys: string[]): Record<string, string[]> {
  const groups: Record<string, string[]> = {};
  for (const key of keys) {
    const prefix = key.split(".")[0];
    if (!groups[prefix]) groups[prefix] = [];
    groups[prefix].push(key);
  }
  return groups;
}

const GROUPS = groupKeys(ALL_KEYS);
const PREFIX_LABELS: Record<string, string> = {
  nav: "Navigation",
  home: "Accueil",
  wiki: "Wiki",
  vote: "Vote",
};

function downloadJson(data: Record<string, string>, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminI18n() {
  const [data, setData] = useState<AdminI18nData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dynamic, setDynamic] = useState(false);
  const [edits, setEdits] = useState<LangMap>({ fr: {}, en: {} });
  const [search, setSearch] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("nav");

  const token = getToken();

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/i18n", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const d = await res.json() as AdminI18nData;
      setData(d);
      setDynamic(d.dynamic);
      setEdits({ fr: { ...d.overrides.fr }, en: { ...d.overrides.en } });
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function toggleDynamic(val: boolean) {
    setDynamic(val);
    await fetch("/api/admin/i18n/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ dynamic: val }),
    });
  }

  async function save() {
    setSaving(true);
    await fetch("/api/admin/i18n/overrides", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(edits),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    await load();
  }

  async function reset() {
    if (!confirm("Supprimer toutes les surcharges de traduction ?")) return;
    setResetting(true);
    await fetch("/api/admin/i18n/overrides", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setResetting(false);
    await load();
  }

  function download() {
    const effectiveFr: Record<string, string> = { ...frStatic, ...edits.fr };
    const effectiveEn: Record<string, string> = { ...enStatic, ...edits.en };
    downloadJson(effectiveFr, "fr.json");
    setTimeout(() => downloadJson(effectiveEn, "en.json"), 300);
  }

  function setValue(lang: "fr" | "en", key: string, val: string) {
    setEdits((prev) => ({ ...prev, [lang]: { ...prev[lang], [key]: val } }));
  }

  function resetKey(lang: "fr" | "en", key: string) {
    setEdits((prev) => {
      const copy = { ...prev[lang] };
      delete copy[key];
      return { ...prev, [lang]: copy };
    });
  }

  function getVal(lang: "fr" | "en", key: string): string {
    const override = edits[lang][key];
    if (override !== undefined) return override;
    return lang === "fr"
      ? (frStatic as Record<string, string>)[key] ?? ""
      : (enStatic as Record<string, string>)[key] ?? "";
  }

  function isOverridden(lang: "fr" | "en", key: string): boolean {
    return edits[lang][key] !== undefined && edits[lang][key] !== (lang === "fr" ? (frStatic as Record<string, string>)[key] : (enStatic as Record<string, string>)[key]);
  }

  const filteredKeys = useCallback((groupKeys: string[]) => {
    if (!search) return groupKeys;
    const q = search.toLowerCase();
    return groupKeys.filter((k) =>
      k.toLowerCase().includes(q) ||
      getVal("fr", k).toLowerCase().includes(q) ||
      getVal("en", k).toLowerCase().includes(q)
    );
  }, [search, edits]);

  const allGroupNames = Object.keys(GROUPS);
  const activeKeys = search
    ? ALL_KEYS.filter((k) =>
        k.toLowerCase().includes(search.toLowerCase()) ||
        getVal("fr", k).toLowerCase().includes(search.toLowerCase()) ||
        getVal("en", k).toLowerCase().includes(search.toLowerCase())
      )
    : GROUPS[activeGroup] ?? [];

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 bg-gray-100 rounded-xl w-1/3" />
        <div className="h-64 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Languages className="h-5 w-5 text-primary" />
          <h2 className="font-bold text-gray-800 text-lg">Traductions (i18n)</h2>
          <span className="text-xs text-gray-400">{ALL_KEYS.length} clés</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Dynamic toggle */}
          <label className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border cursor-pointer select-none text-sm font-medium transition-colors ${
            dynamic ? "bg-primary/5 border-primary/30 text-primary" : "bg-gray-50 border-gray-200 text-gray-500"
          }`}>
            <input
              type="checkbox"
              checked={dynamic}
              onChange={(e) => toggleDynamic(e.target.checked)}
              className="accent-primary w-3.5 h-3.5"
            />
            i18n dynamique
          </label>

          <Button variant="outline" size="sm" onClick={download} className="gap-1.5 h-8 text-xs">
            <Download className="h-3.5 w-3.5" /> Télécharger
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={reset}
            disabled={resetting}
            className="gap-1.5 h-8 text-xs text-red-600 border-red-200 hover:bg-red-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {resetting ? "Reset…" : "Reset"}
          </Button>

          <Button size="sm" onClick={save} disabled={saving} className="gap-1.5 h-8 text-xs">
            {saved ? (
              <><Check className="h-3.5 w-3.5" /> Sauvegardé</>
            ) : saving ? (
              <><span className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sauvegarde…</>
            ) : (
              <><Save className="h-3.5 w-3.5" /> Sauvegarder</>
            )}
          </Button>
        </div>
      </div>

      {/* Dynamic info banner */}
      <div className={`rounded-xl border px-4 py-2.5 text-sm flex items-start gap-2 transition-colors ${
        dynamic
          ? "bg-green-50 border-green-200 text-green-700"
          : "bg-amber-50 border-amber-200 text-amber-700"
      }`}>
        <span className="mt-0.5">{dynamic ? "✅" : "⚠️"}</span>
        <span>
          {dynamic
            ? "Mode dynamique activé — le site charge les traductions depuis la base de données. Les surcharges écrasent les valeurs par défaut."
            : "Mode statique — le site utilise les fichiers fr.json / en.json. Les modifications ici seront ignorées tant que le mode dynamique est désactivé."}
        </span>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher une clé ou une valeur…"
        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/30"
      />

      <div className="flex gap-4">
        {/* Group sidebar — hidden during search */}
        {!search && (
          <div className="w-36 shrink-0 space-y-1">
            {allGroupNames.map((g) => {
              const overrideCount = (GROUPS[g] ?? []).filter(
                (k) => isOverridden("fr", k) || isOverridden("en", k)
              ).length;
              return (
                <button
                  key={g}
                  onClick={() => setActiveGroup(g)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-between gap-1 ${
                    activeGroup === g
                      ? "bg-primary/10 text-primary"
                      : "text-gray-500 hover:bg-gray-100"
                  }`}
                >
                  <span>{PREFIX_LABELS[g] ?? g}</span>
                  {overrideCount > 0 && (
                    <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">
                      {overrideCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Keys table */}
        <div className="flex-1 min-w-0 space-y-2">
          {(search ? activeKeys : activeKeys).length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">Aucune clé trouvée.</p>
          ) : (
            (search ? activeKeys : activeKeys).map((key) => {
              const frOv = isOverridden("fr", key);
              const enOv = isOverridden("en", key);
              return (
                <div key={key} className={`bg-white border rounded-xl px-4 py-3 space-y-2 shadow-sm ${
                  frOv || enOv ? "border-amber-200 bg-amber-50/30" : "border-gray-200"
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-xs font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{key}</code>
                    {(frOv || enOv) && (
                      <span className="text-[10px] text-amber-600 font-semibold bg-amber-100 px-2 py-0.5 rounded-full">modifié</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(["fr", "en"] as const).map((lang) => {
                      const ov = isOverridden(lang, key);
                      const defaultVal = lang === "fr"
                        ? (frStatic as Record<string, string>)[key] ?? ""
                        : (enStatic as Record<string, string>)[key] ?? "";
                      return (
                        <div key={lang} className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${lang === "fr" ? "bg-blue-100 text-blue-600" : "bg-red-100 text-red-600"}`}>
                              {lang.toUpperCase()}
                            </span>
                            {ov && (
                              <button
                                onClick={() => resetKey(lang, key)}
                                title="Remettre la valeur par défaut"
                                className="text-[10px] text-gray-400 hover:text-red-500 underline transition-colors"
                              >
                                reset
                              </button>
                            )}
                          </div>
                          <textarea
                            rows={1}
                            value={getVal(lang, key)}
                            onChange={(e) => setValue(lang, key, e.target.value)}
                            placeholder={defaultVal}
                            className={`w-full px-2.5 py-1.5 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none transition-colors ${
                              ov ? "border-amber-300" : "border-gray-200"
                            }`}
                            style={{ fieldSizing: "content" } as React.CSSProperties}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
