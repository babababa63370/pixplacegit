import { useState, useEffect, useRef, useCallback } from "react";
import { Plus, Trash2, Save, X, Eye, EyeOff, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

type LegalPage = {
  id: number;
  slug: string;
  titleFr: string;
  titleEn: string;
  contentFr: string;
  contentEn: string;
  published: boolean;
  sortOrder: number;
  updatedAt: string;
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

function ContentEditor({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const getValue = useCallback(() => value, [value]);
  const setValue = useCallback((v: string) => onChange(v), [onChange]);
  return (
    <div className="space-y-0">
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

const EMPTY_FORM = (): Partial<LegalPage> => ({
  titleFr: "", titleEn: "", contentFr: "", contentEn: "", published: true, sortOrder: 0,
});

export default function AdminLegal() {
  const [pages, setPages] = useState<LegalPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<LegalPage | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState<Partial<LegalPage>>(EMPTY_FORM());
  const [langTab, setLangTab] = useState<"fr" | "en">("fr");
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [error, setError] = useState("");

  const token = getToken();

  async function loadPages() {
    const res = await fetch("/api/admin/legal/pages", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const data = await res.json() as LegalPage[];
      setPages(data);
    }
    setLoading(false);
  }

  useEffect(() => { loadPages(); }, []);

  function selectPage(p: LegalPage) {
    setSelected(p);
    setIsNew(false);
    setForm({ titleFr: p.titleFr, titleEn: p.titleEn, contentFr: p.contentFr, contentEn: p.contentEn, published: p.published, sortOrder: p.sortOrder });
    setError("");
    setLangTab("fr");
  }

  function startNew() {
    setSelected(null);
    setIsNew(true);
    setForm(EMPTY_FORM());
    setError("");
    setLangTab("fr");
  }

  function cancel() {
    setSelected(null);
    setIsNew(false);
    setForm(EMPTY_FORM());
    setError("");
  }

  async function save() {
    if (!form.titleFr?.trim()) { setError("Le titre français est requis."); return; }
    setSaving(true);
    setError("");
    try {
      const url = isNew ? "/api/admin/legal/pages" : `/api/admin/legal/pages/${selected!.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json() as { error?: string };
        setError(d.error ?? "Erreur lors de la sauvegarde");
        return;
      }
      await loadPages();
      cancel();
    } finally {
      setSaving(false);
    }
  }

  async function deletePage(id: number) {
    await fetch(`/api/admin/legal/pages/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setDeleteConfirm(null);
    if (selected?.id === id) cancel();
    await loadPages();
  }

  function slugPreview(titleFr: string) {
    return titleFr.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  const editing = isNew || selected !== null;

  return (
    <div className="flex gap-6 h-full">
      {/* Left panel — page list */}
      <div className="w-64 shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-gray-800">Pages légales</h2>
          <Button size="sm" onClick={startNew} className="h-8 px-3 text-xs gap-1">
            <Plus className="h-3.5 w-3.5" /> Nouvelle
          </Button>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : pages.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p>Aucune page légale</p>
            <p className="text-xs mt-1">Cliquez sur "Nouvelle" pour commencer</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {pages.map((p) => (
              <div
                key={p.id}
                onClick={() => selectPage(p)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer group ${
                  selected?.id === p.id
                    ? "bg-primary/5 border-primary/30 text-primary"
                    : "bg-white border-gray-200 hover:border-gray-300 text-gray-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm truncate">{p.titleFr || p.titleEn}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {!p.published && (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium">Brouillon</span>
                    )}
                    {deleteConfirm === p.id ? (
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => deletePage(p.id)} className="text-red-600 hover:text-red-700 p-0.5">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setDeleteConfirm(null)} className="text-gray-400 hover:text-gray-600 p-0.5">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirm(p.id); }}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 p-0.5 transition-opacity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 font-mono">/{p.slug}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right panel — editor */}
      <div className="flex-1 min-w-0">
        {!editing ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
            <FileText className="h-12 w-12 mb-3 opacity-20" />
            <p className="text-sm">Sélectionnez une page ou créez-en une nouvelle</p>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">{isNew ? "Nouvelle page légale" : "Modifier la page"}</h3>
              <button onClick={cancel} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>
            )}

            {/* Titles row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-blue-100 text-blue-600 text-[10px] font-bold">FR</span>
                  Titre *
                </label>
                <Input
                  value={form.titleFr ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, titleFr: e.target.value }))}
                  placeholder="Ex: Mentions légales"
                  className="bg-gray-50 border-gray-200"
                />
                {form.titleFr && (
                  <p className="text-xs text-gray-400 font-mono">/legal/{slugPreview(form.titleFr)}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-red-100 text-red-600 text-[10px] font-bold">EN</span>
                  Title
                </label>
                <Input
                  value={form.titleEn ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))}
                  placeholder="Ex: Legal notice"
                  className="bg-gray-50 border-gray-200"
                />
              </div>
            </div>

            {/* Ordre + lang tab */}
            <div className="flex items-center gap-4">
              <div className="space-y-1.5 w-36">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Ordre</label>
                <Input
                  type="number"
                  value={form.sortOrder ?? 0}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                  className="bg-gray-50 border-gray-200"
                  min={0}
                />
              </div>
              <div className="flex-1 flex justify-end">
                <div className="inline-flex rounded-xl border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setLangTab("fr")}
                    className={`px-4 py-1.5 text-sm font-medium transition-colors ${langTab === "fr" ? "bg-blue-600 text-white" : "bg-white text-gray-500 hover:bg-gray-50"}`}
                  >
                    🇫🇷 Français
                  </button>
                  <button
                    type="button"
                    onClick={() => setLangTab("en")}
                    className={`px-4 py-1.5 text-sm font-medium transition-colors ${langTab === "en" ? "bg-red-600 text-white" : "bg-white text-gray-500 hover:bg-gray-50"}`}
                  >
                    🇬🇧 English
                  </button>
                </div>
              </div>
            </div>

            {/* Content editor — per language */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Contenu — {langTab === "fr" ? "Français" : "English"} (Markdown)
              </label>
              {langTab === "fr" ? (
                <ContentEditor
                  key="fr"
                  value={form.contentFr ?? ""}
                  onChange={(v) => setForm((f) => ({ ...f, contentFr: v }))}
                  placeholder="Contenu en français..."
                />
              ) : (
                <ContentEditor
                  key="en"
                  value={form.contentEn ?? ""}
                  onChange={(v) => setForm((f) => ({ ...f, contentEn: v }))}
                  placeholder="Content in English..."
                />
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, published: !f.published }))}
                className={`flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
                  form.published
                    ? "bg-green-50 text-green-700 hover:bg-green-100"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                {form.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                {form.published ? "Publié" : "Brouillon"}
              </button>

              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={cancel} className="text-gray-500">
                  Annuler
                </Button>
                <Button size="sm" onClick={save} disabled={saving} className="gap-1.5">
                  {saving ? (
                    <span className="flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Sauvegarde…
                    </span>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      Sauvegarder
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
