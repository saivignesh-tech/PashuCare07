"use client";

import React, { useMemo, useState } from "react";
import {
  Ambulance,
  Building2,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import { SEED_CLINICS } from "@/data/seedData";
import type { VetClinic } from "@/types/pashucare";

// Relative map pin positions (%) around the center farmer village pin for clear interactive visualization
const PIN_COORDS: Record<string, { x: number; y: number }> = {
  "clinic-1": { x: 42, y: 36 },
  "clinic-2": { x: 64, y: 44 },
  "clinic-3": { x: 26, y: 60 },
  "clinic-4": { x: 74, y: 26 },
  "clinic-5": { x: 54, y: 72 },
};

export function NearbyClinicsView() {
  const { t } = useLanguage();
  const { activeFarmer } = usePashuCare();

  const [only24x7, setOnly24x7] = useState(false);
  const [mapMode, setMapMode] = useState<"interactive" | "osm">("interactive");
  const [selectedClinicId, setSelectedClinicId] = useState<string>(
    SEED_CLINICS[0].id
  );

  const clinics = useMemo(() => {
    return only24x7
      ? SEED_CLINICS.filter((c) => c.isOpen24x7)
      : SEED_CLINICS;
  }, [only24x7]);

  const selectedClinic: VetClinic =
    clinics.find((c) => c.id === selectedClinicId) ??
    clinics[0] ??
    SEED_CLINICS[0];

  const osmBbox = `${selectedClinic.lng - 0.08},${
    selectedClinic.lat - 0.05
  },${selectedClinic.lng + 0.08},${selectedClinic.lat + 0.05}`;

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
      {/* Header & Filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Building2 className="h-5 w-5 text-[#14532D]" />
              <span>{t("clinics.title")}</span>
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-[#D97706]">
              <Info className="h-3 w-3" />
              {t("clinics.simulatedBadge")}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {t("clinics.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setOnly24x7(false)}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                !only24x7
                  ? "bg-[#14532D] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t("clinics.filterAll")} ({SEED_CLINICS.length})
            </button>
            <button
              type="button"
              onClick={() => setOnly24x7(true)}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                only24x7
                  ? "bg-[#DC2626] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t("clinics.filter24x7")} (
              {SEED_CLINICS.filter((c) => c.isOpen24x7).length})
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive Map Panel */}
        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {t("clinics.mapTitle")}
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMapMode("interactive")}
                className={`rounded px-2.5 py-1 font-semibold ${
                  mapMode === "interactive"
                    ? "bg-white text-[#14532D] shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                {t("clinics.interactivePins")}
              </button>
              <button
                type="button"
                onClick={() => setMapMode("osm")}
                className={`rounded px-2.5 py-1 font-semibold ${
                  mapMode === "osm"
                    ? "bg-white text-[#14532D] shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                {t("clinics.osmTab")}
              </button>
            </div>
          </div>

          {mapMode === "interactive" ? (
            <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-emerald-50 via-slate-50 to-amber-50/40">
              {/* Grid lines & distance rings */}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  <pattern
                    id="map-grid"
                    width="10"
                    height="10"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 10 0 L 0 0 0 10"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="0.3"
                    />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#map-grid)" />
                {/* Concentric distance rings around farmer location (50, 50) */}
                <circle
                  cx="50"
                  cy="50"
                  r="16"
                  fill="none"
                  stroke="#14532D"
                  strokeOpacity="0.18"
                  strokeDasharray="1.5 1.5"
                  strokeWidth="0.4"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="30"
                  fill="none"
                  stroke="#D97706"
                  strokeOpacity="0.22"
                  strokeDasharray="1.5 1.5"
                  strokeWidth="0.4"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="#64748B"
                  strokeOpacity="0.18"
                  strokeDasharray="1.5 1.5"
                  strokeWidth="0.4"
                />
              </svg>

              {/* Farmer Location Center Pin */}
              <div
                style={{ left: "50%", top: "50%" }}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
              >
                <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white shadow-md">
                  <MapPin className="h-3.5 w-3.5" />
                </div>
                <span className="mt-1 inline-block whitespace-nowrap rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-bold text-white">
                  {activeFarmer?.village ?? t("clinics.yourLocation")}
                </span>
              </div>

              {/* Clinic Pin Markers */}
              {clinics.map((c) => {
                const pos = PIN_COORDS[c.id] ?? { x: 30, y: 30 };
                const isSelected = c.id === selectedClinic.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedClinicId(c.id)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                      isSelected ? "z-20 scale-110" : "z-10 hover:scale-105"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-md ${
                        c.isOpen24x7
                          ? "bg-[#DC2626] text-white"
                          : "bg-[#14532D] text-white"
                      } ${isSelected ? "ring-4 ring-amber-300" : ""}`}
                    >
                      {c.type === "Mobile Vet Unit" ? (
                        <Ambulance className="h-4 w-4" />
                      ) : (
                        <Building2 className="h-4 w-4" />
                      )}
                    </div>
                    <div
                      className={`mt-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-bold shadow-xs ${
                        isSelected
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white/95 text-slate-800"
                      }`}
                    >
                      {c.distanceKm} km •{" "}
                      {c.name.split(",")[0].slice(0, 22)}
                    </div>
                  </button>
                );
              })}

              {/* Legend */}
              <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 backdrop-blur-xs">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                  {t("clinics.legend24x7")}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#14532D]" />
                  {t("clinics.legendDispensary")}
                </span>
              </div>
            </div>
          ) : (
            <div className="h-80 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <iframe
                title={selectedClinic.name}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
                  osmBbox
                )}&layer=mapnik&marker=${selectedClinic.lat},${selectedClinic.lng}`}
                className="h-full w-full border-0"
                loading="lazy"
              />
            </div>
          )}

          {/* Selected Clinic Quick Highlight Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs">
            <div>
              <div className="font-bold text-slate-900">
                {selectedClinic.name}
              </div>
              <div className="text-[11px] text-slate-600">
                {selectedClinic.address} • {selectedClinic.doctor}
              </div>
            </div>
            <a
              href={`https://www.openstreetmap.org/?mlat=${selectedClinic.lat}&mlon=${selectedClinic.lng}#map=14/${selectedClinic.lat}/${selectedClinic.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#14532D] hover:underline"
            >
              <span>{t("clinics.osmLink")}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* 5 Clinic Cards List */}
        <div className="space-y-3 lg:col-span-6">
          {clinics.map((c) => {
            const isSelected = c.id === selectedClinic.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedClinicId(c.id)}
                className={`cursor-pointer rounded-xl border p-4 transition-all ${
                  isSelected
                    ? "border-[#14532D] bg-emerald-50/40 shadow-xs"
                    : "border-slate-200 bg-slate-50/60 hover:border-emerald-300"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {c.name}
                      </h3>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          c.isOpen24x7
                            ? "bg-red-100 text-[#DC2626]"
                            : "bg-emerald-100 text-[#14532D]"
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {c.isOpen24x7
                          ? t("clinics.open24x7")
                          : t("clinics.openNow")}
                      </span>
                      <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {t(`clinics.types.${c.type}`)}
                      </span>
                      <span className="font-semibold text-[#14532D]">
                        {t("clinics.distanceKm", { km: c.distanceKm })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {c.doctor}
                  </span>{" "}
                  • {c.hours}
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.services.map((svc) => (
                    <span
                      key={svc}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      <ShieldCheck className="h-3 w-3 text-[#14532D]" />
                      {svc}
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5">
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {c.phone}
                  </span>
                  <div className="flex gap-2">
                    <a
                      href={`tel:${c.phone.replace(/\s+/g, "")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0f3f22]"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{t("clinics.callClinic")}</span>
                    </a>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#D97706]" />
                      <span>{t("clinics.getDirections")}</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
