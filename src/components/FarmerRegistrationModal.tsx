"use client";

import React, { useState } from "react";
import { CheckCircle2, MapPin, Phone, UserPlus, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type { LanguageCode } from "@/types/pashucare";

interface FarmerRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FarmerRegistrationModal({
  isOpen,
  onClose,
}: FarmerRegistrationModalProps) {
  const { t, setLanguage } = useLanguage();
  const { addFarmer, farmers, animals, activeFarmerId, setActiveFarmerId } =
    usePashuCare();

  const [name, setName] = useState("");
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("1234");
  const [preferredLanguage, setPreferredLanguage] =
    useState<LanguageCode>("ta");
  const [savedBanner, setSavedBanner] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !village.trim() || !district.trim() || !phone.trim()) {
      return;
    }
    await addFarmer({
      name: name.trim(),
      village: village.trim(),
      district: district.trim(),
      phone: phone.trim(),
      pin: pin.trim() || "1234",
      preferredLanguage,
    });
    setLanguage(preferredLanguage);
    setName("");
    setVillage("");
    setDistrict("");
    setPhone("");
    setPin("1234");
    setSavedBanner(true);
    setTimeout(() => {
      setSavedBanner(false);
      onClose();
    }, 800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-[#14532D]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t("module1.title")}
              </h2>
              <p className="text-xs text-slate-500">{t("module1.subtitle")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-12">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 md:col-span-6">
            {savedBanner && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-[#14532D]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{t("module1.success")}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("module1.name")} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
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
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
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
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as LanguageCode)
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
              className="w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0f3f22]"
            >
              {t("module1.submit")}
            </button>
          </form>

          {/* Registered Farmers Directory */}
          <div className="space-y-3 md:col-span-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t("module1.directoryTitle")} ({farmers.length})
            </h3>
            <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {farmers.map((f) => {
                const isActive = f.id === activeFarmerId;
                const count = animals.filter(
                  (a) => a.farmerId === f.id
                ).length;
                return (
                  <div
                    key={f.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isActive
                        ? "border-[#14532D] bg-emerald-50/50"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {f.name}
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 border border-slate-200">
                            {t(`languages.${f.preferredLanguage}`)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {f.village}, {f.district}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span>{f.phone}</span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200">
                          {t("module1.animalCount", { count })}
                        </span>
                        {isActive ? (
                          <span className="rounded-md bg-[#14532D] px-2 py-1 text-[11px] font-semibold text-white">
                            {t("module1.activeBadge")}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFarmerId(f.id);
                              setLanguage(f.preferredLanguage);
                            }}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {t("module1.setActive")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
