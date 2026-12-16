"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  HeartPulse,
  Plus,
  Syringe,
  Tag,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import { computeAllSchedules, getTodayDateString } from "@/lib/scheduleEngine";
import type { Animal, ScheduleStatus } from "@/types/pashucare";

interface HealthScheduleViewProps {
  animals: Animal[];
  onOpenAnimalCard: (animal: Animal) => void;
}

export function HealthScheduleView({
  animals,
  onOpenAnimalCard,
}: HealthScheduleViewProps) {
  const { t } = useLanguage();
  const { farmers, completeScheduleTask, logBreedingAi } = usePashuCare();

  const [statusFilter, setStatusFilter] = useState<"ALL" | ScheduleStatus>(
    "ALL"
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiAnimalId, setAiAnimalId] = useState(animals[0]?.id ?? "");
  const [aiDate, setAiDate] = useState(getTodayDateString());

  const tasks = useMemo(() => computeAllSchedules(animals), [animals]);

  const counts = useMemo(() => {
    return {
      Overdue: tasks.filter((x) => x.status === "Overdue").length,
      DueThisWeek: tasks.filter((x) => x.status === "DueThisWeek").length,
      Upcoming: tasks.filter((x) => x.status === "Upcoming").length,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (statusFilter === "ALL") return tasks;
    return tasks.filter((x) => x.status === statusFilter);
  }, [tasks, statusFilter]);

  const handleComplete = async (animalId: string, type: Parameters<typeof completeScheduleTask>[1]) => {
    await completeScheduleTask(animalId, type);
    setToastMsg(t("schedule.completedToast"));
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleLogAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = aiAnimalId || animals[0]?.id;
    if (!targetId || !aiDate) return;
    await logBreedingAi(targetId, aiDate);
    setShowAiModal(false);
    setToastMsg(t("schedule.completedToast"));
    setTimeout(() => setToastMsg(null), 3500);
  };

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CalendarClock className="h-5 w-5 text-[#14532D]" />
            <span>{t("schedule.title")}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {t("schedule.subtitle")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAiAnimalId(animals[0]?.id ?? "");
            setShowAiModal(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#14532D] transition-colors hover:bg-emerald-100"
        >
          <Plus className="h-4 w-4" />
          <span>{t("schedule.logAiBtn")}</span>
        </button>
      </div>

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-[#14532D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Summary & Status Filter Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`rounded-xl border p-3 text-left transition-all ${
            statusFilter === "ALL"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
          }`}
        >
          <div className="text-[11px] font-semibold opacity-80">
            {t("schedule.filterAll")}
          </div>
          <div className="mt-0.5 text-xl font-bold">{tasks.length}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("Overdue")}
          className={`rounded-xl border p-3 text-left transition-all ${
            statusFilter === "Overdue"
              ? "border-[#DC2626] bg-[#DC2626] text-white"
              : "border-red-200 bg-red-50/70 text-[#DC2626] hover:bg-red-100/70"
          }`}
        >
          <div className="text-[11px] font-semibold">
            {t("schedule.status.Overdue")}
          </div>
          <div className="mt-0.5 text-xl font-bold">{counts.Overdue}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("DueThisWeek")}
          className={`rounded-xl border p-3 text-left transition-all ${
            statusFilter === "DueThisWeek"
              ? "border-[#D97706] bg-[#D97706] text-white"
              : "border-amber-200 bg-amber-50/70 text-[#D97706] hover:bg-amber-100/70"
          }`}
        >
          <div className="text-[11px] font-semibold">
            {t("schedule.status.DueThisWeek")}
          </div>
          <div className="mt-0.5 text-xl font-bold">{counts.DueThisWeek}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("Upcoming")}
          className={`rounded-xl border p-3 text-left transition-all ${
            statusFilter === "Upcoming"
              ? "border-[#14532D] bg-[#14532D] text-white"
              : "border-emerald-200 bg-emerald-50/70 text-[#14532D] hover:bg-emerald-100/70"
          }`}
        >
          <div className="text-[11px] font-semibold">
            {t("schedule.status.Upcoming")}
          </div>
          <div className="mt-0.5 text-xl font-bold">{counts.Upcoming}</div>
        </button>
      </div>

      {/* Tasks List */}
      <div className="space-y-2.5">
        {animals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            {t("farmerPortal.emptyNoAnimals")}
          </div>
        ) : (
        filteredTasks.map((task) => {
          const animal = animals.find((a) => a.id === task.animalId);
          if (!animal) return null;
          const owner = farmers.find((f) => f.id === animal.farmerId);

          const isBreeding =
            task.type === "HeatCycle" || task.type === "PregnancyCheck";

          const containerStyle =
            task.status === "Overdue"
              ? "border-red-200 bg-red-50/40"
              : task.status === "DueThisWeek"
              ? "border-amber-200 bg-amber-50/40"
              : "border-emerald-200/80 bg-emerald-50/25";

          const badgeStyle =
            task.status === "Overdue"
              ? "bg-[#DC2626] text-white"
              : task.status === "DueThisWeek"
              ? "bg-[#D97706] text-white"
              : "bg-[#14532D] text-white";

          const deltaLabel =
            task.daysUntilDue < 0
              ? t("schedule.daysOverdue", { days: Math.abs(task.daysUntilDue) })
              : task.daysUntilDue === 0
              ? t("schedule.dueToday")
              : t("schedule.daysDue", { days: task.daysUntilDue });

          return (
            <div
              key={task.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${containerStyle}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    task.status === "Overdue"
                      ? "bg-red-100 text-[#DC2626]"
                      : task.status === "DueThisWeek"
                      ? "bg-amber-100 text-[#D97706]"
                      : "bg-emerald-100 text-[#14532D]"
                  }`}
                >
                  {isBreeding ? (
                    <HeartPulse className="h-4 w-4" />
                  ) : task.type === "Deworming" ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <Syringe className="h-4 w-4" />
                  )}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle}`}
                    >
                      {task.status === "Overdue" && (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {t(`schedule.status.${task.status}`)} • {deltaLabel}
                    </span>
                    <span className="font-bold text-slate-900">
                      {t(`schedule.tasks.${task.type}`)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-slate-700">
                    <button
                      type="button"
                      onClick={() => onOpenAnimalCard(animal)}
                      className="font-bold text-[#14532D] hover:underline"
                    >
                      {animal.name} ({t(`species.${animal.species}`)} •{" "}
                      {animal.breed})
                    </button>
                    <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 border border-slate-200">
                      <Tag className="h-2.5 w-2.5" />
                      {animal.earTagId}
                    </span>
                    {owner && (
                      <span className="text-slate-500">
                        • {owner.name} ({owner.village})
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span>
                      {t("schedule.lastRecorded")}:{" "}
                      <strong className="text-slate-700">
                        {task.lastDate ?? t("schedule.notRecorded")}
                      </strong>
                    </span>
                    <span>
                      {task.dueEndDate
                        ? `${t("schedule.windowLabel")}: `
                        : `${t("schedule.dueDate")}: `}
                      <strong className="text-slate-800">
                        {task.dueEndDate
                          ? `${task.dueDate} → ${task.dueEndDate}`
                          : task.dueDate}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleComplete(task.animalId, task.type)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#0f3f22]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t("schedule.markCompleted")}</span>
              </button>
            </div>
          );
        })
        )}
      </div>

      {/* Log Breeding / AI Modal */}
      {showAiModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">
                {t("schedule.logAiTitle")}
              </h3>
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleLogAi} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("phase2Preview.selectAnimal")}
                </label>
                <select
                  value={aiAnimalId}
                  onChange={(e) => setAiAnimalId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                >
                  {animals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({t(`species.${a.species}`)}) — {a.earTagId}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("module2.dateAdministered")}
                </label>
                <input
                  type="date"
                  required
                  value={aiDate}
                  onChange={(e) => setAiDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-[#14532D]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0f3f22]"
              >
                {t("schedule.logAiSave")}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
