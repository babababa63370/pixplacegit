import { useState, useEffect, useRef, useCallback } from "react";
import { Plus, Trash2, Save, X, ChevronUp, ChevronDown, FileText, Globe, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type Article = {
  id: number;
  slug: string;
  category: string;
  titleFr: string;
  titleEn: string;
  excerptFr: string;
  excerptEn: string;
  contentFr: string;
  contentEn: string;
  readTime: string;
  sortOrder: number;
};

type Category = {
  id: number;
  slug: string;
  name: string;
  nameFr: string;
  nameEn: string;
  iconColor: string;
  sortOrder: number;
};

const TOOLBAR = [
  { label: "G", title: "Gras (**text**)", before: "**", after: "**" },
  { label: "I", title: "Italique (*text*)", before: "*", after: "*", italic: true },
  { label: "H2", title: "Titre H2", line: "## " },
  { label: "H3", title: "Titre H3", line: "### " },
  { label: "—", title: "Liste à puces (- item)", line: "- " },
  { label: "1.", title: "Liste numérotée (1. item)", line: "1. " },
  { label: "❝", title: "Citation (> text)", line: "> " },
  { label: "</>", title: "Code inline (`code`)", before: "`", after: "`" },
];

function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ToolbarButton({ item, textareaRef, getValue, setValue }: {
  item: typeof TOOLBAR[0];
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  getValue: () => string;
  setValue: (v: string) => void;
}) {
  function handleClick() {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const text = getValue();
    let next = text;
    let cursorStart = start;
    let cursorEnd = end;

    if (item.line) {
      const lineStart = text.lastIndexOf("\n", start - 1) + 1;
      next = text.slice(0, lineStart) + item.line + text.slice(lineStart);
      cursorStart = start + item.line.length;
      cursorEnd = end + item.line.length;
    } else if (item.before && item.after) {
      const selected = text.slice(start, end) || "texte";
      next = text.slice(0, start) + item.before + selected + item.after + text.slice(end);
      cursorStart = start + item.before.length;
      cursorEnd = cursorStart + selected.length;
    }

    setValue(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  return (
    <button
      type="button"
      title={item.title}
      onClick={handleClick}
      className={`px-2.5 py-1 text-xs font-mono rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 transition-colors ${item.italic ? "italic" : ""}`}
    >
      {item.label}
    </button>
  );
}

function ContentEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const getValue = useCallback(() => value, [value]);
  const setValue = useCallback((v: string) => onChange(v), [onChange]);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 border border-gray-200 rounded-t-xl border-b-0">
        {TOOLBAR.map((item) => (
          <ToolbarButton key={item.title} item={item} textareaRef={ref} getValue={getValue} setValue={setValue} />
        ))}
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={14}
        className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-b-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
      />
    </div>
  );
}

/* ─── Hex Color Picker ──────────────────────────────────── */
function HexColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [text, setText] = useState(value);

  useEffect(() => { setText(value); }, [value]);

  function handleText(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    setText(v);
    if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v);
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative shrink-0">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#6b7280"}
          onChange={(e) => { onChange(e.target.value); setText(e.target.value); }}
          className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white"
          style={{ appearance: "none" }}
        />
      </div>
      <Input
        value={text}
        onChange={handleText}
        maxLength={7}
        placeholder="#rrggbb"
        className="text-xs font-mono border-gray-200 rounded-lg w-28"
      />
      <div
        className="w-6 h-6 rounded-full border border-gray-200 shrink-0"
        style={{ background: /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#6b7280" }}
      />
    </div>
  );
}

