"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Globe,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Tractor,
  UserPlus,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { LanguageCode } from "@/types/pashucare";

const LANGUAGES: { code: LanguageCode; native: string; sub: string }[] = [
  { code: "en", native: "English", sub: "Default" },
  { code: "ta", native: "தமிழ்", sub: "Tamil" },
  { code: "te", native: "తెలుగు", sub: "Telugu" },
  { code: "hi", native: "हिन्दी", sub: "Hindi" },
];

type AuthTab = "farmer" | "register" | "vet";

export function LandingScreen() {
  const { language, setLanguage, t } = useLanguage();
  const {
    farmers,
    animals,
    setActiveFarmerId,
    setRole,
    addFarmer,
    loginFarmerWithPin,
    loginVeterinarian,
    firebaseConnected,
    signInFirebase,
  } = usePashuCare();

  const [authTab, setAuthTab] = useState<AuthTab>("farmer");

  // Farmer Phone + PIN login state
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // New Farmer Registration state
  const [regName, setRegName] = useState("");
  const [regVillage, setRegVillage] = useState("");
  const [regDistrict, setRegDistrict] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPin, setRegPin] = useState("1234");
  const [regLanguage, setRegLanguage] = useState<LanguageCode>(language);

  // Vet / Firebase Auth state
  const [vetEmail, setVetEmail] = useState("");
  const [vetPassword, setVetPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFarmerPinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await loginFarmerWithPin(loginPhone, loginPin);
    if (!res.ok || !res.farmer) {
      setLoginError(t("landing.invalidPinError"));
      return;
    }
    setLanguage(res.farmer.preferredLanguage);
  };

  const handleQuickDemoFarmer = (farmerId: string, prefLang: LanguageCode) => {
    setActiveFarmerId(farmerId);
    setLanguage(prefLang);
    setRole("farmer");
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !regName.trim() ||
      !regVillage.trim() ||
      !regDistrict.trim() ||
      !regPhone.trim()
    ) {
      return;
    }
    await addFarmer({
      name: regName.trim(),
      village: regVillage.trim(),
      district: regDistrict.trim(),
      phone: regPhone.trim(),
      pin: regPin.trim() || "1234",
      preferredLanguage: regLanguage,
    });
    setLanguage(regLanguage);
  };

  const handleVetAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmitting(true);
    try {
      if (firebaseConnected && vetEmail.trim() && vetPassword) {
        await signInFirebase(vetEmail.trim(), vetPassword);
      }
      loginVeterinarian();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : t("landing.authFailed")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50">
      {/* Hero Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-12">
          {/* Left Column: Title, Tagline, Language Selector & Highlights */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#14532D]">
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
              <span>{t("brand.badge")}</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {t("brand.fullTitle")}
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600">
                {t("brand.tagline")}
              </p>
            </div>

            {/* Language Selector */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Globe className="h-4 w-4 text-[#14532D]" />
                <span>{t("landing.chooseLanguage")}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {LANGUAGES.map((lang) => {
                  const selected = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-all ${
                        selected
                          ? "border-[#14532D] bg-[#14532D] text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40"
                      }`}
                    >
                      <span className="text-sm font-semibold">
                        {lang.native}
                      </span>
                      <span
                        className={`text-[11px] ${
                          selected ? "text-emerald-100" : "text-slate-500"
                        }`}
                      >
                        {lang.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3 Feature Highlights */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <QrCode className="mb-2 h-5 w-5 text-[#14532D]" />
                <h3 className="text-sm font-semibold text-slate-900">
                  {t("landing.highlights.qrTitle")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t("landing.highlights.qrDesc")}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <AlertCircle className="mb-2 h-5 w-5 text-[#DC2626]" />
                <h3 className="text-sm font-semibold text-slate-900">
                  {t("landing.highlights.triageTitle")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t("landing.highlights.triageDesc")}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <ShieldCheck className="mb-2 h-5 w-5 text-[#D97706]" />
                <h3 className="text-sm font-semibold text-slate-900">
                  {t("landing.highlights.i18nTitle")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t("landing.highlights.i18nDesc")}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Farmer Login (Phone+PIN & Quick Demo) | Register Farmer | Vet Login */}
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              {/* Role / Auth Mode Tabs */}
              <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setAuthTab("farmer")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                    authTab === "farmer"
                      ? "bg-[#14532D] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Tractor className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t("landing.farmerLoginTab")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("register")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                    authTab === "register"
                      ? "bg-[#14532D] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t("landing.registerTab")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("vet")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                    authTab === "vet"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Stethoscope className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t("landing.vetLoginTab")}</span>
                </button>
              </div>

              {authTab === "farmer" && (
                <div className="space-y-5">
                  {/* Phone + 4-Digit PIN Login Form */}
                  <form onSubmit={handleFarmerPinLogin} className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("landing.phoneLabel")}
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={loginPhone}
                          onChange={(e) => {
                            setLoginPhone(e.target.value);
                            setLoginError(null);
                          }}
                          placeholder={t("landing.phonePlaceholder")}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("landing.pinLabel")}
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="password"
                          required
                          inputMode="numeric"
                          maxLength={4}
                          value={loginPin}
                          onChange={(e) => {
                            setLoginPin(e.target.value);
                            setLoginError(null);
                          }}
                          placeholder={t("landing.pinPlaceholder")}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm tracking-widest text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                        />
                      </div>
                    </div>

                    {loginError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                        {loginError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0f3f22]"
                    >
                      <span>{t("landing.loginFarmerBtn")}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>

                  {/* Demo Quick Login (3 Seeded Farmers) */}
                  <div className="border-t border-slate-200 pt-4">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        {t("landing.demoQuickLogin")}
                      </h3>
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706]">
                        {t("landing.demoBadge", {
                          farmers: farmers.length,
                          animals: animals.length,
                        })}
                      </span>
                    </div>
                    <p className="mb-3 text-xs text-slate-500">
                      {t("landing.demoQuickDesc")}
                    </p>

                    <div className="space-y-2">
                      {farmers.slice(0, 3).map((f) => {
                        const myCount = animals.filter(
                          (a) => a.farmerId === f.id
                        ).length;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              handleQuickDemoFarmer(f.id, f.preferredLanguage)
                            }
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left transition-all hover:border-[#14532D] hover:bg-emerald-50/40"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-slate-900">
                                  {f.name}
                                </span>
                                <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {t(`languages.${f.preferredLanguage}`)}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {f.village}, {f.district}
                                </span>
                                <span>• {f.phone}</span>
                                <span className="font-semibold text-[#14532D]">
                                  • {t("module1.animalCount", { count: myCount })}
                                </span>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#14532D] px-2.5 py-1.5 text-[11px] font-bold text-white">
                              {t("roles.farmer")}
                              <ArrowRight className="h-3 w-3" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {authTab === "register" && (
                <form onSubmit={handleRegisterSubmit} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {t("module1.name")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={t("module1.namePlaceholder")}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("module1.village")} *
                      </label>
                      <input
                        type="text"
                        required
                        value={regVillage}
                        onChange={(e) => setRegVillage(e.target.value)}
                        placeholder={t("module1.villagePlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("module1.district")} *
                      </label>
                      <input
                        type="text"
                        required
                        value={regDistrict}
                        onChange={(e) => setRegDistrict(e.target.value)}
                        placeholder={t("module1.districtPlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("module1.phone")} *
                      </label>
                      <input
                        type="tel"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder={t("module1.phonePlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("module1.pin")} *
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={4}
                        value={regPin}
                        onChange={(e) => setRegPin(e.target.value)}
                        placeholder={t("module1.pinPlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {t("module1.preferredLanguage")} *
                    </label>
                    <select
                      value={regLanguage}
                      onChange={(e) =>
                        setRegLanguage(e.target.value as LanguageCode)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                    >
                      <option value="en">{t("languages.en")}</option>
                      <option value="ta">{t("languages.ta")}</option>
                      <option value="te">{t("languages.te")}</option>
                      <option value="hi">{t("languages.hi")}</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0f3f22]"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{t("module1.submit")}</span>
                  </button>
                </form>
              )}

              {authTab === "vet" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {t("landing.vetLoginTitle")}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {t("landing.vetLoginDesc")}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={loginVeterinarian}
                    className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-left text-white shadow-xs transition-colors hover:bg-slate-800"
                  >
                    <div className="flex items-center gap-2.5">
                      <Stethoscope className="h-5 w-5 text-amber-300" />
                      <div>
                        <div className="text-xs font-medium text-slate-300">
                          {t("roles.veterinarian")}
                        </div>
                        <div className="text-sm font-bold">
                          {t("landing.enterAsVet")}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>

                  <form
                    onSubmit={handleVetAuthSubmit}
                    className="space-y-3 border-t border-slate-200 pt-4"
                  >
                    <div className="text-xs font-semibold text-slate-700">
                      {t("landing.authTitle")}
                    </div>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        value={vetEmail}
                        onChange={(e) => setVetEmail(e.target.value)}
                        placeholder={t("landing.vetIdPlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                      />
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="password"
                        value={vetPassword}
                        onChange={(e) => setVetPassword(e.target.value)}
                        placeholder={t("landing.passwordPlaceholder")}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                      />
                    </div>

                    {authError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
                        {authError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
                    >
                      {t("landing.enterAsVet")}
                    </button>
                  </form>
                </div>
              )}

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    firebaseConnected ? "text-[#14532D]" : "text-[#D97706]"
                  }`}
                />
                <span>
                  {firebaseConnected
                    ? t("landing.authConnectedNote")
                    : t("landing.authFallbackNote")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
