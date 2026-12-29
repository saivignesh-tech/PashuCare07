"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  Camera,
  MapPin,
  MessageSquare,
  Phone,
  Pill,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Stethoscope,
  Syringe,
  Tag,
  UserPlus,
  Video,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import {
  computeAllSchedules,
  diffDaysBetween,
  getTodayDateString,
} from "@/lib/scheduleEngine";
import type { Animal, DiseaseRecord, Species, UrgencyLevel } from "@/types/pashucare";
import { AddAnimalModal } from "./AddAnimalModal";
import { AnimalQRCardModal } from "./AnimalQRCardModal";
import { ConsultationsAndVisitsView } from "./ConsultationsAndVisitsView";
import { EducationHubView } from "./EducationHubView";
import { EmergencySosModal } from "./EmergencySosModal";
import { FarmerRegistrationModal } from "./FarmerRegistrationModal";
import { HealthScheduleView } from "./HealthScheduleView";
import { NearbyClinicsView } from "./NearbyClinicsView";
import { PharmacyOrdersView } from "./PharmacyOrdersView";
import { VoiceInputButton } from "./VoiceInputButton";

type QuickServiceType = "triage" | "consult" | null;

export function FarmerPortal() {
  const { t } = useLanguage();
  const {
    farmers,
    animals,
    activeFarmer,
    activeFarmerId,
    triageCases,
    cartItems,
    createTriageCase,
    consultationDraft,
    setConsultationDraft,
  } = usePashuCare();

  const [portalTab, setPortalTab] = useState<
    "animals" | "schedule" | "consults" | "pharmacy" | "clinics" | "education"
  >("animals");
  const [speciesFilter, setSpeciesFilter] = useState<"ALL" | Species>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [isFarmerModalOpen, setIsFarmerModalOpen] = useState(false);
  const [isAddAnimalOpen, setIsAddAnimalOpen] = useState(false);
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null);

  const [quickModal, setQuickModal] = useState<QuickServiceType>(null);
  const [triageAnimalId, setTriageAnimalId] = useState("");
  const [triageUrgency, setTriageUrgency] = useState<UrgencyLevel>("High");
  const [triageDiseaseKey, setTriageDiseaseKey] =
    useState<DiseaseRecord["diseaseKey"]>("Fever");
  const [triageSymptoms, setTriageSymptoms] = useState("");
  const [consultPhotoUrl, setConsultPhotoUrl] = useState<string | undefined>(
    undefined
  );
  const [consultVideoUrl, setConsultVideoUrl] = useState<string | undefined>(
    undefined
  );
  const [triageSentBanner, setTriageSentBanner] = useState(false);

  // Pre-fill Online Consultation modal when escalated from Module 4 AI Symptom Checker
  useEffect(() => {
    if (!consultationDraft) return;
    const id = setTimeout(() => {
      setTriageAnimalId(consultationDraft.animalId);
      setTriageUrgency(consultationDraft.urgency);
      setTriageDiseaseKey(consultationDraft.symptomKey);
      setTriageSymptoms(consultationDraft.symptomsSummary);
      setQuickModal("consult");
      setConsultationDraft(null);
    }, 0);
    return () => clearTimeout(id);
  }, [consultationDraft, setConsultationDraft]);

  const myAnimals = useMemo(
    () => animals.filter((a) => a.farmerId === activeFarmerId),
    [animals, activeFarmerId]
  );

  const scopedAnimals = useMemo(() => {
    return myAnimals.filter((a) => {
      if (speciesFilter !== "ALL" && a.species !== speciesFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          a.name.toLowerCase().includes(q) ||
          a.earTagId.toLowerCase().includes(q) ||
          a.breed.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [myAnimals, speciesFilter, searchQuery]);

  const scheduleUrgentCount = useMemo(() => {
    return computeAllSchedules(myAnimals).filter(
      (task) => task.status === "Overdue" || task.status === "DueThisWeek"
    ).length;
  }, [myAnimals]);

  const myConsultCount = useMemo(
    () => triageCases.filter((c) => c.farmerId === activeFarmerId).length,
    [triageCases, activeFarmerId]
  );

  const vaccinationAlerts = useMemo(() => {
    const alerts: {
      animal: Animal;
      vaccineName: string;
      nextDueDate: string;
      diffDays: number;
    }[] = [];

    const today = getTodayDateString();
    for (const animal of myAnimals) {
      for (const v of animal.vaccinations) {
        const diffDays = diffDaysBetween(today, v.nextDueDate);
        if (diffDays <= 21) {
          alerts.push({
            animal,
            vaccineName: v.vaccineName,
            nextDueDate: v.nextDueDate,
            diffDays,
          });
        }
      }
    }
    return alerts.sort((a, b) => a.diffDays - b.diffDays);
  }, [myAnimals]);

  const handleConsultPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setConsultPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConsultVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size <= 1_000_000) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setConsultVideoUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
      return;
    }
    const url = URL.createObjectURL(file);
    setConsultVideoUrl(url);
  };

  const handleQuickTriageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAnimal =
      myAnimals.find((a) => a.id === triageAnimalId) ?? myAnimals[0];
    if (!targetAnimal || !triageSymptoms.trim()) return;

    await createTriageCase({
      animalId: targetAnimal.id,
      farmerId: targetAnimal.farmerId,
      urgency: triageUrgency,
      symptomKey: triageDiseaseKey,
      symptomsSummary: triageSymptoms.trim(),
      photoUrl: consultPhotoUrl,
      videoUrl: consultVideoUrl,
    });
    setTriageSymptoms("");
    setConsultPhotoUrl(undefined);
    setConsultVideoUrl(undefined);
    setTriageSentBanner(true);
    setTimeout(() => {
      setTriageSentBanner(false);
      setQuickModal(null);
      setPortalTab("consults");
    }, 1200);
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
      {/* Top Farmer Welcome & Module Action Bar */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              {t("farmerPortal.welcome")}, {activeFarmer?.name}
            </h1>
            {activeFarmer && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#14532D]">
                <MapPin className="h-3 w-3" />
                {activeFarmer.village}, {activeFarmer.district}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5" />
              {activeFarmer?.phone}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsFarmerModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            <UserPlus className="h-4 w-4 text-[#14532D]" />
            <span>{t("farmerPortal.registerFarmer")}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddAnimalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0f3f22]"
          >
            <Plus className="h-4 w-4" />
            <span>{t("farmerPortal.addAnimal")}</span>
          </button>
        </div>
      </section>

      {/* Emergency SOS Banner */}
      <section className="rounded-2xl border border-red-200 bg-[#FEF2F2] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white shadow-xs">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-red-950">
                {t("farmerPortal.sosTitle")}
              </h2>
              <p className="mt-0.5 text-xs text-red-800 sm:text-sm">
                {t("farmerPortal.sosDesc")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSosModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700"
          >
            <AlertTriangle className="h-4 w-4" />
            <span>{t("farmerPortal.sosButton")}</span>
          </button>
        </div>
      </section>

      {/* Upcoming Vaccination Alerts + 1-Tap Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Vaccination Alerts */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <div className="mb-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#D97706]" />
              <h2 className="text-sm font-bold text-slate-900">
                {t("farmerPortal.vaccinationAlerts")}
              </h2>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#D97706]">
              {vaccinationAlerts.length}
            </span>
          </div>

          {vaccinationAlerts.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              {t("farmerPortal.noAlerts")}
            </p>
          ) : (
            <div className="space-y-2.5">
              {vaccinationAlerts.slice(0, 4).map((al, idx) => {
                const isOverdue = al.diffDays < 0;
                const isToday = al.diffDays === 0;
                return (
                  <button
                    key={`${al.animal.id}-${idx}`}
                    type="button"
                    onClick={() => setSelectedAnimal(al.animal)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:border-amber-300 hover:bg-amber-50/40"
                  >
                    <div className="flex items-center gap-3">
                      <Syringe
                        className={`h-4 w-4 shrink-0 ${
                          isOverdue ? "text-[#DC2626]" : "text-[#D97706]"
                        }`}
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {al.animal.name} ({t(`species.${al.animal.species}`)})
                          <span className="ml-1.5 font-mono text-[11px] font-medium text-slate-500">
                            {al.animal.earTagId}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600">
                          {al.vaccineName}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        isOverdue
                          ? "bg-red-100 text-[#DC2626]"
                          : "bg-amber-100 text-[#D97706]"
                      }`}
                    >
                      {isOverdue
                        ? t("farmerPortal.overdueDays", {
                            days: Math.abs(al.diffDays),
                          })
                        : isToday
                        ? t("farmerPortal.dueToday")
                        : t("farmerPortal.dueInDays", { days: al.diffDays })}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 1-Tap Quick Actions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="mb-3.5 text-sm font-bold text-slate-900">
            {t("farmerPortal.quickActions")}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/symptom-checker"
              className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-left transition-all hover:border-[#14532D] hover:bg-emerald-50/40"
            >
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#14532D] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900">
                {t("farmerPortal.actionTriage")}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                {t("farmerPortal.actionTriageDesc")}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setTriageUrgency("Routine");
                setQuickModal("consult");
              }}
              className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-left transition-all hover:border-[#14532D] hover:bg-emerald-50/40"
            >
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#D97706] text-white">
                <Stethoscope className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900">
                {t("farmerPortal.actionConsult")}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                {t("farmerPortal.actionConsultDesc")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPortalTab("clinics")}
              className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-left transition-all hover:border-[#14532D] hover:bg-emerald-50/40"
            >
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-white">
                <Building2 className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900">
                {t("farmerPortal.actionClinics")}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                {t("farmerPortal.actionClinicsDesc")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPortalTab("education")}
              className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-left transition-all hover:border-[#14532D] hover:bg-emerald-50/40"
            >
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
                <BookOpen className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900">
                {t("farmerPortal.actionEducation")}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                {t("farmerPortal.actionEducationDesc")}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Portal Section Switcher: Animals | Schedule | Consultations & Home Visits | Pharmacy */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setPortalTab("animals")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              portalTab === "animals"
                ? "bg-[#14532D] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>{t("schedule.tabAnimals")}</span>
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("schedule")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              portalTab === "schedule"
                ? "bg-[#14532D] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <CalendarClock className="h-4 w-4" />
            <span>{t("schedule.tabSchedule")}</span>
            {scheduleUrgentCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  portalTab === "schedule"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-amber-100 text-[#D97706]"
                }`}
              >
                {scheduleUrgentCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("consults")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              portalTab === "consults"
                ? "bg-[#14532D] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            <span>{t("consultation.tabTitle")}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                portalTab === "consults"
                  ? "bg-emerald-200 text-slate-950"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {myConsultCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("pharmacy")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              portalTab === "pharmacy"
                ? "bg-[#14532D] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Pill className="h-4 w-4" />
            <span>{t("pharmacy.tabTitle")}</span>
            {cartItems.length > 0 && (
              <span className="rounded-full bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {cartItems.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("clinics")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              portalTab === "clinics"
                ? "bg-[#14532D] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>{t("clinics.tabTitle")}</span>
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("education")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              portalTab === "education"
                ? "bg-[#14532D] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>{t("education.tabTitle")}</span>
          </button>
        </div>
      </div>

      {portalTab === "schedule" ? (
        <HealthScheduleView
          animals={myAnimals}
          onOpenAnimalCard={(a) => setSelectedAnimal(a)}
        />
      ) : portalTab === "consults" ? (
        <ConsultationsAndVisitsView
          scopedAnimals={myAnimals}
          onOpenNewConsultation={() => {
            setTriageUrgency("Routine");
            setQuickModal("consult");
          }}
        />
      ) : portalTab === "pharmacy" ? (
        <PharmacyOrdersView scopedAnimals={myAnimals} />
      ) : portalTab === "clinics" ? (
        <NearbyClinicsView />
      ) : portalTab === "education" ? (
        <EducationHubView />
      ) : (
      /* Module 2: Registered Animals Grid & QR Health Cards */
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {t("farmerPortal.registeredAnimals")} ({scopedAnimals.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("farmerPortal.searchPlaceholder")}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(["ALL", "Buffalo", "Cow", "Goat", "Sheep"] as const).map(
                (sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeciesFilter(sp)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      speciesFilter === sp
                        ? "bg-[#14532D] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {sp === "ALL"
                      ? t("farmerPortal.allSpecies")
                      : t(`species.${sp}`)}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {myAnimals.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              {t("farmerPortal.emptyNoAnimals")}
            </p>
            <button
              type="button"
              onClick={() => setIsAddAnimalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0f3f22]"
            >
              <Plus className="h-4 w-4" />
              <span>{t("farmerPortal.addAnimal")}</span>
            </button>
          </div>
        ) : scopedAnimals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            {t("farmerPortal.emptyAnimals")}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scopedAnimals.map((animal) => {
              const owner = farmers.find((f) => f.id === animal.farmerId);
              const latestDis = animal.previousDiseases[0];
              const latestVac = animal.vaccinations[0];
              const miniQr = JSON.stringify({
                id: animal.earTagId,
                name: animal.name,
                species: animal.species,
                owner: owner?.name,
              });

              return (
                <div
                  key={animal.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:border-emerald-300 hover:shadow-sm"
                >
                  <div>
                    {/* Top Row: Name + QR Preview */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {animal.name}
                          </h3>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                            {t(`species.${animal.species}`)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-600">
                          <Tag className="h-3 w-3 text-slate-400" />
                          <span>{animal.earTagId}</span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {animal.breed} • {animal.age} • {animal.weightKg}{" "}
                          {t("common.kg")}
                        </div>
                      </div>

                      {/* Mini QR Code on every Animal Health Card */}
                      <button
                        type="button"
                        onClick={() => setSelectedAnimal(animal)}
                        title={t("module2.viewCard")}
                        className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-1.5 transition-colors hover:border-[#14532D]"
                      >
                        <QRCodeSVG
                          value={miniQr}
                          size={54}
                          fgColor="#14532D"
                          bgColor="#F8FAFC"
                        />
                      </button>
                    </div>

                    {/* Owner + Health Snapshot */}
                    <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                      {owner && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>{t("module2.owner")}:</span>
                          <span className="font-semibold text-slate-800">
                            {owner.name} ({owner.village})
                          </span>
                        </div>
                      )}
                      {latestVac && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>{t("module2.nextDueDate")}:</span>
                          <span className="font-semibold text-[#D97706]">
                            {latestVac.nextDueDate}
                          </span>
                        </div>
                      )}
                      {latestDis && (
                        <div className="flex items-center justify-between text-slate-600">
                          <span>{t("module2.previousDiseases")}:</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              latestDis.status === "Active"
                                ? "bg-red-100 text-[#DC2626]"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {t(`vetTerms.${latestDis.diseaseKey}`)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedAnimal(animal)}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-[#14532D] transition-colors hover:bg-emerald-100"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>{t("module2.viewCard")}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* Modals */}
      <FarmerRegistrationModal
        isOpen={isFarmerModalOpen}
        onClose={() => setIsFarmerModalOpen(false)}
      />
      <AddAnimalModal
        isOpen={isAddAnimalOpen}
        onClose={() => setIsAddAnimalOpen(false)}
      />
      <AnimalQRCardModal
        animal={selectedAnimal}
        onClose={() => setSelectedAnimal(null)}
      />
      <EmergencySosModal
        isOpen={isSosModalOpen}
        onClose={() => setIsSosModalOpen(false)}
      />

      {/* Consultation Modal */}
      {quickModal !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">
                {quickModal === "triage" && t("farmerPortal.actionTriage")}
                {quickModal === "consult" && t("farmerPortal.actionConsult")}
              </h3>
              <button
                type="button"
                onClick={() => setQuickModal(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              {(quickModal === "triage" || quickModal === "consult") && (
                <form onSubmit={handleQuickTriageSubmit} className="space-y-3.5">
                  <p className="text-xs text-slate-600">
                    {t("phase2Preview.triageInfo")}
                  </p>
                  {triageSentBanner && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-[#14532D]">
                      {t("farmerPortal.sosTriggered")}
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {t("phase2Preview.selectAnimal")}
                    </label>
                    <select
                      value={triageAnimalId || myAnimals[0]?.id || ""}
                      onChange={(e) => setTriageAnimalId(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                    >
                      {myAnimals.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({t(`species.${a.species}`)}) — {a.earTagId}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("phase2Preview.selectUrgency")}
                      </label>
                      <select
                        value={triageUrgency}
                        onChange={(e) =>
                          setTriageUrgency(e.target.value as UrgencyLevel)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                      >
                        <option value="SOS">{t("vetPortal.urgency.SOS")}</option>
                        <option value="High">{t("vetPortal.urgency.High")}</option>
                        <option value="Routine">
                          {t("vetPortal.urgency.Routine")}
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t("module2.diseaseName")}
                      </label>
                      <select
                        value={triageDiseaseKey}
                        onChange={(e) =>
                          setTriageDiseaseKey(
                            e.target.value as DiseaseRecord["diseaseKey"]
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                      >
                        {(
                          [
                            "Fever",
                            "FMD",
                            "Mastitis",
                            "HS",
                            "BQ",
                            "PPR",
                            "Bloat",
                            "TickFever",
                            "HeatStress",
                            "Respiratory",
                          ] as const
                        ).map((k) => (
                          <option key={k} value={k}>
                            {t(`vetTerms.${k}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        {t("phase2Preview.symptomInput")} *
                      </label>
                      <VoiceInputButton
                        onTranscript={(spoken) =>
                          setTriageSymptoms((prev) =>
                            prev.trim() ? `${prev.trim()} ${spoken}` : spoken
                          )
                        }
                      />
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={triageSymptoms}
                      onChange={(e) => setTriageSymptoms(e.target.value)}
                      placeholder={t("phase2Preview.symptomPlaceholder")}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                    />
                  </div>

                  {/* Photo & Video Clip Upload/Preview */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Camera className="h-3.5 w-3.5 text-[#14532D]" />
                        <span>{t("consultation.photoLabel")}</span>
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleConsultPhotoChange}
                        className="w-full text-[11px] text-slate-600"
                      />
                      {consultPhotoUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={consultPhotoUrl}
                          alt="Consultation upload preview"
                          className="mt-2 h-20 w-full rounded-lg border border-slate-200 object-cover"
                        />
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Video className="h-3.5 w-3.5 text-[#D97706]" />
                        <span>{t("consultation.videoLabel")}</span>
                      </label>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleConsultVideoChange}
                        className="w-full text-[11px] text-slate-600"
                      />
                      {consultVideoUrl && (
                        <video
                          controls
                          src={consultVideoUrl}
                          className="mt-2 h-20 w-full rounded-lg border border-slate-200 bg-black"
                        />
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f3f22]"
                  >
                    {t("consultation.submitConsult")}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
