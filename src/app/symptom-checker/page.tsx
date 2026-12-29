"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Cpu,
  ImagePlus,
  Send,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Tag,
  X,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VoiceInputButton } from "@/components/VoiceInputButton";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { AiTriageResponse, SymptomKey } from "@/types/pashucare";

const SYMPTOM_KEYS: SymptomKey[] = [
  "fever",
  "lossOfAppetite",
  "skinInfection",
  "coughBreathing",
  "limpingHoof",
  "milkDropUdder",
];

export default function SymptomCheckerPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const {
    isHydrated,
    animals,
    farmers,
    activeFarmerId,
    setRole,
    setConsultationDraft,
  } = usePashuCare();

  const [selectedAnimalId, setSelectedAnimalId] = useState<string>("");
  const [selectedSymptoms, setSelectedSymptoms] = useState<SymptomKey[]>([]);
  const [notes, setNotes] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AiTriageResponse | null>(null);

  const myAnimals = useMemo(
    () => animals.filter((a) => a.farmerId === activeFarmerId),
    [animals, activeFarmerId]
  );

  const activeAnimal = useMemo(() => {
    if (selectedAnimalId) {
      return myAnimals.find((a) => a.id === selectedAnimalId) ?? myAnimals[0];
    }
    return myAnimals[0];
  }, [myAnimals, selectedAnimalId]);

  const owner = useMemo(
    () => farmers.find((f) => f.id === activeAnimal?.farmerId),
    [farmers, activeAnimal]
  );

  const toggleSymptom = (key: SymptomKey) => {
    setSelectedSymptoms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
    setErrorMsg(null);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoPreview(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAnimal) return;
    if (selectedSymptoms.length === 0 && !photoPreview) {
      setErrorMsg(t("aiChecker.selectAtLeastOne"));
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/ai-triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animal: {
            name: activeAnimal.name,
            species: activeAnimal.species,
            breed: activeAnimal.breed,
            age: activeAnimal.age,
            weightKg: activeAnimal.weightKg,
          },
          symptoms: selectedSymptoms,
          notes: notes.trim(),
          language,
          imageBase64: photoPreview ?? undefined,
        }),
      });
      if (!res.ok) {
        throw new Error("Triage request failed");
      }
      const data = (await res.json()) as AiTriageResponse;
      setResult(data);
    } catch {
      setErrorMsg(t("common.analyzeError"));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleEscalate = () => {
    if (!activeAnimal || !result) return;
    const symptomLabels = selectedSymptoms
      .map((k) => t(`aiChecker.symptoms.${k}`))
      .join(", ");
    const conditionsSummary = result.conditions
      .map((c) => `${c.name} (${c.confidence})`)
      .join("; ");

    const composedSummary = [
      symptomLabels ? `Symptoms: ${symptomLabels}` : "",
      notes.trim() ? `Notes: ${notes.trim()}` : "",
      `AI Triage [${result.urgency}]: ${conditionsSummary}`,
      result.summary ? `Summary: ${result.summary}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    setConsultationDraft({
      animalId: activeAnimal.id,
      urgency: result.mappedUrgency,
      symptomKey: result.primaryConditionKey,
      symptomsSummary: composedSummary,
    });
    setRole("farmer");
    router.push("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              onClick={() => setRole("farmer")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("aiChecker.backToPortal")}</span>
            </Link>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Sparkles className="h-6 w-6 text-[#14532D]" />
              <span>{t("aiChecker.pageTitle")}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {t("aiChecker.pageSubtitle")}
            </p>
          </div>
        </div>

        {/* Mandatory Non-Dismissible Red Disclaimer Banner */}
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-300 bg-[#FEF2F2] px-4 py-3.5 text-sm font-bold text-[#DC2626] shadow-2xs"
        >
          <AlertOctagon className="h-5 w-5 shrink-0" />
          <span>{t("aiChecker.disclaimerBanner")}</span>
        </div>

        {!isHydrated ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {t("common.loading")}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Form: Animal + Symptoms + Photo */}
            <form
              onSubmit={handleAnalyze}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7"
            >
              {/* Step 1: Select Animal */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("aiChecker.selectAnimal")}
                </label>
                {myAnimals.length === 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
                    {t("aiChecker.noAnimalsYet")}
                  </div>
                ) : (
                  <select
                    value={activeAnimal?.id ?? ""}
                    onChange={(e) => {
                      setSelectedAnimalId(e.target.value);
                      setResult(null);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                  >
                    {myAnimals.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} — {t(`species.${a.species}`)} ({a.breed}) [
                        {a.earTagId}]
                      </option>
                    ))}
                  </select>
                )}

                {activeAnimal && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs">
                    <span className="font-bold text-[#14532D]">
                      {t("aiChecker.autoLoadedInfo")}:
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 border border-slate-200">
                      {t(`species.${activeAnimal.species}`)}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 border border-slate-200">
                      {activeAnimal.breed}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 border border-slate-200">
                      {activeAnimal.age}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono font-semibold text-slate-700 border border-slate-200">
                      <Tag className="h-3 w-3 text-slate-400" />
                      {activeAnimal.earTagId}
                    </span>
                    {owner && (
                      <span className="text-slate-600">
                        • {owner.name} ({owner.village})
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2: Toggle Key Symptoms */}
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("aiChecker.toggleSymptoms")}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {SYMPTOM_KEYS.map((key) => {
                    const active = selectedSymptoms.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleSymptom(key)}
                        aria-pressed={active}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-all ${
                          active
                            ? "border-[#14532D] bg-[#14532D] text-white shadow-xs"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40"
                        }`}
                      >
                        <span>{t(`aiChecker.symptoms.${key}`)}</span>
                        <span
                          className={`ml-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-emerald-300 bg-white text-[#14532D]"
                              : "border-slate-300 bg-white text-transparent"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Optional Photo Upload */}
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("aiChecker.photoUploadTitle")}
                </div>
                <p className="mb-2.5 text-xs text-slate-500">
                  {t("aiChecker.photoUploadHint")}
                </p>

                {!photoPreview ? (
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center transition-colors hover:border-[#14532D] hover:bg-emerald-50/30">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#14532D] shadow-2xs border border-slate-200">
                      <Camera className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      <ImagePlus className="mr-1 inline h-3.5 w-3.5" />
                      {t("aiChecker.photoUploadTitle")}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt={photoName || "Uploaded livestock symptom"}
                        className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="text-xs">
                        <div className="font-bold text-[#14532D]">
                          {t("aiChecker.photoAttached")}
                        </div>
                        <div className="mt-0.5 text-slate-600">{photoName}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoPreview(null);
                        setPhotoName("");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{t("aiChecker.removePhoto")}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Additional Notes */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t("aiChecker.additionalNotes")}
                  </label>
                  <VoiceInputButton
                    onTranscript={(spoken) =>
                      setNotes((prev) =>
                        prev.trim() ? `${prev.trim()} ${spoken}` : spoken
                      )
                    }
                  />
                </div>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("aiChecker.additionalPlaceholder")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-[#DC2626]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isAnalyzing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0f3f22] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {isAnalyzing
                    ? t("aiChecker.analyzing")
                    : t("aiChecker.analyzeBtn")}
                </span>
              </button>
            </form>

            {/* Right Output Panel */}
            <div className="space-y-4 lg:col-span-5">
              {!result ? (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <Stethoscope className="mb-3 h-10 w-10 text-emerald-700/60" />
                  <h2 className="text-sm font-bold text-slate-900">
                    {t("aiChecker.resultTitle")}
                  </h2>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
                    {t("aiChecker.pageSubtitle")}
                  </p>
                </div>
              ) : (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  {/* Result Header + Source */}
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {t("aiChecker.resultTitle")}
                      </h2>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <Cpu className="h-3.5 w-3.5 text-[#14532D]" />
                        <span>
                          {result.source === "gemini"
                            ? t("aiChecker.sourceGemini")
                            : t("aiChecker.sourceFallback")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Urgency Badge */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {t("aiChecker.urgencyLabel")}
                    </div>
                    <div className="mt-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                          result.urgency === "Emergency"
                            ? "bg-[#DC2626] text-white"
                            : result.urgency === "Consult Vet Soon"
                            ? "bg-[#D97706] text-white"
                            : "bg-[#14532D] text-white"
                        }`}
                      >
                        {result.urgency === "Emergency" && (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        {t(`aiChecker.urgency.${result.urgency}`)}
                      </span>
                    </div>
                  </div>

                  {/* Top 2-3 Possible Conditions */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {t("aiChecker.possibleConditions")}
                    </div>
                    {result.conditions.map((cond, idx) => (
                      <div
                        key={`${cond.conditionKey}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">
                            {idx + 1}. {cond.name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              cond.confidence === "High"
                                ? "bg-emerald-100 text-[#14532D]"
                                : cond.confidence === "Moderate"
                                ? "bg-amber-100 text-[#D97706]"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {t(`aiChecker.confidence.${cond.confidence}`)}
                          </span>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-slate-600">
                          {cond.guidance}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Non-dismissible Reminder inside Card as well */}
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-[#DC2626]">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{t("aiChecker.disclaimerBanner")}</span>
                  </div>

                  {/* One-click Escalate to Online Consultation */}
                  <button
                    type="button"
                    onClick={handleEscalate}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D97706] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber-700"
                  >
                    <Send className="h-4 w-4" />
                    <span>{t("aiChecker.escalateBtn")}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
