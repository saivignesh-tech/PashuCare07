"use client";

import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity,
  Calendar,
  MapPin,
  Phone,
  Plus,
  Printer,
  ShieldAlert,
  Syringe,
  Tag,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { Animal, DiseaseRecord } from "@/types/pashucare";

interface AnimalQRCardModalProps {
  animal: Animal | null;
  onClose: () => void;
}

const DISEASE_KEYS: DiseaseRecord["diseaseKey"][] = [
  "Fever",
  "FMD",
  "Mastitis",
  "HS",
  "BQ",
  "PPR",
  "Bloat",
  "TickFever",
];

export function AnimalQRCardModal({ animal, onClose }: AnimalQRCardModalProps) {
  const { t } = useLanguage();
  const { farmers, animals, addVaccination, addDiseaseRecord } = usePashuCare();

  const [showVacForm, setShowVacForm] = useState(false);
  const [vacName, setVacName] = useState("");
  const [vacDate, setVacDate] = useState("2026-12-09");
  const [vacNext, setVacNext] = useState("2027-06-09");

  const [showDisForm, setShowDisForm] = useState(false);
  const [disKey, setDisKey] = useState<DiseaseRecord["diseaseKey"]>("Fever");
  const [disSymptoms, setDisSymptoms] = useState("");
  const [disTreatment, setDisTreatment] = useState("");

  if (!animal) return null;

  // Always read latest state for this animal so new entries reflect immediately
  const liveAnimal = animals.find((a) => a.id === animal.id) ?? animal;
  const owner = farmers.find((f) => f.id === liveAnimal.farmerId);

  const qrPayload = JSON.stringify({
    platform: "PashuCare",
    earTagId: liveAnimal.earTagId,
    name: liveAnimal.name,
    species: liveAnimal.species,
    breed: liveAnimal.breed,
    age: liveAnimal.age,
    weightKg: liveAnimal.weightKg,
    owner: owner?.name ?? "Registered Farmer",
    village: owner ? `${owner.village}, ${owner.district}` : "",
    phone: owner?.phone ?? "",
    vaccinations: liveAnimal.vaccinations.map((v) => ({
      v: v.vaccineName,
      due: v.nextDueDate,
    })),
    diseases: liveAnimal.previousDiseases.map((d) => ({
      d: d.diseaseKey,
      date: d.date,
      status: d.status,
    })),
  });

  const handleAddVac = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacName.trim()) return;
    await addVaccination(liveAnimal.id, {
      vaccineName: vacName.trim(),
      dateAdministered: vacDate,
      nextDueDate: vacNext,
      administeredBy: "PashuCare Clinic Record",
    });
    setVacName("");
    setShowVacForm(false);
  };

  const handleAddDisease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disSymptoms.trim()) return;
    await addDiseaseRecord(liveAnimal.id, {
      diseaseKey: disKey,
      date: new Date().toISOString().slice(0, 10),
      symptoms: disSymptoms.trim(),
      treatment: disTreatment.trim() || "Under veterinary observation",
      status: "Active",
    });
    setDisSymptoms("");
    setDisTreatment("");
    setShowDisForm(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="no-print sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-[#14532D] px-2.5 py-1 font-mono text-xs font-bold text-white">
              {liveAnimal.earTagId}
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {liveAnimal.name} — {t(`species.${liveAnimal.species}`)} (
                {liveAnimal.breed})
              </h2>
              <p className="text-xs text-slate-500">
                {t("module2.qrCardTitle")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{t("module2.printCard")}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-12">
          {/* Left: Official QR Health Card */}
          <div className="md:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                    {t("module2.digitalIdHeader")}
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {liveAnimal.name}
                  </div>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#14532D]">
                  {t(`species.${liveAnimal.species}`)}
                </span>
              </div>

              <div className="my-5 flex justify-center rounded-xl border border-slate-200 bg-white p-4">
                <QRCodeSVG
                  value={qrPayload}
                  size={176}
                  level="M"
                  fgColor="#14532D"
                  bgColor="#FFFFFF"
                />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <Tag className="h-3.5 w-3.5" />
                    {t("module2.earTagId")}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {liveAnimal.earTagId}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-2 text-center">
                    <div className="text-[10px] text-slate-500">
                      {t("module2.breed")}
                    </div>
                    <div className="font-semibold text-slate-900">
                      {liveAnimal.breed}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 text-center">
                    <div className="text-[10px] text-slate-500">
                      {t("module2.age")}
                    </div>
                    <div className="font-semibold text-slate-900">
                      {liveAnimal.age}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2 text-center">
                    <div className="text-[10px] text-slate-500">
                      {t("module2.weight")}
                    </div>
                    <div className="font-semibold text-slate-900">
                      {liveAnimal.weightKg} {t("common.kg")}
                    </div>
                  </div>
                </div>

                {owner && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {t("module2.owner")}
                    </div>
                    <div className="mt-1 font-bold text-slate-900">
                      {owner.name}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-slate-600">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      <span>
                        {owner.village}, {owner.district}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-slate-600">
                      <Phone className="h-3 w-3 text-slate-400" />
                      <span>{owner.phone}</span>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                {t("module2.qrScanNote")}
              </p>
            </div>
          </div>

          {/* Right: Vaccination History & Previous Diseases */}
          <div className="space-y-6 md:col-span-7">
            {/* Vaccination History */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Syringe className="h-4 w-4 text-[#14532D]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {t("module2.vaccinationHistory")} (
                    {liveAnimal.vaccinations.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVacForm((v) => !v)}
                  className="no-print flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#14532D] hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t("module2.addVaccineEntry")}</span>
                </button>
              </div>

              {showVacForm && (
                <form
                  onSubmit={handleAddVac}
                  className="no-print mb-3 grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    required
                    value={vacName}
                    onChange={(e) => setVacName(e.target.value)}
                    placeholder={t("module2.vaccineName")}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                  />
                  <input
                    type="date"
                    value={vacDate}
                    onChange={(e) => setVacDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="date"
                      value={vacNext}
                      onChange={(e) => setVacNext(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#14532D]"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      +
                    </button>
                  </div>
                </form>
              )}

              {liveAnimal.vaccinations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {t("module2.noVaccinations")}
                </p>
              ) : (
                <div className="space-y-2">
                  {liveAnimal.vaccinations.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {v.vaccineName}
                        </div>
                        <div className="mt-0.5 text-slate-500">
                          {t("module2.dateAdministered")}: {v.dateAdministered}
                          {v.administeredBy ? ` • ${v.administeredBy}` : ""}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-semibold text-[#D97706]">
                        <Calendar className="h-3 w-3" />
                        {t("module2.nextDueDate")}: {v.nextDueDate}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Previous Diseases / Medical Log */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#DC2626]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {t("module2.previousDiseases")} (
                    {liveAnimal.previousDiseases.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDisForm((v) => !v)}
                  className="no-print flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-[#D97706] hover:bg-amber-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t("module2.addDiseaseEntry")}</span>
                </button>
              </div>

              {showDisForm && (
                <form
                  onSubmit={handleAddDisease}
                  className="no-print mb-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      value={disKey}
                      onChange={(e) =>
                        setDisKey(
                          e.target.value as DiseaseRecord["diseaseKey"]
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                    >
                      {DISEASE_KEYS.map((key) => (
                        <option key={key} value={key}>
                          {t(`vetTerms.${key}`)}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={disSymptoms}
                      onChange={(e) => setDisSymptoms(e.target.value)}
                      placeholder={t("module2.symptoms")}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={disTreatment}
                      onChange={(e) => setDisTreatment(e.target.value)}
                      placeholder={t("module2.treatment")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {t("module2.saveAnimal")}
                    </button>
                  </div>
                </form>
              )}

              {liveAnimal.previousDiseases.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {t("module2.noDiseases")}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {liveAnimal.previousDiseases.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldAlert
                            className={`h-3.5 w-3.5 ${
                              d.status === "Active"
                                ? "text-[#DC2626]"
                                : "text-[#14532D]"
                            }`}
                          />
                          <span className="font-bold text-slate-900">
                            {t(`vetTerms.${d.diseaseKey}`)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500">{d.date}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              d.status === "Active"
                                ? "bg-red-100 text-[#DC2626]"
                                : "bg-emerald-100 text-[#14532D]"
                            }`}
                          >
                            {t(`module2.diseaseStatus.${d.status}`)}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-slate-700">{d.symptoms}</p>
                      <p className="mt-1 text-slate-500">
                        <span className="font-semibold">
                          {t("module2.treatment")}:
                        </span>{" "}
                        {d.treatment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
