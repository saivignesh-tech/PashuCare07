"use client";

import React, { useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";

export function Footer() {
  const { t } = useLanguage();
  const { resetDemoData } = usePashuCare();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <footer className="no-print border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:px-6">
        <span>{t("footer.tagline")}</span>

        <div className="flex items-center gap-3">
          {resetDone && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#14532D]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t("footer.resetDone")}
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t("footer.resetDemo")}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
