"use client";

import React, { useState } from "react";
import { PlusCircle, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { DiseaseRecord, Species } from "@/types/pashucare";

interface AddAnimalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SPECIES_OPTIONS: Species[] = ["Buffalo", "Cow", "Goat", "Sheep"];
const DISEASE_KEYS: DiseaseRecord["diseaseKey"][] = [
  "Healthy",
  "Fever",
  "FMD",
  "Mastitis",
  "HS",
  "BQ",
  "PPR",
  "Bloat",
  "TickFever",
];

export function AddAnimalModal({ isOpen, onClose }: AddAnimalModalProps) {
  const { t } = useLanguage();
  const { activeFarmer, activeFarmerId, addAnimal } = usePashuCare();

  const [name, setName] = useState("");
  const [species, setSpecies] = useState<Species>("Cow");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [earTagId, setEarTagId] = useState("");

  // Optional initial vaccination & disease entry
  const [vaccineName, setVaccineName] = useState("FMD (Foot & Mouth Disease)");
  const [dateAdministered, setDateAdministered] = useState("2026-06-15");
  const [nextDueDate, setNextDueDate] = useState("2026-12-18");
  const [diseaseKey, setDiseaseKey] =
    useState<DiseaseRecord["diseaseKey"]>("Healthy");
  const [diseaseSymptoms, setDiseaseSymptoms] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !breed.trim() || !earTagId.trim()) return;

    const vaccinations = vaccineName.trim()
      ? [
          {
            id: `vac-${Date.now()}`,
            vaccineName: vaccineName.trim(),
            dateAdministered,
            nextDueDate,
            administeredBy: "Block Veterinary Dispensary",
          },
        ]
      : [];

    const previousDiseases =
      diseaseKey !== "Healthy"
        ? [
            {
              id: `dis-${Date.now()}`,
              diseaseKey,
              date: new Date().toISOString().slice(0, 10),
              symptoms:
                diseaseSymptoms.trim() || t(`vetTerms.${diseaseKey}`),
              treatment: "Recorded at animal intake",
              status: "Recovered" as const,
            },
          ]
        : [];

    await addAnimal({
      farmerId: activeFarmerId,
      name: name.trim(),
      species,
      breed: breed.trim(),
      age: age.trim() || "2 yrs",
      weightKg: Number(weightKg) || 120,
      earTagId: earTagId.trim().toUpperCase(),
      vaccinations,
      previousDiseases,
    });

    setName("");
    setBreed("");
    setAge("");
    setWeightKg("");
    setEarTagId("");
    setDiseaseSymptoms("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-[#14532D]">
              <PlusCircle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              {t("module2.addTitle")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("module2.owner")}
              </label>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-sm font-semibold text-[#14532D]">
                {activeFarmer
                  ? `${activeFarmer.name} (${activeFarmer.village})`
                  : activeFarmerId}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("module2.earTagId")} *
              </label>
              <input
                type="text"
                required
                value={earTagId}
                onChange={(e) => setEarTagId(e.target.value)}
                placeholder={t("module2.earTagPlaceholder")}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm uppercase text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("module2.animalName")} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("module2.namePlaceholder")}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("module2.species")} *
              </label>
              <select
                value={species}
                onChange={(e) => setSpecies(e.target.value as Species)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
              >
                {SPECIES_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {t(`species.${sp}`)} ({sp})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("module2.breed")} *
              </label>
              <input
                type="text"
                required
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder={t("module2.breedPlaceholder")}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("module2.age")}
                </label>
                <input
                  type="text"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder={t("module2.agePlaceholder")}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("module2.weight")}
                </label>
                <input
                  type="number"
                  min={1}
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder={t("module2.weightPlaceholder")}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Initial Vaccination Record */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              {t("module2.vaccinationHistory")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {t("module2.vaccineName")}
                </label>
                <input
                  type="text"
                  value={vaccineName}
                  onChange={(e) => setVaccineName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-[#14532D]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {t("module2.dateAdministered")}
                </label>
                <input
                  type="date"
                  value={dateAdministered}
                  onChange={(e) => setDateAdministered(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-[#14532D]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {t("module2.nextDueDate")}
                </label>
                <input
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-[#14532D]"
                />
              </div>
            </div>
          </div>

          {/* Initial Disease / Medical Status */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              {t("module2.previousDiseases")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {t("module2.diseaseName")}
                </label>
                <select
                  value={diseaseKey}
                  onChange={(e) =>
                    setDiseaseKey(
                      e.target.value as DiseaseRecord["diseaseKey"]
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-[#14532D]"
                >
                  {DISEASE_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {t(`vetTerms.${key}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {t("module2.symptoms")}
                </label>
                <input
                  type="text"
                  value={diseaseSymptoms}
                  onChange={(e) => setDiseaseSymptoms(e.target.value)}
                  placeholder={t("module2.optionalNotes")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-[#14532D]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t("phase2Preview.close")}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#14532D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0f3f22]"
            >
              {t("module2.saveAnimal")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
