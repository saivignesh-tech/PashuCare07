"use client";

import React, { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Home,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Stethoscope,
  Video,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import { getTodayDateString } from "@/lib/scheduleEngine";
import type { Animal, UrgencyLevel } from "@/types/pashucare";
import { VoiceInputButton } from "./VoiceInputButton";

interface ConsultationsAndVisitsViewProps {
  scopedAnimals: Animal[];
  onOpenNewConsultation: () => void;
}

export function ConsultationsAndVisitsView({
  scopedAnimals,
  onOpenNewConsultation,
}: ConsultationsAndVisitsViewProps) {
  const { t } = useLanguage();
  const {
    animals,
    farmers,
    activeFarmer,
    activeFarmerId,
    triageCases,
    homeVisits,
    addConsultationMessage,
    createHomeVisitRequest,
  } = usePashuCare();

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Home Visit Booking Form state
  const [visitAnimalId, setVisitAnimalId] = useState(
    scopedAnimals[0]?.id ?? ""
  );
  const [visitDate, setVisitDate] = useState(getTodayDateString());
  const [visitSlot, setVisitSlot] = useState("Morning (08:00 AM - 12:00 PM)");
  const [visitLandmark, setVisitLandmark] = useState(
    activeFarmer ? `${activeFarmer.village}, ${activeFarmer.district}` : ""
  );
  const [visitUrgency, setVisitUrgency] = useState<UrgencyLevel>("Routine");
  const [visitReason, setVisitReason] = useState("");
  const [visitToast, setVisitToast] = useState(false);

  const visibleCases = triageCases.filter(
    (c) => c.farmerId === activeFarmerId
  );
  const visibleVisits = homeVisits.filter(
    (v) => v.farmerId === activeFarmerId
  );

  const handleFarmerReply = async (caseId: string) => {
    const text = replyDrafts[caseId];
    if (!text?.trim()) return;
    await addConsultationMessage(caseId, {
      senderRole: "farmer",
      senderName: activeFarmer?.name ?? "Farmer",
      text,
    });
    setReplyDrafts((prev) => ({ ...prev, [caseId]: "" }));
  };

  const handleBookHomeVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAnimal =
      scopedAnimals.find((a) => a.id === visitAnimalId) ?? scopedAnimals[0];
    if (!targetAnimal || !visitReason.trim()) return;

    await createHomeVisitRequest({
      farmerId: activeFarmerId,
      animalId: targetAnimal.id,
      reason: visitReason.trim(),
      urgency: visitUrgency,
      requestedDate: visitDate,
      preferredTimeSlot: visitSlot,
      villageLandmark:
        visitLandmark.trim() ||
        (activeFarmer ? `${activeFarmer.village}, ${activeFarmer.district}` : ""),
    });
    setVisitReason("");
    setVisitToast(true);
    setTimeout(() => setVisitToast(false), 3500);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Module 3 My Consultations & Threaded Vet Replies */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Stethoscope className="h-5 w-5 text-[#14532D]" />
            <span>
              {t("consultation.myConsultations")} ({visibleCases.length})
            </span>
          </h2>
          <button
            type="button"
            onClick={onOpenNewConsultation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0f3f22]"
          >
            <Plus className="h-4 w-4" />
            <span>{t("consultation.newConsultBtn")}</span>
          </button>
        </div>

        <div className="space-y-3">
          {visibleCases.map((c) => {
            const animal = animals.find((a) => a.id === c.animalId);
            const farmer = farmers.find((f) => f.id === c.farmerId);
            return (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        c.urgency === "SOS"
                          ? "bg-[#DC2626] text-white"
                          : c.urgency === "High"
                          ? "bg-[#D97706] text-white"
                          : "bg-[#14532D] text-white"
                      }`}
                    >
                      {t(`vetPortal.urgency.${c.urgency}`)}
                    </span>
                    <span className="font-bold text-slate-900">
                      {animal?.name} ({animal?.earTagId})
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700 border border-slate-200">
                      {t(`vetTerms.${c.symptomKey}`)}
                    </span>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {t(`vetPortal.status.${c.status}`)}
                  </span>
                </div>

                <p className="mt-2 text-slate-700">
                  {farmer?.name}: {c.symptomsSummary}
                </p>

                {(c.photoUrl || c.videoUrl) && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {c.photoUrl && (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.photoUrl}
                          alt="Uploaded symptom"
                          className="h-24 w-32 object-cover"
                        />
                        <div className="flex items-center gap-1 px-2 py-1 text-[10px] text-slate-500">
                          <ImageIcon className="h-3 w-3" />{" "}
                          {t("common.photoBadge")}
                        </div>
                      </div>
                    )}
                    {c.videoUrl && (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <video
                          controls
                          src={c.videoUrl}
                          className="h-24 w-44 bg-black"
                        />
                        <div className="flex items-center gap-1 px-2 py-1 text-[10px] text-slate-500">
                          <Video className="h-3 w-3" />{" "}
                          {t("common.videoBadge")}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Threaded Messages */}
                <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <MessageSquare className="h-3.5 w-3.5 text-[#14532D]" />
                    <span>{t("vetPortal.threadTitle")}</span>
                  </div>
                  {(c.messages ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg px-3 py-2 ${
                        m.senderRole === "veterinarian"
                          ? "border border-emerald-200 bg-emerald-50/80 text-slate-900"
                          : "border border-slate-200 bg-white text-slate-800"
                      }`}
                    >
                      <span className="font-bold">{m.senderName}: </span>
                      <span>{m.text}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[c.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [c.id]: e.target.value,
                        }))
                      }
                      placeholder={t("consultation.replyToVet")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#14532D]"
                    />
                    <VoiceInputButton
                      compact
                      onTranscript={(spoken) =>
                        setReplyDrafts((prev) => {
                          const existing = prev[c.id] ?? "";
                          return {
                            ...prev,
                            [c.id]: existing.trim()
                              ? `${existing.trim()} ${spoken}`
                              : spoken,
                          };
                        })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => handleFarmerReply(c.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f3f22]"
                    >
                      <Send className="h-3 w-3" />
                      <span>{t("consultation.sendFarmerReply")}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right Column: Module 6 Home Visit Booking */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Home className="h-5 w-5 text-[#D97706]" />
          <span>{t("homeVisit.sectionTitle")}</span>
        </h2>

        {visitToast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-[#14532D]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{t("homeVisit.bookingToast")}</span>
          </div>
        )}

        <form
          onSubmit={handleBookHomeVisit}
          className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t("phase2Preview.selectAnimal")}
            </label>
            <select
              value={visitAnimalId || scopedAnimals[0]?.id || ""}
              onChange={(e) => setVisitAnimalId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#14532D]"
            >
              {scopedAnimals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({t(`species.${a.species}`)}) — {a.earTagId}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("homeVisit.preferredDate")}
              </label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#14532D]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("homeVisit.timeSlot")}
              </label>
              <select
                value={visitSlot}
                onChange={(e) => setVisitSlot(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#14532D]"
              >
                <option value="Morning (08:00 AM - 12:00 PM)">
                  {t("homeVisit.slots.morning")}
                </option>
                <option value="Afternoon (12:00 PM - 04:00 PM)">
                  {t("homeVisit.slots.afternoon")}
                </option>
                <option value="Evening (04:00 PM - 07:00 PM)">
                  {t("homeVisit.slots.evening")}
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("homeVisit.landmark")}
              </label>
              <input
                type="text"
                required
                value={visitLandmark}
                onChange={(e) => setVisitLandmark(e.target.value)}
                placeholder={t("homeVisit.landmarkPlaceholder")}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#14532D]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t("phase2Preview.selectUrgency")}
              </label>
              <select
                value={visitUrgency}
                onChange={(e) =>
                  setVisitUrgency(e.target.value as UrgencyLevel)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#14532D]"
              >
                <option value="Routine">{t("vetPortal.urgency.Routine")}</option>
                <option value="High">{t("vetPortal.urgency.High")}</option>
                <option value="SOS">{t("vetPortal.urgency.SOS")}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t("homeVisit.reason")} *
            </label>
            <textarea
              required
              rows={2}
              value={visitReason}
              onChange={(e) => setVisitReason(e.target.value)}
              placeholder={t("homeVisit.reasonPlaceholder")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#14532D]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            {t("homeVisit.submitVisit")}
          </button>
        </form>

        {/* Farmer's Home Visit Bookings Status Cards */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t("homeVisit.myBookings")} ({visibleVisits.length})
          </h3>
          {visibleVisits.map((v) => {
            const animal = animals.find((a) => a.id === v.animalId);
            return (
              <div
                key={v.id}
                className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {animal?.name} ({animal?.earTagId})
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      v.status === "Completed"
                        ? "bg-emerald-100 text-[#14532D]"
                        : v.status === "Accepted"
                        ? "bg-emerald-50 text-[#14532D] border border-emerald-200"
                        : v.status === "Rescheduled"
                        ? "bg-amber-100 text-[#D97706]"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {t(`vetPortal.status.${v.status}`)}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{v.reason}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {v.requestedDate}
                  </span>
                  {v.preferredTimeSlot && <span>• {v.preferredTimeSlot}</span>}
                  {v.villageLandmark && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {v.villageLandmark}
                    </span>
                  )}
                </div>
                {v.vetScheduleNote && (
                  <div className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900">
                    {t("homeVisit.vetNote")}: {v.vetScheduleNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