/* ─── Category Row ──────────────────────────────────────── */
function CategoryRow({
  cat,
  token,
  onSaved,
  onDeleted,
}: {
  cat: Category;
  token: string | null;
  onSaved: (updated: Category) => void;
  onDeleted: (slug: string) => void;
}) {
  const [nameFr, setNameFr] = useState(cat.nameFr || cat.name);
  const [nameEn, setNameEn] = useState(cat.nameEn || cat.name);
  const [color, setColor] = useState(cat.iconColor);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const dirty = nameFr !== (cat.nameFr || cat.name) || nameEn !== (cat.nameEn || cat.name) || color !== cat.iconColor;

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/wiki/categories/${cat.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nameFr, nameEn, iconColor: color }),
      });
      if (res.ok) {
        const updated = await res.json() as Category;
        onSaved(updated);
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/wiki/categories/${cat.slug}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) onDeleted(cat.slug);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
          <span className="text-xs font-mono text-gray-400 w-20 shrink-0">{cat.slug}</span>
          <div className="flex gap-2 flex-1 min-w-0">
            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">🇫🇷 FR</label>
              <Input
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                className="text-sm border-gray-200 rounded-lg mt-0.5"
                placeholder="Nom en français"
              />
            </div>
            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">🇬🇧 EN</label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="text-sm border-gray-200 rounded-lg mt-0.5"
                placeholder="Name in English"
              />
            </div>
          </div>
          <div className="shrink-0">
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Couleur</label>
            <div className="mt-0.5">
              <HexColorPicker value={color} onChange={setColor} />
            </div>
          </div>
          <div className="flex flex-col gap-1 shrink-0">
            <Button
              onClick={save}
              disabled={!dirty || saving}
              size="sm"
              className={`rounded-lg font-semibold text-xs transition-all ${
                saved
                  ? "bg-green-500 hover:bg-green-500 text-white"
                  : "bg-primary hover:bg-primary/90 text-white"
              } disabled:opacity-40`}
            >
              {saved ? "✓ Sauvegardé" : saving ? "…" : <><Save className="h-3 w-3 mr-1" />Sauvegarder</>}
            </Button>
            {cat.slug !== "uncategorized" && (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center justify-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors py-1"
                title="Supprimer la catégorie"
              >
                <Trash2 className="h-3 w-3" /> Supprimer
              </button>
            )}
            {cat.slug === "uncategorized" && (
              <span className="text-[10px] text-gray-400 italic text-center leading-tight">
                Protégée
              </span>
            )}
          </div>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <h3 className="font-bold text-gray-900">Supprimer « {cat.nameFr || cat.name} » ?</h3>
            <p className="text-sm text-gray-500">Cette catégorie sera supprimée définitivement. Les articles qui lui sont rattachés seront automatiquement déplacés vers <strong>Non classé</strong>.</p>
            <div className="flex gap-2">
              <Button onClick={handleDelete} disabled={deleting} className="bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl flex-1">
                <Trash2 className="h-4 w-4 mr-2" /> {deleting ? "…" : "Supprimer"}
              </Button>
              <Button variant="outline" onClick={() => setConfirmDelete(false)} className="rounded-xl border-gray-200 flex-1">
                Annuler
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const EMPTY_FORM = (): Partial<Article> => ({
  slug: "",
  category: "survival",
  titleFr: "",
  titleEn: "",
  excerptFr: "",
  excerptEn: "",
  contentFr: "",
  contentEn: "",
  readTime: "5 min",
});

