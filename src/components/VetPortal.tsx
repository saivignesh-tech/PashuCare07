"use client";

import React, { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  FileText,
  Home,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  Send,
  Stethoscope,
  Trash2,
  Truck,
  Video,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type {
  Animal,
  PrescriptionItem,
  TriageCase,
  UrgencyLevel,
} from "@/types/pashucare";
import { AnimalQRCardModal } from "./AnimalQRCardModal";
import { VoiceInputButton } from "./VoiceInputButton";

const URGENCY_ORDER: Record<UrgencyLevel, number> = {
  SOS: 0,
  High: 1,
  Routine: 2,
};

export function VetPortal() {
  const { t } = useLanguage();
  const {
    farmers,
    animals,
    triageCases,
    homeVisits,
    medicineOrders,
    addConsultationMessage,
    replyToTriageCase,
    resolveTriageCase,
    updateHomeVisit,
    advanceOrderStatus,
  } = usePashuCare();

  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [selectedAnimalQR, setSelectedAnimalQR] = useState<Animal | null>(null);

  // Threaded message input inside drawer
  const [threadInput, setThreadInput] = useState("");

  // Digital Prescription Builder state (with price)
  const [vetNotes, setVetNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("2026-12-15");
  const [rxItems, setRxItems] = useState<PrescriptionItem[]>([
    { medicine: "", dosage: "", duration: "", price: 180 },
  ]);

  // Home Visit Reschedule inline state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("2026-12-12");
  const [rescheduleSlot, setRescheduleSlot] = useState(
    "Morning (08:00 AM - 12:00 PM)"
  );
  const [rescheduleNote, setRescheduleNote] = useState("");

  const activeCase = useMemo(
    () => triageCases.find((c) => c.id === activeCaseId) ?? null,
    [triageCases, activeCaseId]
  );

  const sortedTriage = useMemo(() => {
    return [...triageCases].sort((a, b) => {
      const diff = URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency];
      if (diff !== 0) return diff;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [triageCases]);

  const sosCount = triageCases.filter(
    (c) =>
      c.urgency === "SOS" &&
      c.status !== "Prescribed" &&
      c.status !== "Resolved"
  ).length;
  const highCount = triageCases.filter(
    (c) =>
      c.urgency === "High" &&
      c.status !== "Prescribed" &&
      c.status !== "Resolved"
  ).length;
  const pendingVisits = homeVisits.filter(
    (v) => v.status !== "Completed"
  ).length;

  const openReplyDrawer = (c: TriageCase) => {
    setActiveCaseId(c.id);
    setVetNotes(c.vetNotes ?? "");
    setFollowUpDate(c.followUpDate ?? "2026-12-15");
    setThreadInput("");
    setRxItems(
      c.prescriptions && c.prescriptions.length > 0
        ? c.prescriptions.map((p) => ({
            ...p,
            price: typeof p.price === "number" ? p.price : 150,
          }))
        : [{ medicine: "", dosage: "", duration: "", price: 180 }]
    );
  };

  const handleSendThreadMessage = async () => {
    if (!activeCase || !threadInput.trim()) return;
    await addConsultationMessage(activeCase.id, {
      senderRole: "veterinarian",
      senderName: "Veterinary Officer",
      text: threadInput,
    });
    setThreadInput("");
  };

  const handleSaveRx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    const validRx = rxItems
      .filter((r) => r.medicine.trim() !== "")
      .map((r) => ({ ...r, price: Number(r.price) || 0 }));
    await replyToTriageCase(activeCase.id, {
      vetNotes: vetNotes.trim(),
      prescriptions: validRx,
      followUpDate,
    });
    setActiveCaseId(null);
  };

  const handleConfirmReschedule = async (visitId: string) => {
    await updateHomeVisit(visitId, {
      status: "Rescheduled",
      requestedDate: rescheduleDate,
      preferredTimeSlot: rescheduleSlot,
      vetScheduleNote: rescheduleNote.trim() || undefined,
    });
    setRescheduleId(null);
    setRescheduleNote("");
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
      {/* Header & KPI Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-[#14532D]" />
              <h1 className="text-xl font-bold text-slate-900">
                {t("vetPortal.title")}
              </h1>
            </div>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              {t("vetPortal.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2">
              <div className="text-[11px] font-semibold text-[#DC2626]">
                {t("vetPortal.urgency.SOS")}
              </div>
              <div className="text-xl font-bold text-red-900">{sosCount}</div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2">
              <div className="text-[11px] font-semibold text-[#D97706]">
                {t("vetPortal.urgency.High")}
              </div>
              <div className="text-xl font-bold text-amber-900">
                {highCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
              <div className="text-[11px] font-semibold text-slate-600">
                {t("vetPortal.homeVisits")}
              </div>
              <div className="text-xl font-bold text-slate-900">
                {pendingVisits}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2">
              <div className="text-[11px] font-semibold text-[#14532D]">
                {t("nav.animals")}
              </div>
              <div className="text-xl font-bold text-emerald-950">
                {animals.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Triage Queue (SOS > High > Routine) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#14532D]" />
              <h2 className="text-base font-bold text-slate-900">
                {t("vetPortal.triageQueue")}
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {t("vetPortal.casesCount", { count: sortedTriage.length })}
            </span>
          </div>

          <div className="space-y-3">
            {sortedTriage.map((c) => {
              const animal = animals.find((a) => a.id === c.animalId);
              const farmer = farmers.find((f) => f.id === c.farmerId);
              const urgencyStyle =
                c.urgency === "SOS"
                  ? "border-red-200 bg-red-50/50"
                  : c.urgency === "High"
                  ? "border-amber-200 bg-amber-50/40"
                  : "border-slate-200 bg-slate-50/60";

              const badgeStyle =
                c.urgency === "SOS"
                  ? "bg-[#DC2626] text-white animate-pulse"
                  : c.urgency === "High"
                  ? "bg-[#D97706] text-white"
                  : "bg-[#14532D] text-white";

              return (
                <div
                  key={c.id}
                  className={`rounded-xl border p-4 transition-colors ${urgencyStyle}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle}`}
                        >
                          {c.urgency === "SOS" && (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {t(`vetPortal.urgency.${c.urgency}`)}
                        </span>
                        <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-800">
                          {t(`vetTerms.${c.symptomKey}`)}
                        </span>
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {t(`vetPortal.status.${c.status}`)}
                        </span>
                        {(c.photoUrl || c.videoUrl) && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#14532D]">
                            {c.photoUrl && <ImageIcon className="h-3 w-3" />}
                            {c.videoUrl && <Video className="h-3 w-3" />}
                            {t("vetPortal.mediaBadge")}
                          </span>
                        )}
                      </div>

                      <div className="text-sm font-bold text-slate-900">
                        {animal
                          ? `${animal.name} (${t(`species.${animal.species}`)} • ${animal.breed})`
                          : c.animalLabel ?? t("sos.unknownAnimal")}{" "}
                        {animal && (
                          <span className="ml-1 font-mono text-xs font-medium text-slate-500">
                            [{animal.earTagId}]
                          </span>
                        )}
                      </div>

                      {c.geoLocation && (
                        <div className="inline-flex items-center gap-1 rounded bg-red-100/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-900">
                          <MapPin className="h-3 w-3 text-[#DC2626]" />
                          <span>{c.geoLocation}</span>
                        </div>
                      )}

                      {farmer && (
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <span className="font-medium">{farmer.name}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {farmer.village}, {farmer.district}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {farmer.phone}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {animal && (
                        <button
                          type="button"
                          onClick={() => setSelectedAnimalQR(animal)}
                          title={t("module2.viewCard")}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                        >
                          <QrCode className="h-4 w-4 text-[#14532D]" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openReplyDrawer(c)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0f3f22]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>{t("vetPortal.openDrawer")}</span>
                      </button>
                      {c.status !== "Resolved" && (
                        <button
                          type="button"
                          onClick={() => resolveTriageCase(c.id)}
                          title={t("vetPortal.status.Resolved")}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#14532D] hover:bg-emerald-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{t("vetPortal.status.Resolved")}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                    {c.symptomsSummary}
                  </p>

                  {c.prescriptions && c.prescriptions.length > 0 && (
                    <div className="mt-2.5 rounded-lg border border-emerald-200 bg-white p-2.5 text-xs">
                      <div className="font-semibold text-[#14532D]">
                        {t("vetPortal.rxIssuedCount", {
                          count: c.prescriptions.length,
                        })}
                      </div>
                      <ul className="mt-1 space-y-0.5 text-slate-600">
                        {c.prescriptions.map((p, idx) => (
                          <li key={idx}>
                            • <span className="font-medium">{p.medicine}</span>{" "}
                            — {p.dosage} ({p.duration}) •{" "}
                            <span className="font-semibold text-slate-800">
                              ₹{p.price ?? 0}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Home Visit Request Manager + Quick Animal QR Lookup */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3.5 flex items-center gap-2">
              <Home className="h-4 w-4 text-[#D97706]" />
              <h2 className="text-base font-bold text-slate-900">
                {t("vetPortal.homeVisits")}
              </h2>
            </div>

            <div className="space-y-3">
              {homeVisits.map((v) => {
                const farmer = farmers.find((f) => f.id === v.farmerId);
                const animal = animals.find((a) => a.id === v.animalId);
                const isRescheduling = rescheduleId === v.id;

                return (
                  <div
                    key={v.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              v.urgency === "SOS"
                                ? "bg-red-100 text-[#DC2626]"
                                : "bg-emerald-100 text-[#14532D]"
                            }`}
                          >
                            {t(`vetPortal.urgency.${v.urgency}`)}
                          </span>
                          <span className="font-bold text-slate-900">
                            {farmer?.name}
                          </span>
                        </div>
                        <div className="mt-1 text-slate-600">
                          {animal?.name} ({animal?.earTagId}) •{" "}
                          {v.villageLandmark ||
                            `${farmer?.village}, ${farmer?.district}`}
                        </div>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          v.status === "Completed"
                            ? "border-emerald-200 bg-emerald-50 text-[#14532D]"
                            : v.status === "Accepted"
                            ? "border-emerald-200 bg-white text-[#14532D]"
                            : v.status === "Rescheduled"
                            ? "border-amber-200 bg-amber-50 text-[#D97706]"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {t(`vetPortal.status.${v.status}`)}
                      </span>
                    </div>

                    <p className="mt-2 text-slate-700">{v.reason}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {v.requestedDate}
                      </span>
                      {v.preferredTimeSlot && (
                        <span>• {v.preferredTimeSlot}</span>
                      )}
                    </div>

                    {v.vetScheduleNote && (
                      <div className="mt-1.5 rounded bg-white px-2 py-1 text-[11px] text-slate-600 border border-slate-200">
                        {v.vetScheduleNote}
                      </div>
                    )}

                    {isRescheduling && (
                      <div className="mt-3 space-y-2 rounded-lg border border-amber-200 bg-white p-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={rescheduleDate}
                            onChange={(e) => setRescheduleDate(e.target.value)}
                            className="rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                          <select
                            value={rescheduleSlot}
                            onChange={(e) => setRescheduleSlot(e.target.value)}
                            className="rounded border border-slate-200 px-2 py-1 text-xs"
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
                        <input
                          type="text"
                          value={rescheduleNote}
                          onChange={(e) => setRescheduleNote(e.target.value)}
                          placeholder={t("vetPortal.optionalNotePlaceholder")}
                          className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRescheduleId(null)}
                            className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600"
                          >
                            {t("phase2Preview.close")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmReschedule(v.id)}
                            className="rounded bg-[#D97706] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            {t("vetPortal.rescheduleVisit")}
                          </button>
                        </div>
                      </div>
                    )}

                    {v.status !== "Completed" && (
                      <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-200 pt-2.5">
                        {v.status === "Requested" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateHomeVisit(v.id, { status: "Accepted" })
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3 w-3" />
                            {t("vetPortal.acceptVisit")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleId(v.id);
                            setRescheduleDate(v.requestedDate);
                            setRescheduleSlot(
                              v.preferredTimeSlot ||
                                "Morning (08:00 AM - 12:00 PM)"
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#D97706] px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
                        >
                          <CalendarClock className="h-3 w-3" />
                          {t("vetPortal.rescheduleVisit")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateHomeVisit(v.id, { status: "Completed" })
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-2.5 py-1 font-semibold text-white hover:bg-[#0f3f22]"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {t("vetPortal.markVisited")}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Vet Pharmacy Orders Dispatch */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#14532D]" />
              <h2 className="text-sm font-bold text-slate-900">
                {t("pharmacy.ordersTitle")} ({medicineOrders.length})
              </h2>
            </div>
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {medicineOrders.map((order) => {
                const owner = farmers.find((f) => f.id === order.farmerId);
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        #{order.id.toUpperCase()}
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#14532D]">
                        {t(`pharmacy.steps.${order.status}`)}
                      </span>
                    </div>
                    <div className="mt-1 text-slate-600">
                      {owner?.name ?? order.farmerId} • {order.deliveryAddress}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-bold text-[#14532D]">
                        ₹{order.totalAmount} ({order.items.length})
                      </span>
                      {order.status !== "Delivered" && (
                        <button
                          type="button"
                          onClick={() => advanceOrderStatus(order.id)}
                          className="rounded-md bg-[#14532D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0f3f22]"
                        >
                          {t("pharmacy.advanceStep")}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Animal Directory Lookup */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#14532D]" />
              <h2 className="text-sm font-bold text-slate-900">
                {t("vetPortal.animalDirectory")} ({animals.length})
              </h2>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {animals.map((a) => {
                const owner = farmers.find((f) => f.id === a.farmerId);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAnimalQR(a)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition-colors hover:border-[#14532D] hover:bg-emerald-50/40"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {a.name} • {t(`species.${a.species}`)} ({a.breed})
                      </div>
                      <div className="text-slate-500">
                        {owner?.name} — {owner?.village}
                      </div>
                    </div>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-[#14532D]">
                      {a.earTagId}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Consultation Reply Drawer (QR Card + Uploaded Media + Threaded Chat + Rx with Price) */}
      {activeCase && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
        >
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t("vetPortal.rxBuilderTitle")}
                </h3>
                <p className="text-xs text-slate-500">
                  {t(`vetTerms.${activeCase.symptomKey}`)} •{" "}
                  {t(`vetPortal.urgency.${activeCase.urgency}`)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCaseId(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Animal QR Health Card Summary */}
              {(() => {
                const animal = animals.find(
                  (a) => a.id === activeCase.animalId
                );
                const farmer = farmers.find(
                  (f) => f.id === activeCase.farmerId
                );
                if (!animal) {
                  return (
                    <div className="rounded-xl border border-red-200 bg-red-50/60 p-4 text-xs">
                      <div className="font-bold text-[#DC2626]">
                        {activeCase.animalLabel ?? t("sos.unknownAnimal")}
                      </div>
                      <div className="mt-1 text-slate-700">
                        {farmer?.name} • {farmer?.village}, {farmer?.district} •{" "}
                        {farmer?.phone}
                      </div>
                      {activeCase.geoLocation && (
                        <div className="mt-1 font-mono text-[11px] text-red-900">
                          {t("vetPortal.gpsLabel")}: {activeCase.geoLocation}
                        </div>
                      )}
                    </div>
                  );
                }
                const qrPayload = JSON.stringify({
                  earTagId: animal.earTagId,
                  name: animal.name,
                  species: animal.species,
                  breed: animal.breed,
                  owner: farmer?.name,
                  phone: farmer?.phone,
                });
                return (
                  <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 sm:flex-row sm:items-center">
                    <div className="space-y-1 text-xs">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                        {t("vetPortal.qrCardSummary")}
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {animal.name} ({t(`species.${animal.species}`)} •{" "}
                        {animal.breed})
                      </div>
                      <div className="font-mono text-xs font-semibold text-slate-700">
                        {animal.earTagId} • {animal.age} • {animal.weightKg}{" "}
                        {t("common.kg")}
                      </div>
                      <div className="text-slate-600">
                        {farmer?.name} • {farmer?.village}, {farmer?.district} •{" "}
                        {farmer?.phone}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedAnimalQR(animal)}
                        className="mt-1 inline-flex items-center gap-1 font-bold text-[#14532D] hover:underline"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>{t("module2.viewCard")}</span>
                      </button>
                    </div>
                    <div className="shrink-0 self-start rounded-lg border border-slate-200 bg-white p-2">
                      <QRCodeSVG
                        value={qrPayload}
                        size={76}
                        fgColor="#14532D"
                        bgColor="#FFFFFF"
                      />
                    </div>
                  </div>
                );
              })()}

              {/* Uploaded Photo / Video Media */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("vetPortal.uploadedMedia")}
                </div>
                {!activeCase.photoUrl && !activeCase.videoUrl ? (
                  <p className="text-xs text-slate-500">
                    {t("vetPortal.noMedia")}
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeCase.photoUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={activeCase.photoUrl}
                        alt="Farmer symptom upload"
                        className="max-h-48 w-full rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    {activeCase.videoUrl && (
                      <video
                        controls
                        src={activeCase.videoUrl}
                        className="max-h-48 w-full rounded-lg border border-slate-200 bg-black"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Farmer <-> Vet Threaded Reply Box */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <MessageSquare className="h-4 w-4 text-[#14532D]" />
                  <span>{t("vetPortal.threadTitle")}</span>
                </div>
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {(activeCase.messages ?? []).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-3 py-2 text-xs ${
                        m.senderRole === "veterinarian"
                          ? "ml-6 border border-emerald-200 bg-emerald-50 text-slate-900"
                          : "mr-6 border border-slate-200 bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                        <span>{m.senderName}</span>
                        <span>{m.createdAt.slice(0, 10)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line">{m.text}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={threadInput}
                    onChange={(e) => setThreadInput(e.target.value)}
                    placeholder={t("vetPortal.replyPlaceholder")}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#14532D] focus:bg-white"
                  />
                  <VoiceInputButton
                    compact
                    onTranscript={(spoken) =>
                      setThreadInput((prev) =>
                        prev.trim() ? `${prev.trim()} ${spoken}` : spoken
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={handleSendThreadMessage}
                    className="shrink-0 rounded-lg border border-[#14532D] bg-emerald-50 px-3 py-2 text-xs font-bold text-[#14532D] hover:bg-emerald-100"
                  >
                    {t("vetPortal.sendReply")}
                  </button>
                </div>
              </div>

              {/* Digital Prescription Builder Form */}
              <form onSubmit={handleSaveRx} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    {t("vetPortal.vetNotes")} *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={vetNotes}
                    onChange={(e) => setVetNotes(e.target.value)}
                    placeholder={t("vetPortal.vetNotesPlaceholder")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#14532D] focus:bg-white"
                  />
                </div>

                {/* Digital Prescription Lines with Price */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {t("vetPortal.rxSectionTitle")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRxItems((prev) => [
                          ...prev,
                          { medicine: "", dosage: "", duration: "", price: 150 },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#14532D] hover:bg-emerald-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t("vetPortal.addMedLine")}</span>
                    </button>
                  </div>

                  {rxItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          {t("vetPortal.medicineLabel")}
                        </label>
                        <input
                          type="text"
                          value={item.medicine}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRxItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, medicine: val } : row
                              )
                            );
                          }}
                          placeholder="e.g., Enrofloxacin 10%"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          {t("vetPortal.dosageLabel")}
                        </label>
                        <input
                          type="text"
                          value={item.dosage}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRxItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, dosage: val } : row
                              )
                            );
                          }}
                          placeholder="15 ml IM OD"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          {t("vetPortal.durationLabel")}
                        </label>
                        <input
                          type="text"
                          value={item.duration}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRxItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, duration: val } : row
                              )
                            );
                          }}
                          placeholder="3 Days"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                        />
                      </div>
                      <div className="flex items-end gap-1 sm:col-span-3">
                        <div className="w-full">
                          <label className="mb-1 block text-[11px] font-medium text-slate-500">
                            {t("vetPortal.priceLabel")}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={item.price}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setRxItems((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, price: val } : row
                                )
                              );
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#14532D]"
                          />
                        </div>
                        {rxItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setRxItems((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t("vetPortal.followUpLabel")}
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                  />
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0f3f22]"
                >
                  <Send className="h-4 w-4" />
                  <span>{t("vetPortal.saveRxBtn")}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <AnimalQRCardModal
        animal={selectedAnimalQR}
        onClose={() => setSelectedAnimalQR(null)}
      />
    </main>
  );
}
