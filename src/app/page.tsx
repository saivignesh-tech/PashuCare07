"use client";

import React from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LandingScreen } from "@/components/LandingScreen";
import { FarmerPortal } from "@/components/FarmerPortal";
import { VetPortal } from "@/components/VetPortal";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";

export default function HomePage() {
  const { isHydrated, role } = usePashuCare();
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      {!isHydrated ? (
        <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
          {t("common.loading")}
        </div>
      ) : role === null ? (
        <LandingScreen />
      ) : role === "farmer" ? (
        <FarmerPortal />
      ) : (
        <VetPortal />
      )}
      <Footer />
    </div>
  );
}