export default function AdminWiki() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Article | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<Partial<Article>>(EMPTY_FORM());
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [slugManual, setSlugManual] = useState(false);
  const [tab, setTab] = useState<"articles" | "categories">("articles");
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatNameFr, setNewCatNameFr] = useState("");
  const [newCatNameEn, setNewCatNameEn] = useState("");
  const [newCatColor, setNewCatColor] = useState("#6b7280");
  const [newCatSaving, setNewCatSaving] = useState(false);
  const [newCatError, setNewCatError] = useState("");

  const token = getToken();

  async function loadArticles() {
    const res = await fetch("/api/admin/wiki/articles", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setArticles(await res.json() as Article[]);
    setLoading(false);
  }

  async function loadCategories() {
    const res = await fetch("/api/admin/wiki/categories", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setCategories(await res.json() as Category[]);
  }

  async function createCategory() {
    if (!newCatNameFr.trim()) return;
    setNewCatSaving(true);
    setNewCatError("");
    try {
      const res = await fetch("/api/admin/wiki/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nameFr: newCatNameFr.trim(), nameEn: newCatNameEn.trim() || newCatNameFr.trim(), iconColor: newCatColor }),
      });
      if (res.ok) {
        const created = await res.json() as Category;
        setCategories((prev) => [...prev, created]);
        setNewCatNameFr("");
        setNewCatNameEn("");
        setNewCatColor("#6b7280");
        setNewCatOpen(false);
      } else {
        const err = await res.json() as { error?: string };
        setNewCatError(err.error ?? "Erreur lors de la création");
      }
    } finally {
      setNewCatSaving(false);
    }
  }

  useEffect(() => {
    Promise.all([loadArticles(), loadCategories()]);
  }, []);

  function openNew() {
    setSelected(null);
    setIsNew(true);
    setForm(EMPTY_FORM());
    setSlugManual(false);
  }

  function openEdit(article: Article) {
    setSelected(article);
    setIsNew(false);
    setForm({ ...article });
    setSlugManual(true);
  }

  function closeEditor() {
    setSelected(null);
    setIsNew(false);
    setForm(EMPTY_FORM());
  }

  function setField<K extends keyof Article>(key: K, value: Article[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "titleFr" && !slugManual && isNew) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  async function save() {
    if (!form.titleFr?.trim() || !form.slug?.trim()) return;
    setSaving(true);
    try {
      const url = isNew ? "/api/admin/wiki/articles" : `/api/admin/wiki/articles/${selected!.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        await loadArticles();
        closeEditor();
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteArticle(id: number) {
    await fetch(`/api/admin/wiki/articles/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setDeleteConfirm(null);
    if (selected?.id === id) closeEditor();
    await loadArticles();
  }

  async function move(article: Article, dir: "up" | "down") {
    const samecat = articles.filter((a) => a.category === article.category).sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = samecat.findIndex((a) => a.id === article.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= samecat.length) return;
    const other = samecat[swapIdx];
    await Promise.all([
      fetch(`/api/admin/wiki/articles/${article.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sortOrder: other.sortOrder }),
      }),
      fetch(`/api/admin/wiki/articles/${other.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sortOrder: article.sortOrder }),
      }),
    ]);
    await loadArticles();
  }

  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c]));

  const grouped = Object.fromEntries(
    categories.map((cat) => [
      cat.slug,
      articles.filter((a) => a.category === cat.slug).sort((a, b) => a.sortOrder - b.sortOrder),
    ])
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-7 w-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Wiki</h2>
          <p className="text-gray-500 text-sm">{articles.length} article{articles.length > 1 ? "s" : ""} · {categories.length} catégorie{categories.length > 1 ? "s" : ""}</p>
        </div>
        {tab === "articles" && (
          <Button onClick={openNew} className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl">
            <Plus className="h-4 w-4 mr-2" /> Nouvel article
          </Button>
        )}
        {tab === "categories" && (
          <Button onClick={() => { setNewCatOpen(true); setNewCatError(""); }} className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl">
            <Plus className="h-4 w-4 mr-2" /> Nouvelle catégorie
          </Button>
        )}
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl w-fit">
        <button
          onClick={() => setTab("articles")}
          className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-lg transition-all ${
            tab === "articles" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> Articles
        </button>
        <button
          onClick={() => setTab("categories")}
          className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-lg transition-all ${
            tab === "categories" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Tag className="h-3.5 w-3.5" /> Catégories
        </button>
      </div>

      {/* ── CATEGORIES TAB ── */}
      {tab === "categories" && (
        <div className="space-y-3 max-w-2xl">
          <p className="text-sm text-gray-500">Modifie le nom affiché et la couleur de l'icône de chaque catégorie.</p>
          {categories.map((cat) => (
            <CategoryRow
              key={cat.slug}
              cat={cat}
              token={token}
              onSaved={(updated) =>
                setCategories((prev) => prev.map((c) => (c.slug === updated.slug ? updated : c)))
              }
              onDeleted={(slug) =>
                setCategories((prev) => prev.filter((c) => c.slug !== slug))
              }
            />
          ))}
        </div>
      )}

      {/* ── NEW CATEGORY MODAL ── */}
      {newCatOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-lg">Nouvelle catégorie</h3>
              <button onClick={() => setNewCatOpen(false)} className="text-gray-400 hover:text-gray-700 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">🇫🇷 Nom (Français)</label>
                <Input
                  value={newCatNameFr}
                  onChange={(e) => setNewCatNameFr(e.target.value)}
                  placeholder="Ex: Économie"
                  className="text-sm border-gray-200 rounded-xl"
                  onKeyDown={(e) => e.key === "Enter" && createCategory()}
                  autoFocus
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">🇬🇧 Name (English)</label>
                <Input
                  value={newCatNameEn}
                  onChange={(e) => setNewCatNameEn(e.target.value)}
                  placeholder="Ex: Economy"
                  className="text-sm border-gray-200 rounded-xl"
                  onKeyDown={(e) => e.key === "Enter" && createCategory()}
                />
              </div>
            </div>
            {newCatNameFr.trim() && (
              <p className="text-xs text-gray-400 font-mono -mt-2">
                slug : {newCatNameFr.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}
              </p>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Couleur de l'icône</label>
              <HexColorPicker value={newCatColor} onChange={setNewCatColor} />
            </div>

            {newCatError && (
              <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{newCatError}</p>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                onClick={createCategory}
                disabled={!newCatNameFr.trim() || newCatSaving}
                className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl flex-1"
              >
                <Plus className="h-4 w-4 mr-2" />
                {newCatSaving ? "Création…" : "Créer la catégorie"}
              </Button>
              <Button variant="outline" onClick={() => setNewCatOpen(false)} className="rounded-xl border-gray-200">
                Annuler
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── ARTICLES TAB ── */}
      {tab === "articles" && (
        <div className="flex gap-4 items-start">
          {/* Left: article list */}
          <div className="w-72 shrink-0 space-y-3">
            {categories.map((cat) => {
              const catArticles = grouped[cat.slug] ?? [];
              const color = cat.iconColor;
              return (
                <div key={cat.slug} className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 flex items-center justify-between bg-gray-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color }}>{cat.nameFr || cat.name}</span>
                    </div>
                    <span className="text-xs text-gray-400">{catArticles.length}</span>
                  </div>
                  {catArticles.length === 0 ? (
                    <p className="text-xs text-gray-400 px-3 py-2">Aucun article</p>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {catArticles.map((article, i) => (
                        <div
                          key={article.id}
                          className={`flex items-center gap-1 px-2 py-2 hover:bg-gray-50 transition-colors group ${selected?.id === article.id ? "bg-primary/5 border-l-2 border-primary" : ""}`}
                        >
                          <FileText className="h-3 w-3 text-gray-300 shrink-0" />
                          <button
                            className="flex-1 text-left text-xs text-gray-700 font-medium truncate ml-1 hover:text-primary"
                            onClick={() => openEdit(article)}
                          >
                            {article.titleFr || article.slug}
                          </button>
                          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => move(article, "up")}
                              disabled={i === 0}
                              className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-20"
                            >
                              <ChevronUp className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => move(article, "down")}
                              disabled={i === catArticles.length - 1}
                              className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-20"
                            >
                              <ChevronDown className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(article.id)}
                              className="p-0.5 text-gray-300 hover:text-red-500"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: editor */}
          {(isNew || selected) ? (
            <div className="flex-1 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
                <span className="font-semibold text-sm text-gray-800">
                  {isNew ? "Nouvel article" : `Modifier : ${selected?.titleFr || selected?.slug}`}
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden text-xs font-semibold">
                    <button
                      onClick={() => setLang("fr")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${lang === "fr" ? "bg-primary text-white" : "text-gray-500 hover:text-gray-800"}`}
                    >
                      <Globe className="h-3 w-3" /> FR
                    </button>
                    <button
                      onClick={() => setLang("en")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${lang === "en" ? "bg-primary text-white" : "text-gray-500 hover:text-gray-800"}`}
                    >
                      <Globe className="h-3 w-3" /> EN
                    </button>
                  </div>
                  <button onClick={closeEditor} className="text-gray-400 hover:text-gray-700 p-1">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto max-h-[calc(100vh-280px)]">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1 space-y-1">
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Catégorie</label>
                    <select
                      value={form.category ?? categories[0]?.slug ?? ""}
                      onChange={(e) => setField("category", e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      {categories.map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-1 space-y-1">
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Slug URL</label>
                    <Input
                      value={form.slug ?? ""}
                      onChange={(e) => { setSlugManual(true); setField("slug", e.target.value); }}
                      placeholder="mon-article"
                      className="text-sm border-gray-200 rounded-xl"
                    />
                  </div>
                  <div className="col-span-1 space-y-1">
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Temps de lecture</label>
                    <Input
                      value={form.readTime ?? ""}
                      onChange={(e) => setField("readTime", e.target.value)}
                      placeholder="5 min"
                      className="text-sm border-gray-200 rounded-xl"
                    />
                  </div>
                </div>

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

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Extrait {lang === "fr" ? "(Français)" : "(English)"}
                  </label>
                  <textarea
                    value={lang === "fr" ? (form.excerptFr ?? "") : (form.excerptEn ?? "")}
                    onChange={(e) => setField(lang === "fr" ? "excerptFr" : "excerptEn", e.target.value)}
                    rows={2}
                    placeholder={lang === "fr" ? "Courte description visible sur la page Wiki" : "Short description visible on the Wiki page"}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contenu {lang === "fr" ? "(Français — Markdown)" : "(English — Markdown)"}
                  </label>
                  <ContentEditor
                    value={lang === "fr" ? (form.contentFr ?? "") : (form.contentEn ?? "")}
                    onChange={(v) => setField(lang === "fr" ? "contentFr" : "contentEn", v)}
                    placeholder={lang === "fr" ? "## Introduction\n\nÉcrivez votre article ici…" : "## Introduction\n\nWrite your article here…"}
                  />
                </div>

                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <Button
                    onClick={save}
                    disabled={saving || !form.titleFr?.trim() || !form.slug?.trim()}
                    className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? "Enregistrement…" : "Enregistrer"}
                  </Button>
                  <Button variant="outline" onClick={closeEditor} className="rounded-xl border-gray-200 font-semibold">
                    <X className="h-4 w-4 mr-1" /> Annuler
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm py-20">
              <div className="text-center space-y-3">
                <FileText className="h-10 w-10 mx-auto opacity-20" />
                <p>Sélectionnez un article ou créez-en un nouveau.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <h3 className="font-bold text-gray-900">Supprimer cet article ?</h3>
            <p className="text-sm text-gray-500">Cette action est irréversible. L'article sera définitivement supprimé.</p>
            <div className="flex gap-2">
              <Button onClick={() => deleteArticle(deleteConfirm)} className="bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl flex-1">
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
