import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, Save, X, Eye, EyeOff, ImagePlus, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type NewsItem = {
  id: number;
  slug: string;
  titleFr: string;
  titleEn: string;
  contentFr: string;
  contentEn: string;
  imagePath: string | null;
  published: boolean;
  sortOrder: number;
  createdAt: string;
};

const EMPTY_FORM = (): Partial<NewsItem> => ({
  titleFr: "", titleEn: "", contentFr: "", contentEn: "", published: true, sortOrder: 0,
});

export default function AdminNews() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<NewsItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<Partial<NewsItem>>(EMPTY_FORM());
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [uploadingId, setUploadingId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingUploadId = useRef<number | null>(null);

  const token = getToken();

  async function load() {
    const res = await fetch("/api/admin/news", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setItems(await res.json() as NewsItem[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setSelected(null);
    setIsNew(true);
    setForm(EMPTY_FORM());
  }

  function openEdit(item: NewsItem) {
    setSelected(item);
    setIsNew(false);
    setForm({ ...item });
  }

  function close() {
    setSelected(null);
    setIsNew(false);
    setForm(EMPTY_FORM());
  }

  function setField<K extends keyof NewsItem>(key: K, value: NewsItem[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    if (!form.titleFr?.trim() && !form.titleEn?.trim()) return;
    setSaving(true);
    try {
      const url = isNew ? "/api/admin/news" : `/api/admin/news/${selected!.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const saved = await res.json() as NewsItem;
        await load();
        if (isNew) {
          setIsNew(false);
          setSelected(saved);
          setForm({ ...saved });
        } else {
          setSelected(saved);
          setForm({ ...saved });
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(item: NewsItem) {
    await fetch(`/api/admin/news/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ published: !item.published }),
    });
    await load();
    if (selected?.id === item.id) setForm((f) => ({ ...f, published: !item.published }));
  }

  async function handleDelete(id: number) {
    await fetch(`/api/admin/news/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    setDeleteConfirm(null);
    if (selected?.id === id) close();
    await load();
  }

  function triggerImageUpload(id: number) {
    pendingUploadId.current = id;
    fileRef.current?.click();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const id = pendingUploadId.current;
    if (!file || !id) return;
    e.target.value = "";
    setUploadingId(id);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`/api/admin/news/${id}/image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (res.ok) {
        const updated = await res.json() as NewsItem;
        await load();
        if (selected?.id === id) { setSelected(updated); setForm({ ...updated }); }
      }
    } finally {
      setUploadingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-7 w-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const dirty = JSON.stringify(form) !== JSON.stringify(selected ?? EMPTY_FORM());

  return (
    <div className="space-y-4">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">News</h2>
          <p className="text-gray-500 text-sm">{items.length} article{items.length > 1 ? "s" : ""}</p>
        </div>
        <Button onClick={openNew} className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl">
          <Plus className="h-4 w-4 mr-2" /> Nouvelle news
        </Button>
      </div>

      <div className="flex gap-4 items-start">
        {/* List */}
        <div className="w-72 shrink-0 space-y-2">
          {items.length === 0 && (
            <div className="text-sm text-gray-400 text-center py-10 border border-dashed border-gray-200 rounded-xl">
              Aucune news
            </div>
          )}
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => openEdit(item)}
              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all group ${
                selected?.id === item.id
                  ? "bg-primary/5 border-primary/30"
                  : "bg-white border-gray-200 hover:border-gray-300"
              }`}
            >
              {item.imagePath ? (
                <img src={item.imagePath} alt="" className="w-12 h-10 object-cover rounded-lg shrink-0" />
              ) : (
                <div className="w-12 h-10 bg-gray-100 rounded-lg shrink-0 flex items-center justify-center">
                  <ImagePlus className="h-4 w-4 text-gray-300" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {item.titleFr || item.titleEn || item.slug}
                </p>
                <p className="text-xs text-gray-400 font-mono truncate">{item.slug}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${item.published ? "bg-green-400" : "bg-gray-300"}`} />
                  <span className="text-xs text-gray-400">{item.published ? "Publié" : "Masqué"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Editor */}
        {(isNew || selected) ? (
          <div className="flex-1 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
              <span className="font-semibold text-sm text-gray-800">
                {isNew ? "Nouvelle news" : `Modifier : ${selected?.titleFr || selected?.slug}`}
              </span>
              <div className="flex items-center gap-2">
                {/* Lang switcher */}
                <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden text-xs font-semibold">
                  <button onClick={() => setLang("fr")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${lang === "fr" ? "bg-primary text-white" : "text-gray-500 hover:text-gray-800"}`}>
                    <Globe className="h-3 w-3" /> FR
                  </button>
                  <button onClick={() => setLang("en")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${lang === "en" ? "bg-primary text-white" : "text-gray-500 hover:text-gray-800"}`}>
                    <Globe className="h-3 w-3" /> EN
                  </button>
                </div>
                {!isNew && selected && (
                  <button
                    onClick={() => togglePublished(selected)}
                    className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                      selected.published
                        ? "text-green-700 bg-green-50 border-green-200 hover:bg-green-100"
                        : "text-gray-500 bg-gray-50 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {selected.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {selected.published ? "Publié" : "Masqué"}
                  </button>
                )}
                <button onClick={close} className="text-gray-400 hover:text-gray-700 p-1">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto max-h-[calc(100vh-260px)]">
              {/* Image */}
              {!isNew && selected && (
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Image</label>
                  <div className="flex items-center gap-4">
                    {form.imagePath ? (
                      <img src={form.imagePath} alt="" className="w-40 h-24 object-cover rounded-xl border border-gray-200" />
                    ) : (
                      <div className="w-40 h-24 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center">
                        <ImagePlus className="h-6 w-6 text-gray-300" />
                      </div>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => triggerImageUpload(selected.id)}
                      disabled={uploadingId === selected.id}
                      className="rounded-xl border-gray-200 text-sm font-semibold"
                    >
                      {uploadingId === selected.id ? "Upload…" : form.imagePath ? "Changer l'image" : "Ajouter une image"}
                    </Button>
                  </div>
                </div>
              )}
              {isNew && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                  💡 Sauvegardez d'abord la news, puis vous pourrez ajouter une image.
                </p>
              )}

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Titre {lang === "fr" ? "(Français)" : "(English)"}
                </label>
                <Input
                  value={lang === "fr" ? (form.titleFr ?? "") : (form.titleEn ?? "")}
                  onChange={(e) => setField(lang === "fr" ? "titleFr" : "titleEn", e.target.value)}
                  placeholder={lang === "fr" ? "Titre en français" : "English title"}
                  className="text-sm border-gray-200 rounded-xl font-semibold"
                />
              </div>

              {/* Content */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contenu {lang === "fr" ? "(Français)" : "(English)"}
                </label>
                <textarea
                  value={lang === "fr" ? (form.contentFr ?? "") : (form.contentEn ?? "")}
                  onChange={(e) => setField(lang === "fr" ? "contentFr" : "contentEn", e.target.value)}
                  rows={10}
                  placeholder={lang === "fr" ? "Rédigez votre news ici…" : "Write your news here…"}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y font-sans"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                <Button
                  onClick={save}
                  disabled={saving || (!form.titleFr?.trim() && !form.titleEn?.trim())}
                  className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </Button>
                <Button variant="outline" onClick={close} className="rounded-xl border-gray-200 font-semibold">
                  <X className="h-4 w-4 mr-1" /> Annuler
                </Button>
                {!isNew && selected && (
                  <Button
                    variant="outline"
                    onClick={() => setDeleteConfirm(selected.id)}
                    className="ml-auto rounded-xl border-red-200 text-red-500 hover:bg-red-50 font-semibold"
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Supprimer
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm py-20">
            <div className="text-center space-y-3">
              <ImagePlus className="h-10 w-10 mx-auto opacity-20" />
              <p>Sélectionnez une news ou créez-en une nouvelle.</p>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <h3 className="font-bold text-gray-900">Supprimer cette news ?</h3>
            <p className="text-sm text-gray-500">Cette action est irréversible. La news et son image seront supprimées.</p>
            <div className="flex gap-2">
              <Button onClick={() => handleDelete(deleteConfirm)} className="bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl flex-1">
                <Trash2 className="h-4 w-4 mr-2" /> Supprimer
              </Button>
              <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="rounded-xl border-gray-200 flex-1">
                Annuler
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
