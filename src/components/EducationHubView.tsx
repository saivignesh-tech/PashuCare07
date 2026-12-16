"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  Play,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SEED_EDUCATION_VIDEOS } from "@/data/seedData";
import type { EducationCategory, EducationVideo } from "@/types/pashucare";

const CATEGORIES: ("ALL" | EducationCategory)[] = [
  "ALL",
  "Dairy Farming",
  "Goat Care",
  "Sheep Diseases",
  "Buffalo Nutrition",
];

export function EducationHubView() {
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<
    "ALL" | EducationCategory
  >("ALL");
  const [activeVideo, setActiveVideo] = useState<EducationVideo | null>(null);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === "ALL") return SEED_EDUCATION_VIDEOS;
    return SEED_EDUCATION_VIDEOS.filter((v) => v.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <BookOpen className="h-5 w-5 text-[#14532D]" />
            <span>{t("education.title")}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {t("education.subtitle")}
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                active
                  ? "border-[#14532D] bg-[#14532D] text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40"
              }`}
            >
              {t(`education.categories.${cat}`)}
            </button>
          );
        })}
      </div>

      {/* Video Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredVideos.map((vid) => (
          <div
            key={vid.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-emerald-300 hover:shadow-sm"
          >
            <div>
              {/* Video Poster / Play Trigger */}
              <button
                type="button"
                onClick={() => setActiveVideo(vid)}
                className="group relative block h-40 w-full overflow-hidden bg-slate-900 text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://img.youtube.com/vi/${vid.youtubeId}/hqdefault.jpg`}
                  alt={vid.title}
                  className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#14532D]/95 text-white shadow-lg transition-transform group-hover:scale-110">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </div>
                </div>
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-bold text-white">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-0.5">
                    <Globe className="h-3 w-3 text-emerald-300" />
                    {t(`languages.${vid.languageCode}`)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-0.5">
                    <Clock className="h-3 w-3 text-amber-300" />
                    {vid.duration}
                  </span>
                </div>
              </button>

              {/* Card Body */}
              <div className="space-y-2.5 p-4">
                <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-[#14532D]">
                  {t(`education.categories.${vid.category}`)}
                </span>
                <h3 className="text-sm font-bold leading-snug text-slate-900">
                  {vid.title}
                </h3>
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {t("education.takeawaysTitle")}
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {vid.takeaways.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 p-3">
              <button
                type="button"
                onClick={() => setActiveVideo(vid)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-[#14532D] transition-colors hover:bg-emerald-100"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{t("education.watchBtn")}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Embedded Video Player Modal */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#14532D]">
                  <span>
                    {t(`education.categories.${activeVideo.category}`)}
                  </span>
                  <span>•</span>
                  <span>{t(`languages.${activeVideo.languageCode}`)}</span>
                  <span>•</span>
                  <span>{activeVideo.duration}</span>
                </div>
                <h3 className="mt-0.5 text-base font-bold text-slate-900">
                  {activeVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
                <iframe
                  title={activeVideo.title}
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1`}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  {t("education.takeawaysTitle")}
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {activeVideo.takeaways.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
