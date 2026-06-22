import { useState, useEffect } from "react";
import { Plus, Trash2, Save, Globe, ToggleLeft, ToggleRight, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type Announcement = {
  id: number;
  textFr: string;
  textEn: string;
  active: boolean;
  sortOrder: number;
};

const EMPTY = (): Omit<Announcement, "id"> => ({
  textFr: "",
  textEn: "",
  active: true,
  sortOrder: 0,
});

export default function AdminAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  const [newItem, setNewItem] = useState(EMPTY());
  const [adding, setAdding] = useState(false);
  const [lang, setLang] = useState<"fr" | "en">("fr");

  const token = getToken();

  async function load() {
    const res = await fetch("/api/admin/announcements", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setItems(await res.json() as Announcement[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const updateField = (id: number, field: keyof Announcement, value: string | boolean | number) => {
    setItems((prev) => prev.map((a) => a.id === id ? { ...a, [field]: value } : a));
  };

  async function saveItem(item: Announcement) {
    setSaving((p) => ({ ...p, [item.id]: true }));
    try {
      await fetch(`/api/admin/announcements/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(item),
      });
      setSaved((p) => ({ ...p, [item.id]: true }));
      setTimeout(() => setSaved((p) => ({ ...p, [item.id]: false })), 2000);
    } finally {
      setSaving((p) => ({ ...p, [item.id]: false }));
    }
  }

  async function deleteItem(id: number) {
    await fetch(`/api/admin/announcements/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems((prev) => prev.filter((a) => a.id !== id));
  }

  async function addItem() {
    if (!newItem.textFr.trim() && !newItem.textEn.trim()) return;
    setAdding(true);
    const sortOrder = items.length > 0 ? Math.max(...items.map((a) => a.sortOrder)) + 1 : 0;
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newItem, sortOrder }),
    });
    const row = await res.json() as Announcement;
    setItems((prev) => [...prev, row]);
    setNewItem(EMPTY());
    setAdding(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-7 w-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold mb-1 text-gray-900">Bannière d'annonces</h2>
          <p className="text-gray-500 text-sm">
            Gérez les messages qui défilent en haut de la page d'accueil.
            Seules les annonces <span className="font-semibold text-green-600">actives</span> sont affichées.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
          <Globe className="h-4 w-4 text-gray-400 ml-2" />
          {(["fr", "en"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                lang === l ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {l === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}
            </button>
          ))}
        </div>
      </div>

      {/* Live preview */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl px-5 py-4">
        <p className="text-xs font-semibold text-sky-500 uppercase tracking-wider mb-2">Aperçu</p>
        <div
          className="flex items-center gap-2.5 px-5 py-2.5 rounded-full text-sm font-semibold max-w-lg"
          style={{
            background: "rgba(255,255,255,0.7)",
            border: "1.5px solid rgba(255,255,255,0.9)",
          }}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-green-400 shrink-0 relative">
            <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-60" />
          </span>
          <span className="text-gray-700 truncate">
            {items.find((a) => a.active)?.[lang === "fr" ? "textFr" : "textEn"] ?? "Aucune annonce active"}
          </span>
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className={`bg-white border rounded-2xl shadow-sm overflow-hidden transition-all ${
              item.active ? "border-gray-200" : "border-gray-100 opacity-60"
            }`}
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <GripVertical className="w-4 h-4 text-gray-300 shrink-0" />

              {/* Toggle active */}
              <button
                onClick={() => {
                  const updated = { ...item, active: !item.active };
                  setItems((prev) => prev.map((a) => a.id === item.id ? updated : a));
                  saveItem(updated);
                }}
                className="shrink-0 transition-colors"
              >
                {item.active
                  ? <ToggleRight className="w-6 h-6 text-green-500" />
                  : <ToggleLeft className="w-6 h-6 text-gray-300" />}
              </button>

              {/* Text input */}
              <Input
                value={lang === "fr" ? item.textFr : item.textEn}
                onChange={(e) => updateField(item.id, lang === "fr" ? "textFr" : "textEn", e.target.value)}
                placeholder={lang === "fr" ? "Message en français…" : "Message in English…"}
                className="flex-1 bg-gray-50 border-gray-200 text-sm"
              />

              {/* Save */}
              <button
                onClick={() => saveItem(item)}
                disabled={saving[item.id]}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  saved[item.id]
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {saving[item.id] ? (
                  <div className="h-3.5 w-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {saved[item.id] ? "Sauvé !" : "Sauver"}
              </button>

              {/* Delete */}
              <button
                onClick={() => deleteItem(item.id)}
                className="shrink-0 w-8 h-8 flex items-center justify-center rounded-xl bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Second lang line */}
            <div className="px-4 pb-3 pl-[4.5rem]">
              <Input
                value={lang === "fr" ? item.textEn : item.textFr}
                onChange={(e) => updateField(item.id, lang === "fr" ? "textEn" : "textFr", e.target.value)}
                placeholder={lang === "fr" ? "English translation…" : "Traduction française…"}
                className="bg-gray-50 border-gray-100 text-xs text-gray-400"
              />
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <div className="text-center py-10 text-gray-400 text-sm">
            Aucune annonce — ajoutez-en une ci-dessous.
          </div>
        )}
      </div>

      {/* Add new */}
      <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-4 space-y-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Nouvelle annonce</p>
        <div className="flex gap-2">
          <Input
            value={newItem.textFr}
            onChange={(e) => setNewItem((p) => ({ ...p, textFr: e.target.value }))}
            placeholder="🎉 Message en français…"
            className="flex-1 bg-gray-50 border-gray-200 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <Input
            value={newItem.textEn}
            onChange={(e) => setNewItem((p) => ({ ...p, textEn: e.target.value }))}
            placeholder="🎉 Message in English…"
            className="flex-1 bg-gray-50 border-gray-200 text-sm"
          />
        </div>
        <Button
          onClick={addItem}
          disabled={adding || (!newItem.textFr.trim() && !newItem.textEn.trim())}
          size="sm"
          className="w-full"
        >
          {adding ? (
            <span className="flex items-center gap-2">
              <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Ajout…
            </span>
          ) : (
            <span className="flex items-center gap-2"><Plus className="w-3.5 h-3.5" /> Ajouter</span>
          )}
        </Button>
      </div>
    </div>
  );
}
