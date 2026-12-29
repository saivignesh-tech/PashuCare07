"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Package,
  Pill,
  ShoppingCart,
  Trash2,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePashuCare } from "@/context/PashuCareContext";
import type {
  Animal,
  DeliveryMethod,
  MedicineOrder,
  OrderStatus,
  PrescriptionItem,
} from "@/types/pashucare";

const ORDER_STEPS: OrderStatus[] = [
  "Prescribed",
  "Packed at Vet Pharmacy",
  "Out for Village Delivery",
  "Delivered",
];

function getStatusBadgeStyle(status: OrderStatus): string {
  switch (status) {
    case "Delivered":
      return "border-emerald-300 bg-emerald-100 text-[#14532D]";
    case "Out for Village Delivery":
      return "border-amber-300 bg-amber-100 text-[#D97706]";
    case "Packed at Vet Pharmacy":
      return "border-emerald-200 bg-emerald-50 text-[#14532D]";
    case "Prescribed":
    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

interface PharmacyOrdersViewProps {
  scopedAnimals: Animal[];
}

export function PharmacyOrdersView({ scopedAnimals }: PharmacyOrdersViewProps) {
  const { t } = useLanguage();
  const {
    animals,
    activeFarmer,
    activeFarmerId,
    triageCases,
    cartItems,
    medicineOrders,
    addToCart,
    removeFromCart,
    placeMedicineOrder,
    advanceOrderStatus,
  } = usePashuCare();

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("COD");
  const [deliveryAddress, setDeliveryAddress] = useState(
    activeFarmer
      ? `${activeFarmer.village}, ${activeFarmer.district}`
      : "Village Milk Collection Society"
  );
  const [latestConfirmedOrderId, setLatestConfirmedOrderId] = useState<
    string | null
  >(null);

  const prescribedCases = triageCases.filter(
    (c) =>
      c.farmerId === activeFarmerId &&
      c.prescriptions &&
      c.prescriptions.length > 0
  );

  const myOrders = medicineOrders.filter((o) => o.farmerId === activeFarmerId);

  const cartTotal = cartItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0),
    0
  );

  const resolveAddress = () =>
    deliveryAddress.trim() ||
    (activeFarmer
      ? `${activeFarmer.village}, ${activeFarmer.district}`
      : "Village Delivery");

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    const created = await placeMedicineOrder({
      farmerId: activeFarmerId,
      animalId: scopedAnimals[0]?.id,
      deliveryMethod,
      deliveryAddress: resolveAddress(),
    });
    if (created) {
      setLatestConfirmedOrderId(created.id);
    }
  };

  const handleOrderFullRx = async (
    caseId: string,
    animalId: string,
    animalName: string | undefined,
    prescriptions: PrescriptionItem[]
  ) => {
    if (prescriptions.length === 0) return;
    const created = await placeMedicineOrder({
      farmerId: activeFarmerId,
      animalId,
      deliveryMethod,
      deliveryAddress: resolveAddress(),
      itemsOverride: prescriptions.map((med) => ({
        medicine: med.medicine,
        dosage: med.dosage,
        duration: med.duration,
        quantity: med.duration ? `1 Course (${med.duration})` : "1 Unit",
        price: med.price ?? 150,
        caseId,
        animalName,
      })),
    });
    if (created) {
      setLatestConfirmedOrderId(created.id);
    }
  };

  const latestConfirmedOrder: MedicineOrder | undefined =
    latestConfirmedOrderId
      ? myOrders.find((o) => o.id === latestConfirmedOrderId)
      : undefined;

  return (
    <div className="space-y-6">
      {/* Honest Demo Transparency Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <p className="leading-relaxed">{t("pharmacy.simulatedNotice")}</p>
        </div>
        <span className="shrink-0 rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#D97706]">
          {t("pharmacy.simulatedBadge")}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Digital Prescriptions List */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Pill className="h-5 w-5 text-[#14532D]" />
            <span>{t("pharmacy.prescriptionsTitle")}</span>
          </h2>

          {prescribedCases.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
              {t("pharmacy.noPrescriptions")}
            </p>
          ) : (
            <div className="space-y-3">
              {prescribedCases.map((c) => {
                const animal = animals.find((a) => a.id === c.animalId);
                const prescriptions = c.prescriptions ?? [];
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2">
                      <div>
                        <div className="font-bold text-slate-900">
                          {animal?.name} ({animal?.earTagId}) —{" "}
                          {t(`vetTerms.${c.symptomKey}`)}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {t("common.rxDate")}: {c.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleOrderFullRx(
                            c.id,
                            c.animalId,
                            animal?.name,
                            prescriptions
                          )
                        }
                        className="rounded-lg bg-[#D97706] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs transition-colors hover:bg-amber-700"
                      >
                        {t("pharmacy.orderFullRx")}
                      </button>
                    </div>
                    {c.vetNotes && (
                      <p className="mt-2 text-slate-600">{c.vetNotes}</p>
                    )}
                    <div className="mt-3 space-y-2">
                      {prescriptions.map((med, idx) => {
                        const inCart = cartItems.some(
                          (ci) =>
                            ci.medicine === med.medicine && ci.caseId === c.id
                        );
                        return (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                          >
                            <div>
                              <div className="font-bold text-slate-900">
                                {med.medicine}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {med.dosage} • {med.duration}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-[#14532D]">
                                ₹{med.price ?? 150}
                              </span>
                              <button
                                type="button"
                                disabled={inCart}
                                onClick={() =>
                                  addToCart({
                                    medicine: med.medicine,
                                    dosage: med.dosage,
                                    duration: med.duration,
                                    quantity: med.duration
                                      ? `1 Course (${med.duration})`
                                      : "1 Unit",
                                    price: med.price ?? 150,
                                    caseId: c.id,
                                    animalName: animal?.name,
                                  })
                                }
                                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                                  inCart
                                    ? "border border-emerald-200 bg-emerald-50 text-[#14532D]"
                                    : "bg-[#14532D] text-white hover:bg-[#0f3f22]"
                                }`}
                              >
                                {inCart
                                  ? t("pharmacy.addedToCart")
                                  : t("pharmacy.addToCart")}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Cart & 1-Click Checkout (No Payment Gateway) */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShoppingCart className="h-5 w-5 text-[#D97706]" />
              <span>{t("pharmacy.cartTitle")}</span>
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-[#D97706]">
              {cartItems.length}
            </span>
          </div>

          {latestConfirmedOrder && (
            <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#14532D]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {t("pharmacy.orderPlacedToast")} (#
                  {latestConfirmedOrder.id.toUpperCase()})
                </span>
              </div>
              {Array.isArray(latestConfirmedOrder.items) &&
              latestConfirmedOrder.items.length > 0 ? (
                <ul className="space-y-1 pl-6 text-[11px] text-slate-700">
                  {latestConfirmedOrder.items.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>
                        <strong>{item.drugName}</strong> — {item.dosage} (
                        {item.quantity})
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeStyle(
                          item.status
                        )}`}
                      >
                        {t(`pharmacy.steps.${item.status}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pl-6 text-[11px] text-slate-600">
                  {t("pharmacy.legacyOrderFallback")}
                </p>
              )}
            </div>
          )}

          {cartItems.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
              {t("pharmacy.emptyCart")}
            </p>
          ) : (
            <form onSubmit={handlePlaceOrder} className="space-y-3.5">
              <div className="space-y-2">
                {cartItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {item.medicine}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.animalName ? `${item.animalName} • ` : ""}
                        {item.dosage} • {item.quantity ?? item.duration}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        ₹{item.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(idx)}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("pharmacy.deliveryMethod")}
                </label>
                <div className="space-y-1.5 text-xs">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      checked={deliveryMethod === "COD"}
                      onChange={() => setDeliveryMethod("COD")}
                      className="accent-[#14532D]"
                    />
                    <span>{t("pharmacy.cod")}</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      checked={deliveryMethod === "VillageCollection"}
                      onChange={() => setDeliveryMethod("VillageCollection")}
                      className="accent-[#14532D]"
                    />
                    <span>{t("pharmacy.villageCollection")}</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("pharmacy.deliveryAddress")}
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#14532D]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm font-bold text-slate-900">
                <span>{t("pharmacy.totalAmount")}</span>
                <span className="text-base text-[#14532D]">₹{cartTotal}</span>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0f3f22]"
              >
                {t("pharmacy.placeOrderBtn")}
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Order Status Tracking & Per-Order Line Item Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <Truck className="h-5 w-5 text-[#14532D]" />
          <span>
            {t("pharmacy.ordersTitle")} ({myOrders.length})
          </span>
        </h2>

        <div className="space-y-4">
          {myOrders.map((order) => {
            const currentIdx = ORDER_STEPS.indexOf(order.status);
            const hasLineItems =
              Array.isArray(order.items) && order.items.length > 0;
            const isHighlighted = order.id === latestConfirmedOrderId;

            return (
              <div
                key={order.id}
                className={`rounded-xl border p-4 text-xs transition-colors ${
                  isHighlighted
                    ? "border-emerald-300 bg-emerald-50/40"
                    : "border-slate-200 bg-slate-50/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-slate-900">
                      #{order.id.toUpperCase()}
                    </span>
                    <span className="ml-2 text-slate-500">
                      • {order.deliveryAddress} (
                      {order.deliveryMethod === "COD"
                        ? t("pharmacy.cod")
                        : t("pharmacy.villageCollection")}
                      )
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#14532D]">
                      ₹{order.totalAmount}
                    </span>
                    {order.status !== "Delivered" && (
                      <button
                        type="button"
                        onClick={() => advanceOrderStatus(order.id)}
                        className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#14532D] hover:bg-emerald-50"
                      >
                        {t("pharmacy.advanceStep")}
                      </button>
                    )}
                  </div>
                </div>

                {/* Per-Order Line Item Breakdown (with Legacy Order Fallback) */}
                <div className="mt-3">
                  {!hasLineItems ? (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-900">
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#D97706]" />
                      <span>{t("pharmacy.legacyOrderFallback")}</span>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <div className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {t("pharmacy.itemBreakdownTitle", {
                          count: order.items.length,
                        })}
                      </div>
                      <div className="divide-y divide-slate-100">
                        {order.items.map((item, idx) => {
                          const itemStatus = item.status ?? order.status;
                          return (
                            <div
                              key={idx}
                              className="grid gap-2 px-3 py-2.5 sm:grid-cols-12 sm:items-center"
                            >
                              <div className="sm:col-span-4">
                                <div className="text-[10px] font-semibold uppercase text-slate-400 sm:hidden">
                                  {t("pharmacy.drugNameLabel")}
                                </div>
                                <div className="font-bold text-slate-900">
                                  {item.drugName}
                                </div>
                                {item.animalName && (
                                  <div className="text-[11px] text-slate-500">
                                    {item.animalName}
                                  </div>
                                )}
                              </div>

                              <div className="sm:col-span-3">
                                <div className="text-[10px] font-semibold uppercase text-slate-400 sm:hidden">
                                  {t("pharmacy.dosageLabel")}
                                </div>
                                <span className="text-slate-700">
                                  {item.dosage}
                                </span>
                              </div>

                              <div className="sm:col-span-2">
                                <div className="text-[10px] font-semibold uppercase text-slate-400 sm:hidden">
                                  {t("pharmacy.quantityLabel")}
                                </div>
                                <span className="font-medium text-slate-800">
                                  {item.quantity}
                                </span>
                                {typeof item.price === "number" && (
                                  <span className="ml-1.5 text-[11px] font-bold text-[#14532D]">
                                    • ₹{item.price}
                                  </span>
                                )}
                              </div>

                              <div className="sm:col-span-3 sm:text-right">
                                <span
                                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusBadgeStyle(
                                    itemStatus
                                  )}`}
                                >
                                  {t(`pharmacy.steps.${itemStatus}`)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 4-Step Tracking Stepper */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ORDER_STEPS.map((step, idx) => {
                    const completed = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    const Icon =
                      idx === 0
                        ? ClipboardCheck
                        : idx === 1
                        ? Package
                        : idx === 2
                        ? Truck
                        : CheckCircle2;
                    return (
                      <div
                        key={step}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
                          isCurrent
                            ? "border-[#14532D] bg-[#14532D] text-white"
                            : completed
                            ? "border-emerald-200 bg-emerald-50 text-[#14532D]"
                            : "border-slate-200 bg-white text-slate-400"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="text-[11px] font-bold">
                          {t(`pharmacy.steps.${step}`)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
