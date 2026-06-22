import { useState, useEffect, useRef } from "react";
import { Upload, Trash2, Save, Server, Image as ImageIcon, Globe, Link as LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getToken(): string | null {
  return sessionStorage.getItem("pixplace_admin_token");
}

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

const STEP_LABELS: Record<number, { fr: string; en: string }> = {
  1: { fr: "Rejoindre le serveur", en: "Join the server" },
  2: { fr: "Créer ton compte", en: "Create your account" },
  3: { fr: "Choisir un mode", en: "Choose a game mode" },
  4: { fr: "Rejoindre la communauté", en: "Join the community" },
};
const STEP_ICONS = ["⛏️", "👤", "🗺️", "💬"];

export default function AdminPlayGuide() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<number, boolean>>({});
  const [uploadingImg, setUploadingImg] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  const [lang, setLang] = useState<"fr" | "en">("fr");
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    fetch("/api/play-guide")
      .then((r) => r.json())
      .then((d: Step[]) => { setSteps(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const updateField = (stepNum: number, field: keyof Step, value: string) => {
    setSteps((prev) => prev.map((s) => s.step === stepNum ? { ...s, [field]: value } : s));
  };

  const saveStep = async (stepNum: number) => {
    const step = steps.find((s) => s.step === stepNum);
    if (!step) return;
    setSaving((p) => ({ ...p, [stepNum]: true }));
    try {
      await fetch(`/api/admin/play-guide/steps/${stepNum}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({
          titleFr: step.titleFr,
          titleEn: step.titleEn,
          descriptionFr: step.descriptionFr,
          descriptionEn: step.descriptionEn,
          serverIp: step.serverIp,
          link: step.link,
        }),
      });
      setSaved((p) => ({ ...p, [stepNum]: true }));
      setTimeout(() => setSaved((p) => ({ ...p, [stepNum]: false })), 2000);
    } finally {
      setSaving((p) => ({ ...p, [stepNum]: false }));
    }
  };

  const uploadImage = async (stepNum: number, file: File) => {
    setUploadingImg((p) => ({ ...p, [stepNum]: true }));
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`/api/admin/play-guide/steps/${stepNum}/image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const data = await res.json() as { imagePath?: string };
      if (data.imagePath) {
        const bust = data.imagePath + "?t=" + Date.now();
        setSteps((prev) => prev.map((s) => s.step === stepNum ? { ...s, imagePath: bust } : s));
      }
    } finally {
      setUploadingImg((p) => ({ ...p, [stepNum]: false }));
    }
  };

  const deleteImage = async (stepNum: number) => {
    await fetch(`/api/admin/play-guide/steps/${stepNum}/image`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    setSteps((prev) => prev.map((s) => s.step === stepNum ? { ...s, imagePath: null } : s));
  };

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
          <h2 className="text-2xl font-bold mb-1 text-gray-900">Guide de connexion</h2>
          <p className="text-gray-500 text-sm">Personnalisez les 4 étapes de la popup "Rejoindre le serveur".</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {steps.map((step) => (
          <div key={step.step} className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Step header */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-black text-white shrink-0"
                style={{ background: "linear-gradient(135deg, #4ade80, #16a34a)" }}
              >
                {step.step}
              </span>
              <div>
                <p className="font-bold text-sm text-gray-900">
                  {STEP_ICONS[step.step - 1]}{" "}
                  {(lang === "fr" ? step.titleFr : step.titleEn) || STEP_LABELS[step.step][lang]}
                </p>
                <p className="text-xs text-gray-400">Étape {step.step} / 4</p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Image */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                  <ImageIcon className="inline w-3.5 h-3.5 mr-1" />Image
                </label>
                {step.imagePath ? (
                  <div className="relative rounded-xl overflow-hidden bg-gray-50" style={{ aspectRatio: "16/9" }}>
                    <img src={step.imagePath} alt={`Étape ${step.step}`} className="w-full h-full object-cover" />
                    <button
                      onClick={() => deleteImage(step.step)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-lg flex items-center justify-center bg-red-500 text-white hover:bg-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    className="rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors"
                    style={{ aspectRatio: "16/9" }}
                    onClick={() => fileRefs.current[step.step]?.click()}
                  >
                    {uploadingImg[step.step] ? (
                      <div className="h-6 w-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-gray-400" />
                        <p className="text-xs text-gray-400 font-medium">Cliquer pour uploader</p>
                        <p className="text-xs text-gray-300">PNG, JPG, WebP — max 5 Mo</p>
                      </>
                    )}
                  </div>
                )}
                <input
                  ref={(el) => { fileRefs.current[step.step] = el; }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadImage(step.step, file);
                    e.target.value = "";
                  }}
                />
                {step.imagePath && (
                  <button
                    onClick={() => fileRefs.current[step.step]?.click()}
                    className="mt-2 w-full text-xs text-gray-400 hover:text-gray-600 flex items-center justify-center gap-1 py-1"
                  >
                    <Upload className="w-3 h-3" /> Remplacer l'image
                  </button>
                )}
              </div>

              {/* Titre */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Titre — {lang === "fr" ? "Français" : "English"}
                </label>
                <Input
                  value={lang === "fr" ? step.titleFr : step.titleEn}
                  onChange={(e) => updateField(step.step, lang === "fr" ? "titleFr" : "titleEn", e.target.value)}
                  placeholder={STEP_LABELS[step.step][lang]}
                  className="bg-gray-50 border-gray-200 text-sm"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Description — {lang === "fr" ? "Français" : "English"}
                </label>
                <textarea
                  value={lang === "fr" ? step.descriptionFr : step.descriptionEn}
                  onChange={(e) =>
                    updateField(step.step, lang === "fr" ? "descriptionFr" : "descriptionEn", e.target.value)
                  }
                  rows={3}
                  placeholder={lang === "fr" ? "Texte explicatif en français…" : "Explanatory text in English…"}
                  className="w-full text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* IP (step 1 only) */}
              {step.step === 1 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <Server className="inline w-3.5 h-3.5 mr-1" />Adresse IP du serveur
                  </label>
                  <Input
                    value={step.serverIp ?? ""}
                    onChange={(e) => updateField(step.step, "serverIp", e.target.value)}
                    placeholder="play.pixplace.net"
                    className="bg-gray-50 border-gray-200 text-sm font-mono"
                  />
                </div>
              )}

              {/* Link */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <LinkIcon className="inline w-3.5 h-3.5 mr-1" />Lien (optionnel)
                </label>
                <Input
                  value={step.link ?? ""}
                  onChange={(e) => updateField(step.step, "link", e.target.value)}
                  placeholder="https://..."
                  type="url"
                  className="bg-gray-50 border-gray-200 text-sm"
                />
                <p className="text-xs text-gray-400">
                  Si renseigné, un bouton "En savoir plus" apparaîtra sur cette étape dans la popup.
                </p>
              </div>

              {/* Save button */}
              <Button
                onClick={() => saveStep(step.step)}
                disabled={saving[step.step]}
                size="sm"
                className="w-full"
                style={{ background: saved[step.step] ? "#16a34a" : undefined }}
              >
                {saving[step.step] ? (
                  <span className="flex items-center gap-2">
                    <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Enregistrement…
                  </span>
                ) : saved[step.step] ? (
                  "✓ Enregistré !"
                ) : (
                  <span className="flex items-center gap-2">
                    <Save className="w-3.5 h-3.5" /> Enregistrer
                  </span>
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
