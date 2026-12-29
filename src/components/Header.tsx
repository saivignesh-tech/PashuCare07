"use client";

import React from "react";
import {
  AlertTriangle,
  Database,
  Globe,
  LogOut,
  ShieldCheck,
  Stethoscope,
  Tractor,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { LanguageCode } from "@/types/pashucare";

const LANG_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ta", label: "தமிழ்" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
];

export function Header() {
  const { language, setLanguage, t } = useLanguage();
  const {
    role,
    activeFarmer,
    firebaseConnected,
    firestoreError,
    clearFirestoreError,
    signOutSession,
  } = usePashuCare();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-2.5 text-left sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#14532D] text-white shadow-sm sm:h-10 sm:w-10">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {t("brand.name")}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  firebaseConnected
                    ? "border-emerald-300 bg-emerald-50 text-[#14532D]"
                    : "border-amber-300 bg-amber-50 text-[#D97706]"
                }`}
              >
                <Database className="h-3 w-3" />
                {firebaseConnected ? t("nav.firebaseReady") : t("nav.demoMode")}
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500 sm:text-xs">
              {t("brand.subtitle")}
            </p>
          </div>
        </div>

        {/* Right Controls: Active Session Pill + Persistent Language Switcher + Logout */}
        <div className="flex max-w-full flex-wrap items-center gap-1.5 sm:gap-3">
          {role !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-[#14532D] sm:text-xs">
              {role === "farmer" ? (
                <>
                  <Tractor className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-[130px] truncate sm:max-w-none">
                    {activeFarmer?.name ?? t("roles.farmer")}
                  </span>
                </>
              ) : (
                <>
                  <Stethoscope className="h-3.5 w-3.5 shrink-0" />
                  <span>{t("roles.veterinarian")}</span>
                </>
              )}
            </div>
          )}

          {/* Persistent 4-Language Switcher */}
          <div
            className="flex flex-wrap items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs sm:gap-1 sm:p-1"
            role="group"
            aria-label="Language switcher"
          >
            <Globe className="ml-1 mr-0.5 hidden h-3.5 w-3.5 text-[#14532D] sm:inline" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors sm:px-2 sm:text-xs ${
                  language === opt.code
                    ? "bg-[#14532D] text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {role !== null && (
            <button
              type="button"
              onClick={signOutSession}
              title={t("nav.signOut")}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-bold text-[#DC2626] transition-colors hover:bg-red-100 sm:text-xs"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>{t("nav.signOut")}</span>
            </button>
          )}
        </div>
      </div>
      {firestoreError && (
        <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-[#DC2626]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Firestore Sync Error: {firestoreError}
            </span>
            <button
              type="button"
              onClick={clearFirestoreError}
              className="rounded border border-red-200 bg-white px-2 py-0.5 text-[11px] font-semibold hover:bg-red-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
