"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  PhoneCall,
  ShieldAlert,
  Siren,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { DiseaseRecord, EmergencyType } from "@/types/pashucare";

interface EmergencySosModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMERGENCY_TYPES: EmergencyType[] = [
  "Animal Collapsed",
  "Severe Bleeding",
  "Difficulty Calving",
  "Snake Bite",
];

function mapEmergencyToDiseaseKey(
  em: EmergencyType
): DiseaseRecord["diseaseKey"] {
  switch (em) {
    case "Animal Collapsed":
      return "Fever";
    case "Severe Bleeding":
      return "FMD";
    case "Difficulty Calving":
      return "Mastitis";
    case "Snake Bite":
      return "TickFever";
  }
}

export function EmergencySosModal({
  isOpen,
  onClose,
}: EmergencySosModalProps) {
  const { t } = useLanguage();
  const { animals, activeFarmer, activeFarmerId, createTriageCase } =
    usePashuCare();

  const myAnimals = animals.filter((a) => a.farmerId === activeFarmerId);

  const [selectedAnimalId, setSelectedAnimalId] = useState<string>(
    myAnimals[0]?.id ?? "unknown-urgent"
  );
  const [emergencyType, setEmergencyType] =
    useState<EmergencyType>("Animal Collapsed");
  const [notes, setNotes] = useState("");
  const [geoLabel, setGeoLabel] = useState<string>("");
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [dispatched, setDispatched] = useState(false);

  const fallbackVillageCoords = activeFarmer
    ? `${activeFarmer.village}, ${activeFarmer.district} (11.0168° N, 76.9558° E)`
    : "Village GPS Fallback (11.0168° N, 76.9558° E)";

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const initTimer = setTimeout(() => {
      if (!active) return;
      setDispatched(false);
      setIsDetectingGps(true);
      setGeoLabel(fallbackVillageCoords);

      if (typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (!active) return;
            const lat = pos.coords.latitude.toFixed(4);
            const lng = pos.coords.longitude.toFixed(4);
            setGeoLabel(
              `${activeFarmer?.village ?? "Farm GPS"} (${lat}° N, ${lng}° E)`
            );
            setIsDetectingGps(false);
          },
          () => {
            if (!active) return;
            setGeoLabel(fallbackVillageCoords);
            setIsDetectingGps(false);
          },
          { timeout: 2500 }
        );
      } else {
        setIsDetectingGps(false);
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(initTimer);
    };
  }, [isOpen, activeFarmer, fallbackVillageCoords]);

  if (!isOpen) return null;

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedAnimal = myAnimals.find((a) => a.id === selectedAnimalId);
    const animalLabel = matchedAnimal
      ? `${matchedAnimal.name} (${matchedAnimal.earTagId})`
      : t("sos.unknownAnimal");

    const summary = [
      `[SOS: ${emergencyType}]`,
      `Location: ${geoLabel || fallbackVillageCoords}`,
      notes.trim() ? `Notes: ${notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    await createTriageCase({
      animalId: matchedAnimal?.id ?? "unknown-urgent",
      animalLabel,
      farmerId: matchedAnimal?.farmerId ?? activeFarmerId,
      urgency: "SOS",
      emergencyType,
      geoLocation: geoLabel || fallbackVillageCoords,
      symptomKey: mapEmergencyToDiseaseKey(emergencyType),
      symptomsSummary: summary,
    });

    setDispatched(true);
  };

  const firstAidSteps = [
    t(`sos.firstAid.${emergencyType}.0`),
    t(`sos.firstAid.${emergencyType}.1`),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-red-300 bg-white shadow-2xl">
        {/* Crimson SOS Header */}
        <div className="flex items-center justify-between border-b border-red-200 bg-[#FEF2F2] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626] text-white animate-pulse">
              <Siren className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-red-950">
                {t("sos.modalTitle")}
              </h2>
              <p className="text-xs text-red-800">{t("sos.modalSubtitle")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-red-700 hover:bg-red-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!dispatched ? (
          <form onSubmit={handleDispatch} className="space-y-4 p-5">
            {/* Affected Animal */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                {t("sos.selectAnimal")}
              </label>
              <select
                value={selectedAnimalId}
                onChange={(e) => setSelectedAnimalId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#DC2626]"
              >
                <option value="unknown-urgent">{t("sos.unknownAnimal")}</option>
                {myAnimals.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({t(`species.${a.species}`)} • {a.breed}) [
                    {a.earTagId}]
                  </option>
                ))}
              </select>
            </div>

            {/* Emergency Type 1-Tap Buttons */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                {t("sos.emergencyType")}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {EMERGENCY_TYPES.map((em) => {
                  const active = emergencyType === em;
                  return (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmergencyType(em)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-xs font-bold transition-all ${
                        active
                          ? "border-[#DC2626] bg-[#DC2626] text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-800 hover:border-red-300 hover:bg-red-50/40"
                      }`}
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{t(`sos.types.${em}`)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Captured Geolocation */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#14532D]">
                <MapPin className="h-3.5 w-3.5" />
                <span>{t("sos.locationLabel")}</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-700">
                {isDetectingGps ? t("sos.detectingGps") : geoLabel}
              </div>
            </div>

            {/* Optional Notes */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("sos.notesLabel")}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("sos.notesPlaceholder")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700"
            >
              <Siren className="h-4 w-4" />
              <span>{t("sos.dispatchBtn")}</span>
            </button>
          </form>
        ) : (
          /* Live Confirmation Screen + Emergency First-Aid */
          <div className="space-y-4 p-5">
            <div className="rounded-2xl border border-red-200 bg-[#FEF2F2] p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#DC2626]" />
                <div>
                  <h3 className="text-sm font-bold text-red-950">
                    {t("sos.confirmedTitle")}
                  </h3>
                  <p className="mt-1 text-xs text-red-800">
                    {t("sos.confirmedSub")}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700">
                    <MapPin className="h-3 w-3 text-[#DC2626]" />
                    <span>{geoLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D97706]">
                <ShieldAlert className="h-4 w-4" />
                <span>
                  {t("sos.firstAidTitle")} — {t(`sos.types.${emergencyType}`)}
                </span>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-800">
                {firstAidSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#D97706] text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-2.5">
              <a
                href="tel:1962"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-[#DC2626] hover:bg-red-100"
              >
                <PhoneCall className="h-4 w-4" />
                <span>{t("sos.callMobileVet")}</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0f3f22]"
              >
                {t("sos.doneBtn")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
