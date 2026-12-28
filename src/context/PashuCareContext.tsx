"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import {
  SEED_ANIMALS,
  SEED_FARMERS,
  SEED_HOME_VISITS,
  SEED_MEDICINE_ORDERS,
  SEED_TRIAGE_CASES,
} from "@/data/seedData";
import {
  addMonthsToDate,
  getTaskVaccineName,
  getTodayDateString,
} from "@/lib/scheduleEngine";
import type {
  Animal,
  ConsultationDraft,
  ConsultationMessage,
  DeliveryMethod,
  DiseaseRecord,
  EmergencyType,
  Farmer,
  HomeVisitRequest,
  MedicineOrder,
  MedicineOrderItem,
  OrderStatus,
  PrescriptionItem,
  PrescriptionLineItem,
  ScheduleTaskType,
  TriageCase,
  UrgencyLevel,
  UserRole,
  VaccinationRecord,
} from "@/types/pashucare";

const STORAGE_KEYS = {
  farmers: "pashucare_farmers_v1",
  animals: "pashucare_animals_v1",
  triage: "pashucare_triage_v1",
  visits: "pashucare_visits_v1",
  orders: "pashucare_orders_v1",
  activeFarmerId: "pashucare_active_farmer_v1",
  role: "pashucare_role_v1",
};

// Exact case-sensitive Firestore collection names across all writes and onSnapshot listeners
const COLLECTIONS = {
  farmers: "farmers",
  animals: "animals",
  consultations: "consultations",
  prescriptions: "prescriptions",
  medicineOrders: "medicineOrders",
  homeVisits: "homeVisits",
  sosAlerts: "sosAlerts",
} as const;

interface PrescriptionDoc {
  id: string;
  caseId: string;
  animalId: string;
  farmerId: string;
  vetNotes: string;
  items: PrescriptionItem[];
  followUpDate?: string | null;
  createdAt: string;
}

interface SosAlertDoc {
  id: string;
  caseId: string;
  animalId: string;
  animalLabel?: string;
  farmerId: string;
  urgency: "SOS";
  emergencyType?: EmergencyType;
  geoLocation?: string;
  symptomKey: DiseaseRecord["diseaseKey"];
  symptomsSummary: string;
  status: TriageCase["status"];
  createdAt: string;
}

interface PashuCareContextValue {
  isHydrated: boolean;
  firebaseConnected: boolean;
  firestoreError: string | null;
  clearFirestoreError: () => void;
  authUser: User | null;
  role: UserRole | null;
  setRole: (role: UserRole | null) => void;
  farmers: Farmer[];
  animals: Animal[];
  triageCases: TriageCase[];
  homeVisits: HomeVisitRequest[];
  medicineOrders: MedicineOrder[];
  cartItems: MedicineOrderItem[];
  activeFarmerId: string;
  activeFarmer: Farmer | undefined;
  setActiveFarmerId: (id: string) => void;
  addFarmer: (farmer: Omit<Farmer, "id" | "createdAt">) => Promise<Farmer>;
  addAnimal: (animal: Omit<Animal, "id" | "createdAt">) => Promise<Animal>;
  addVaccination: (
    animalId: string,
    record: Omit<VaccinationRecord, "id">
  ) => Promise<void>;
  addDiseaseRecord: (
    animalId: string,
    record: Omit<DiseaseRecord, "id">
  ) => Promise<void>;
  createTriageCase: (params: {
    animalId: string;
    animalLabel?: string;
    farmerId: string;
    urgency: UrgencyLevel;
    emergencyType?: EmergencyType;
    geoLocation?: string;
    symptomKey: DiseaseRecord["diseaseKey"];
    symptomsSummary: string;
    photoUrl?: string;
    videoUrl?: string;
  }) => Promise<TriageCase>;
  addConsultationMessage: (
    caseId: string,
    params: {
      senderRole: UserRole;
      senderName: string;
      text: string;
    }
  ) => Promise<void>;
  replyToTriageCase: (
    caseId: string,
    params: {
      vetNotes: string;
      prescriptions: PrescriptionItem[];
      followUpDate?: string;
    }
  ) => Promise<void>;
  resolveTriageCase: (caseId: string) => Promise<void>;
  createHomeVisitRequest: (params: {
    farmerId: string;
    animalId: string;
    reason: string;
    urgency: UrgencyLevel;
    requestedDate: string;
    preferredTimeSlot: string;
    villageLandmark: string;
  }) => Promise<HomeVisitRequest>;
  updateHomeVisit: (
    visitId: string,
    updates: Partial<
      Pick<
        HomeVisitRequest,
        "status" | "requestedDate" | "preferredTimeSlot" | "vetScheduleNote"
      >
    >
  ) => Promise<void>;
  updateHomeVisitStatus: (
    visitId: string,
    status: HomeVisitRequest["status"]
  ) => Promise<void>;
  addToCart: (item: MedicineOrderItem) => void;
  removeFromCart: (index: number) => void;
  clearCart: () => void;
  placeMedicineOrder: (params: {
    farmerId: string;
    animalId?: string;
    deliveryMethod: DeliveryMethod;
    deliveryAddress: string;
    itemsOverride?: MedicineOrderItem[];
  }) => Promise<MedicineOrder | null>;
  advanceOrderStatus: (orderId: string) => Promise<void>;
  signInFirebase: (email: string, password: string) => Promise<void>;
  loginFarmerWithPin: (
    phone: string,
    pin: string
  ) => Promise<{ ok: boolean; farmer?: Farmer }>;
  loginVeterinarian: () => void;
  signOutSession: () => Promise<void>;
  resetDemoData: () => void;
  completeScheduleTask: (
    animalId: string,
    taskType: ScheduleTaskType
  ) => Promise<void>;
  logBreedingAi: (animalId: string, aiDate: string) => Promise<void>;
  consultationDraft: ConsultationDraft | null;
  setConsultationDraft: (draft: ConsultationDraft | null) => void;
}

const PashuCareContext = createContext<PashuCareContextValue | null>(null);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    try {
      if (Array.isArray(value)) {
        const compact = value.map((item) => {
          if (item && typeof item === "object") {
            const copy = { ...(item as Record<string, unknown>) };
            if (
              typeof copy.videoUrl === "string" &&
              copy.videoUrl.length > 50000
            ) {
              delete copy.videoUrl;
            }
            if (
              typeof copy.photoUrl === "string" &&
              copy.photoUrl.length > 150000
            ) {
              delete copy.photoUrl;
            }
            return copy;
          }
          return item;
        });
        localStorage.setItem(key, JSON.stringify(compact));
      }
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }
}

interface LegacyRawOrderItem {
  drugName?: string;
  medicine?: string;
  dosage?: string;
  quantity?: string;
  status?: OrderStatus;
  price?: number;
  duration?: string;
  caseId?: string;
  animalName?: string;
}

interface LegacyRawOrder {
  id: string;
  farmerId: string;
  animalId?: string;
  items?: LegacyRawOrderItem[];
  totalAmount?: number;
  deliveryMethod?: DeliveryMethod;
  deliveryAddress?: string;
  status?: OrderStatus;
  createdAt?: string;
}

function normalizeMedicineOrder(raw: LegacyRawOrder): MedicineOrder {
  const orderStatus: OrderStatus = raw.status ?? "Prescribed";
  const normalizedItems: PrescriptionLineItem[] = Array.isArray(raw.items)
    ? raw.items.map((it) => ({
        drugName: it.drugName ?? it.medicine ?? "Prescribed Medicine",
        dosage: it.dosage ?? "",
        quantity:
          it.quantity ??
          (it.duration ? `1 Course (${it.duration})` : "1 Unit"),
        status: it.status ?? orderStatus,
        price: typeof it.price === "number" ? it.price : undefined,
        duration: it.duration,
        caseId: it.caseId,
        animalName: it.animalName,
      }))
    : [];

  return {
    id: raw.id,
    farmerId: raw.farmerId,
    animalId: raw.animalId,
    items: normalizedItems,
    totalAmount: typeof raw.totalAmount === "number" ? raw.totalAmount : 0,
    deliveryMethod: raw.deliveryMethod ?? "COD",
    deliveryAddress: raw.deliveryAddress ?? "",
    status: orderStatus,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

/**
 * Strips `undefined` values (which Firestore rejects) and oversized inline data URIs (> 650 KB)
 * so Firestore documents always stay well under the 1 MiB document limit.
 */
function stripForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (
        (k === "photoUrl" || k === "videoUrl") &&
        typeof v === "string" &&
        (v.startsWith("blob:") || v.length > 650_000)
      ) {
        continue;
      }
      cleaned[k] = stripForFirestore(v);
    }
    return cleaned as T;
  }
  return value;
}

export function PashuCareProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [role, setRoleState] = useState<UserRole | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>(SEED_FARMERS);
  const [animals, setAnimals] = useState<Animal[]>(SEED_ANIMALS);
  const [triageCases, setTriageCases] =
    useState<TriageCase[]>(SEED_TRIAGE_CASES);
  const [homeVisits, setHomeVisits] =
    useState<HomeVisitRequest[]>(SEED_HOME_VISITS);
  const [medicineOrders, setMedicineOrders] =
    useState<MedicineOrder[]>(SEED_MEDICINE_ORDERS);
  const [cartItems, setCartItems] = useState<MedicineOrderItem[]>([]);
  const [activeFarmerId, setActiveFarmerIdState] = useState<string>(
    SEED_FARMERS[0].id
  );
  const [consultationDraft, setConsultationDraft] =
    useState<ConsultationDraft | null>(null);

  // Refs for race-free merging across consultations, prescriptions, and sosAlerts snapshots
  const seededColsRef = useRef<Set<string>>(new Set());
  const consultationsByIdRef = useRef<Map<string, TriageCase>>(new Map());
  const prescriptionsByCaseRef = useRef<Map<string, PrescriptionDoc>>(
    new Map()
  );
  const sosByCaseRef = useRef<Map<string, SosAlertDoc>>(new Map());

  const clearFirestoreError = useCallback(() => {
    setFirestoreError(null);
  }, []);

  const syncMergedTriageCases = useCallback(() => {
    const mergedMap = new Map<string, TriageCase>();

    for (const [id, c] of consultationsByIdRef.current.entries()) {
      mergedMap.set(id, c);
    }

    for (const [caseId, sos] of sosByCaseRef.current.entries()) {
      const existing = mergedMap.get(caseId);
      if (!existing) {
        mergedMap.set(caseId, {
          id: caseId,
          animalId: sos.animalId,
          animalLabel: sos.animalLabel,
          farmerId: sos.farmerId,
          urgency: "SOS",
          emergencyType: sos.emergencyType,
          geoLocation: sos.geoLocation,
          symptomKey: sos.symptomKey ?? "Fever",
          symptomsSummary: sos.symptomsSummary,
          status: sos.status ?? "Pending",
          createdAt: sos.createdAt,
        });
      } else {
        // Keep SOS status in sync if updated on sosAlerts
        const nextStatus =
          sos.status === "Resolved" ||
          (sos.status === "Prescribed" && existing.status === "Pending")
            ? sos.status
            : existing.status;
        mergedMap.set(caseId, {
          ...existing,
          status: nextStatus,
        });
      }
    }

    for (const [caseId, rx] of prescriptionsByCaseRef.current.entries()) {
      const existing = mergedMap.get(caseId);
      if (existing) {
        mergedMap.set(caseId, {
          ...existing,
          status: existing.status === "Resolved" ? "Resolved" : "Prescribed",
          vetNotes: rx.vetNotes || existing.vetNotes,
          prescriptions:
            rx.items && rx.items.length > 0
              ? rx.items
              : existing.prescriptions,
          followUpDate: rx.followUpDate ?? existing.followUpDate,
        });
      } else {
        mergedMap.set(caseId, {
          id: caseId,
          animalId: rx.animalId,
          farmerId: rx.farmerId,
          urgency: "Routine",
          symptomKey: "Healthy",
          symptomsSummary: rx.vetNotes || "Issued digital prescription",
          status: "Prescribed",
          createdAt: rx.createdAt,
          vetNotes: rx.vetNotes,
          prescriptions: rx.items,
          followUpDate: rx.followUpDate ?? undefined,
        });
      }
    }

    const mergedList = Array.from(mergedMap.values()).sort((a, b) =>
      (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    );
    setTriageCases(mergedList);
  }, []);

  const writeDocSafe = useCallback(
    async (
      colName: (typeof COLLECTIONS)[keyof typeof COLLECTIONS],
      id: string,
      payload: unknown
    ) => {
      if (!isFirebaseConfigured || !db) return;
      try {
        await setDoc(
          doc(db, colName, id),
          stripForFirestore(payload) as Record<string, unknown>,
          { merge: true }
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(
          `[PashuCare Firestore] Write failed (${colName}/${id}):`,
          err
        );
        setFirestoreError(`${colName}/${id}: ${msg}`);
      }
    },
    []
  );

  // Hydrate session & mount real-time onSnapshot listeners across all 7 Firestore collections.
  // Never returns early when role or activeFarmerId changes, and unsubscribes cleanly on unmount.
  useEffect(() => {
    let cancelled = false;
    const unsubs: Unsubscribe[] = [];

    (async () => {
      await Promise.resolve();
      if (cancelled) return;

      const storedActiveId = loadFromStorage<string>(
        STORAGE_KEYS.activeFarmerId,
        SEED_FARMERS[0].id
      );
      const storedRole = loadFromStorage<UserRole | null>(
        STORAGE_KEYS.role,
        null
      );

      setActiveFarmerIdState(storedActiveId || SEED_FARMERS[0].id);
      setRoleState(storedRole);

      // In Demo Sandbox mode (no Firebase env vars), hydrate collections from localStorage.
      // In Cloud Live mode, Firestore is the single source of truth via onSnapshot (no localStorage fallback).
      if (!isFirebaseConfigured || !db) {
        const storedFarmers = loadFromStorage<Farmer[]>(
          STORAGE_KEYS.farmers,
          SEED_FARMERS
        );
        const storedAnimals = loadFromStorage<Animal[]>(
          STORAGE_KEYS.animals,
          SEED_ANIMALS
        );
        const storedTriage = loadFromStorage<TriageCase[]>(
          STORAGE_KEYS.triage,
          SEED_TRIAGE_CASES
        );
        const storedVisits = loadFromStorage<HomeVisitRequest[]>(
          STORAGE_KEYS.visits,
          SEED_HOME_VISITS
        );
        const storedOrders = loadFromStorage<LegacyRawOrder[]>(
          STORAGE_KEYS.orders,
          SEED_MEDICINE_ORDERS
        );

        setFarmers(storedFarmers.length > 0 ? storedFarmers : SEED_FARMERS);
        setAnimals(storedAnimals.length > 0 ? storedAnimals : SEED_ANIMALS);
        setTriageCases(
          storedTriage.length > 0 ? storedTriage : SEED_TRIAGE_CASES
        );
        setHomeVisits(
          storedVisits.length > 0 ? storedVisits : SEED_HOME_VISITS
        );
        setMedicineOrders(
          storedOrders.length > 0
            ? storedOrders.map(normalizeMedicineOrder)
            : SEED_MEDICINE_ORDERS
        );
        setIsHydrated(true);
        return;
      }

      setIsHydrated(true);
      const firestore = db;

      const seedCollectionIfEmpty = async <T extends { id: string }>(
        colName: (typeof COLLECTIONS)[keyof typeof COLLECTIONS],
        items: T[]
      ) => {
        if (seededColsRef.current.has(colName)) return;
        seededColsRef.current.add(colName);
        try {
          await Promise.all(
            items.map((item) =>
              setDoc(
                doc(firestore, colName, item.id),
                stripForFirestore(item) as Record<string, unknown>,
                { merge: true }
              )
            )
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error(
            `[PashuCare Firestore] Initial seed failed (${colName}):`,
            err
          );
          setFirestoreError(`${colName} seed: ${msg}`);
        }
      };

      const onListenerError = (colName: string) => (err: Error) => {
        console.error(
          `[PashuCare Firestore] onSnapshot error (${colName}):`,
          err
        );
        setFirestoreError(`${colName} listener: ${err.message}`);
      };

      // 1. farmers
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.farmers),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              void seedCollectionIfEmpty(COLLECTIONS.farmers, SEED_FARMERS);
              return;
            }
            const list = snap.docs
              .map((d) => {
                const data = d.data() as Farmer;
                return { ...data, id: data.id || d.id };
              })
              .sort((a, b) =>
                (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
              );
            setFarmers(list);
          },
          onListenerError(COLLECTIONS.farmers)
        )
      );

      // 2. animals
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.animals),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              void seedCollectionIfEmpty(COLLECTIONS.animals, SEED_ANIMALS);
              return;
            }
            const list = snap.docs
              .map((d) => {
                const data = d.data() as Animal;
                return { ...data, id: data.id || d.id };
              })
              .sort((a, b) =>
                (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
              );
            setAnimals(list);
          },
          onListenerError(COLLECTIONS.animals)
        )
      );

      // 3. consultations
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.consultations),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              void seedCollectionIfEmpty(
                COLLECTIONS.consultations,
                SEED_TRIAGE_CASES
              );
              return;
            }
            const nextMap = new Map<string, TriageCase>();
            for (const d of snap.docs) {
              const data = d.data() as TriageCase;
              const id = data.id || d.id;
              nextMap.set(id, { ...data, id });
            }
            consultationsByIdRef.current = nextMap;
            syncMergedTriageCases();
          },
          onListenerError(COLLECTIONS.consultations)
        )
      );

      // 4. prescriptions
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.prescriptions),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              const seedRx: PrescriptionDoc[] = SEED_TRIAGE_CASES.filter(
                (c) => c.prescriptions && c.prescriptions.length > 0
              ).map((c) => ({
                id: c.id,
                caseId: c.id,
                animalId: c.animalId,
                farmerId: c.farmerId,
                vetNotes: c.vetNotes ?? "",
                items: c.prescriptions ?? [],
                followUpDate: c.followUpDate ?? null,
                createdAt: c.createdAt,
              }));
              if (seedRx.length > 0) {
                void seedCollectionIfEmpty(COLLECTIONS.prescriptions, seedRx);
              }
              return;
            }
            const nextMap = new Map<string, PrescriptionDoc>();
            for (const d of snap.docs) {
              const rx = d.data() as PrescriptionDoc;
              const caseId = rx.caseId || rx.id || d.id;
              nextMap.set(caseId, { ...rx, id: rx.id || d.id, caseId });
            }
            prescriptionsByCaseRef.current = nextMap;
            syncMergedTriageCases();
          },
          onListenerError(COLLECTIONS.prescriptions)
        )
      );

      // 5. medicineOrders
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.medicineOrders),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              void seedCollectionIfEmpty(
                COLLECTIONS.medicineOrders,
                SEED_MEDICINE_ORDERS
              );
              return;
            }
            const list = snap.docs
              .map((d) =>
                normalizeMedicineOrder({
                  ...(d.data() as LegacyRawOrder),
                  id: (d.data() as LegacyRawOrder).id || d.id,
                })
              )
              .sort((a, b) =>
                (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
              );
            setMedicineOrders(list);
          },
          onListenerError(COLLECTIONS.medicineOrders)
        )
      );

      // 6. homeVisits
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.homeVisits),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              void seedCollectionIfEmpty(
                COLLECTIONS.homeVisits,
                SEED_HOME_VISITS
              );
              return;
            }
            const list = snap.docs
              .map((d) => {
                const data = d.data() as HomeVisitRequest;
                return { ...data, id: data.id || d.id };
              })
              .sort((a, b) =>
                (b.requestedDate ?? "").localeCompare(a.requestedDate ?? "")
              );
            setHomeVisits(list);
          },
          onListenerError(COLLECTIONS.homeVisits)
        )
      );

      // 7. sosAlerts
      unsubs.push(
        onSnapshot(
          collection(firestore, COLLECTIONS.sosAlerts),
          (snap) => {
            if (cancelled) return;
            if (snap.empty) {
              const seedSos: SosAlertDoc[] = SEED_TRIAGE_CASES.filter(
                (c) => c.urgency === "SOS"
              ).map((c) => ({
                id: c.id,
                caseId: c.id,
                animalId: c.animalId,
                animalLabel: c.animalLabel,
                farmerId: c.farmerId,
                urgency: "SOS",
                emergencyType: c.emergencyType,
                geoLocation: c.geoLocation,
                symptomKey: c.symptomKey,
                symptomsSummary: c.symptomsSummary,
                status: c.status,
                createdAt: c.createdAt,
              }));
              if (seedSos.length > 0) {
                void seedCollectionIfEmpty(COLLECTIONS.sosAlerts, seedSos);
              }
              return;
            }
            const nextMap = new Map<string, SosAlertDoc>();
            for (const d of snap.docs) {
              const alert = d.data() as SosAlertDoc;
              const caseId = alert.caseId || alert.id || d.id;
              nextMap.set(caseId, { ...alert, id: alert.id || d.id, caseId });
            }
            sosByCaseRef.current = nextMap;
            syncMergedTriageCases();
          },
          onListenerError(COLLECTIONS.sosAlerts)
        )
      );
    })();

    return () => {
      cancelled = true;
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [syncMergedTriageCases]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsub();
  }, []);

  const setRole = useCallback((nextRole: UserRole | null) => {
    setRoleState(nextRole);
    saveToStorage(STORAGE_KEYS.role, nextRole);
  }, []);

  const setActiveFarmerId = useCallback((id: string) => {
    setActiveFarmerIdState(id);
    setCartItems([]);
    saveToStorage(STORAGE_KEYS.activeFarmerId, id);
  }, []);

  const addFarmer = useCallback(
    async (data: Omit<Farmer, "id" | "createdAt">) => {
      const newFarmer: Farmer = {
        ...data,
        pin: data.pin || "1234",
        id: `farmer-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newFarmer, ...farmers];
      setFarmers(updated);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.farmers, updated);
      }
      setActiveFarmerIdState(newFarmer.id);
      setCartItems([]);
      saveToStorage(STORAGE_KEYS.activeFarmerId, newFarmer.id);
      setRole("farmer");

      await writeDocSafe(COLLECTIONS.farmers, newFarmer.id, newFarmer);
      return newFarmer;
    },
    [farmers, setRole, writeDocSafe]
  );

  const addAnimal = useCallback(
    async (data: Omit<Animal, "id" | "createdAt">) => {
      const newAnimal: Animal = {
        ...data,
        id: `animal-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newAnimal, ...animals];
      setAnimals(updated);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.animals, updated);
      }

      await writeDocSafe(COLLECTIONS.animals, newAnimal.id, newAnimal);
      return newAnimal;
    },
    [animals, writeDocSafe]
  );

  const addVaccination = useCallback(
    async (animalId: string, record: Omit<VaccinationRecord, "id">) => {
      const existing = animals.find((a) => a.id === animalId);
      if (!existing) return;

      const nextRec: VaccinationRecord = {
        ...record,
        id: `vac-${Date.now()}`,
      };
      const updatedAnimal: Animal = {
        ...existing,
        vaccinations: [nextRec, ...existing.vaccinations],
      };
      const updatedList = animals.map((a) =>
        a.id === animalId ? updatedAnimal : a
      );
      setAnimals(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.animals, updatedList);
      }

      await writeDocSafe(COLLECTIONS.animals, animalId, updatedAnimal);
    },
    [animals, writeDocSafe]
  );

  const addDiseaseRecord = useCallback(
    async (animalId: string, record: Omit<DiseaseRecord, "id">) => {
      const existing = animals.find((a) => a.id === animalId);
      if (!existing) return;

      const nextRec: DiseaseRecord = {
        ...record,
        id: `dis-${Date.now()}`,
      };
      const updatedAnimal: Animal = {
        ...existing,
        previousDiseases: [nextRec, ...existing.previousDiseases],
      };
      const updatedList = animals.map((a) =>
        a.id === animalId ? updatedAnimal : a
      );
      setAnimals(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.animals, updatedList);
      }

      await writeDocSafe(COLLECTIONS.animals, animalId, updatedAnimal);
    },
    [animals, writeDocSafe]
  );

  const createTriageCase = useCallback(
    async (params: {
      animalId: string;
      animalLabel?: string;
      farmerId: string;
      urgency: UrgencyLevel;
      emergencyType?: EmergencyType;
      geoLocation?: string;
      symptomKey: DiseaseRecord["diseaseKey"];
      symptomsSummary: string;
      photoUrl?: string;
      videoUrl?: string;
    }) => {
      const farmerObj = farmers.find((f) => f.id === params.farmerId);
      const initialMsg: ConsultationMessage = {
        id: `msg-${Date.now()}`,
        senderRole: "farmer",
        senderName: farmerObj?.name ?? "Farmer",
        text: params.symptomsSummary,
        createdAt: new Date().toISOString(),
      };
      const newCase: TriageCase = {
        id: `case-${Date.now()}`,
        animalId: params.animalId,
        animalLabel: params.animalLabel,
        farmerId: params.farmerId,
        urgency: params.urgency,
        emergencyType: params.emergencyType,
        geoLocation: params.geoLocation,
        symptomKey: params.symptomKey,
        symptomsSummary: params.symptomsSummary,
        photoUrl: params.photoUrl,
        videoUrl: params.videoUrl,
        messages: [initialMsg],
        status: "Pending",
        createdAt: new Date().toISOString(),
      };

      consultationsByIdRef.current.set(newCase.id, newCase);
      const updatedCases = [newCase, ...triageCases];
      setTriageCases(updatedCases);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.triage, updatedCases);
      }

      let newVisit: HomeVisitRequest | null = null;
      if (params.urgency === "SOS") {
        newVisit = {
          id: `visit-${Date.now()}`,
          farmerId: params.farmerId,
          animalId: params.animalId,
          reason: `SOS Triage: ${params.symptomsSummary}`,
          urgency: "SOS",
          requestedDate: new Date().toISOString().slice(0, 10),
          preferredTimeSlot: "Immediate SOS",
          villageLandmark: farmerObj
            ? `${farmerObj.village}, ${farmerObj.district}`
            : "",
          status: "Requested",
        };
        const updatedVisits = [newVisit, ...homeVisits];
        setHomeVisits(updatedVisits);
        if (!isFirebaseConfigured) {
          saveToStorage(STORAGE_KEYS.visits, updatedVisits);
        }
      }

      const writes: Promise<void>[] = [
        writeDocSafe(COLLECTIONS.consultations, newCase.id, newCase),
      ];
      if (newVisit) {
        writes.push(writeDocSafe(COLLECTIONS.homeVisits, newVisit.id, newVisit));
      }
      if (params.urgency === "SOS") {
        const sosDoc: SosAlertDoc = {
          id: newCase.id,
          caseId: newCase.id,
          animalId: newCase.animalId,
          animalLabel: newCase.animalLabel,
          farmerId: newCase.farmerId,
          urgency: "SOS",
          emergencyType: newCase.emergencyType,
          geoLocation: newCase.geoLocation,
          symptomKey: newCase.symptomKey,
          symptomsSummary: newCase.symptomsSummary,
          status: newCase.status,
          createdAt: newCase.createdAt,
        };
        sosByCaseRef.current.set(newCase.id, sosDoc);
        writes.push(writeDocSafe(COLLECTIONS.sosAlerts, sosDoc.id, sosDoc));
      }
      await Promise.all(writes);

      return newCase;
    },
    [farmers, homeVisits, triageCases, writeDocSafe]
  );

  const addConsultationMessage = useCallback(
    async (
      caseId: string,
      params: { senderRole: UserRole; senderName: string; text: string }
    ) => {
      if (!params.text.trim()) return;
      const existing = triageCases.find((c) => c.id === caseId);
      if (!existing) return;

      const msg: ConsultationMessage = {
        id: `msg-${Date.now()}`,
        senderRole: params.senderRole,
        senderName: params.senderName,
        text: params.text.trim(),
        createdAt: new Date().toISOString(),
      };
      const nextStatus =
        existing.status === "Pending" && params.senderRole === "veterinarian"
          ? ("InReview" as const)
          : existing.status;

      const updatedCase: TriageCase = {
        ...existing,
        status: nextStatus,
        messages: [...(existing.messages ?? []), msg],
      };

      consultationsByIdRef.current.set(caseId, updatedCase);
      const updatedList = triageCases.map((c) =>
        c.id === caseId ? updatedCase : c
      );
      setTriageCases(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.triage, updatedList);
      }

      const writes: Promise<void>[] = [
        writeDocSafe(COLLECTIONS.consultations, caseId, updatedCase),
      ];
      if (updatedCase.urgency === "SOS") {
        const existingSos = sosByCaseRef.current.get(caseId);
        const sosPayload: SosAlertDoc = {
          ...(existingSos ?? {
            id: caseId,
            caseId,
            animalId: updatedCase.animalId,
            animalLabel: updatedCase.animalLabel,
            farmerId: updatedCase.farmerId,
            urgency: "SOS" as const,
            emergencyType: updatedCase.emergencyType,
            geoLocation: updatedCase.geoLocation,
            symptomKey: updatedCase.symptomKey,
            symptomsSummary: updatedCase.symptomsSummary,
            createdAt: updatedCase.createdAt,
          }),
          status: nextStatus,
        };
        sosByCaseRef.current.set(caseId, sosPayload);
        writes.push(writeDocSafe(COLLECTIONS.sosAlerts, caseId, sosPayload));
      }
      await Promise.all(writes);
    },
    [triageCases, writeDocSafe]
  );

  const replyToTriageCase = useCallback(
    async (
      caseId: string,
      params: {
        vetNotes: string;
        prescriptions: PrescriptionItem[];
        followUpDate?: string;
      }
    ) => {
      const existing = triageCases.find((c) => c.id === caseId);
      if (!existing) return;

      const rxSummary =
        params.prescriptions.length > 0
          ? ` Issued Rx (${params.prescriptions
              .map((p) => `${p.medicine} ₹${p.price}`)
              .join(", ")}).`
          : "";
      const vetMsg: ConsultationMessage = {
        id: `msg-${Date.now()}`,
        senderRole: "veterinarian",
        senderName: "Veterinary Officer",
        text: `${params.vetNotes}${rxSummary}`,
        createdAt: new Date().toISOString(),
      };

      const updatedCase: TriageCase = {
        ...existing,
        status: "Prescribed",
        vetNotes: params.vetNotes,
        prescriptions: params.prescriptions,
        followUpDate: params.followUpDate,
        messages: [...(existing.messages ?? []), vetMsg],
      };

      const rxDoc: PrescriptionDoc = {
        id: caseId,
        caseId,
        animalId: existing.animalId,
        farmerId: existing.farmerId,
        vetNotes: params.vetNotes,
        items: params.prescriptions,
        followUpDate: params.followUpDate ?? null,
        createdAt: new Date().toISOString(),
      };

      consultationsByIdRef.current.set(caseId, updatedCase);
      prescriptionsByCaseRef.current.set(caseId, rxDoc);

      const updatedList = triageCases.map((c) =>
        c.id === caseId ? updatedCase : c
      );
      setTriageCases(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.triage, updatedList);
      }

      // Always write the full merged document preserving farmerId, animalId, messages, and status
      const writes: Promise<void>[] = [
        writeDocSafe(COLLECTIONS.consultations, caseId, updatedCase),
        writeDocSafe(COLLECTIONS.prescriptions, caseId, rxDoc),
      ];

      if (existing.urgency === "SOS") {
        const existingSos = sosByCaseRef.current.get(caseId);
        const sosPayload: SosAlertDoc = {
          ...(existingSos ?? {
            id: caseId,
            caseId,
            animalId: existing.animalId,
            animalLabel: existing.animalLabel,
            farmerId: existing.farmerId,
            urgency: "SOS" as const,
            emergencyType: existing.emergencyType,
            geoLocation: existing.geoLocation,
            symptomKey: existing.symptomKey,
            symptomsSummary: existing.symptomsSummary,
            createdAt: existing.createdAt,
          }),
          status: "Prescribed",
        };
        sosByCaseRef.current.set(caseId, sosPayload);
        writes.push(writeDocSafe(COLLECTIONS.sosAlerts, caseId, sosPayload));
      }

      await Promise.all(writes);
    },
    [triageCases, writeDocSafe]
  );

  const resolveTriageCase = useCallback(
    async (caseId: string) => {
      const existing = triageCases.find((c) => c.id === caseId);
      if (!existing) return;

      const updatedCase: TriageCase = {
        ...existing,
        status: "Resolved",
      };

      consultationsByIdRef.current.set(caseId, updatedCase);
      const updatedList = triageCases.map((c) =>
        c.id === caseId ? updatedCase : c
      );
      setTriageCases(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.triage, updatedList);
      }

      const writes: Promise<void>[] = [
        writeDocSafe(COLLECTIONS.consultations, caseId, updatedCase),
      ];
      if (existing.urgency === "SOS") {
        const existingSos = sosByCaseRef.current.get(caseId);
        const sosPayload: SosAlertDoc = {
          ...(existingSos ?? {
            id: caseId,
            caseId,
            animalId: existing.animalId,
            animalLabel: existing.animalLabel,
            farmerId: existing.farmerId,
            urgency: "SOS" as const,
            emergencyType: existing.emergencyType,
            geoLocation: existing.geoLocation,
            symptomKey: existing.symptomKey,
            symptomsSummary: existing.symptomsSummary,
            createdAt: existing.createdAt,
          }),
          status: "Resolved",
        };
        sosByCaseRef.current.set(caseId, sosPayload);
        writes.push(writeDocSafe(COLLECTIONS.sosAlerts, caseId, sosPayload));
      }
      await Promise.all(writes);
    },
    [triageCases, writeDocSafe]
  );

  const createHomeVisitRequest = useCallback(
    async (params: {
      farmerId: string;
      animalId: string;
      reason: string;
      urgency: UrgencyLevel;
      requestedDate: string;
      preferredTimeSlot: string;
      villageLandmark: string;
    }) => {
      const newVisit: HomeVisitRequest = {
        id: `visit-${Date.now()}`,
        farmerId: params.farmerId,
        animalId: params.animalId,
        reason: params.reason,
        urgency: params.urgency,
        requestedDate: params.requestedDate,
        preferredTimeSlot: params.preferredTimeSlot,
        villageLandmark: params.villageLandmark,
        status: "Requested",
      };
      const updated = [newVisit, ...homeVisits];
      setHomeVisits(updated);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.visits, updated);
      }

      await writeDocSafe(COLLECTIONS.homeVisits, newVisit.id, newVisit);
      return newVisit;
    },
    [homeVisits, writeDocSafe]
  );

  const updateHomeVisit = useCallback(
    async (
      visitId: string,
      updates: Partial<
        Pick<
          HomeVisitRequest,
          "status" | "requestedDate" | "preferredTimeSlot" | "vetScheduleNote"
        >
      >
    ) => {
      const existing = homeVisits.find((v) => v.id === visitId);
      if (!existing) return;

      // Always write the full merged HomeVisitRequest so farmerId & animalId are never lost
      const updatedVisit: HomeVisitRequest = {
        ...existing,
        ...updates,
      };
      const updatedList = homeVisits.map((v) =>
        v.id === visitId ? updatedVisit : v
      );
      setHomeVisits(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.visits, updatedList);
      }

      await writeDocSafe(COLLECTIONS.homeVisits, visitId, updatedVisit);
    },
    [homeVisits, writeDocSafe]
  );

  const updateHomeVisitStatus = useCallback(
    async (visitId: string, status: HomeVisitRequest["status"]) => {
      await updateHomeVisit(visitId, { status });
    },
    [updateHomeVisit]
  );

  const addToCart = useCallback((item: MedicineOrderItem) => {
    setCartItems((prev) => {
      if (
        prev.some(
          (existing) =>
            existing.medicine === item.medicine &&
            existing.caseId === item.caseId
        )
      ) {
        return prev;
      }
      return [...prev, item];
    });
  }, []);

  const removeFromCart = useCallback((index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const placeMedicineOrder = useCallback(
    async (params: {
      farmerId: string;
      animalId?: string;
      deliveryMethod: DeliveryMethod;
      deliveryAddress: string;
      itemsOverride?: MedicineOrderItem[];
    }) => {
      const sourceItems = params.itemsOverride ?? cartItems;
      if (sourceItems.length === 0) return null;

      const initialStatus: OrderStatus = "Packed at Vet Pharmacy";
      const lineItemsSnapshot: PrescriptionLineItem[] = sourceItems.map(
        (item) => ({
          drugName: item.medicine,
          dosage: item.dosage,
          quantity:
            item.quantity ??
            (item.duration ? `1 Course (${item.duration})` : "1 Unit"),
          status: initialStatus,
          price: Number(item.price) || 0,
          duration: item.duration,
          caseId: item.caseId,
          animalName: item.animalName,
        })
      );

      const totalAmount = lineItemsSnapshot.reduce(
        (sum, item) => sum + (Number(item.price) || 0),
        0
      );
      const newOrder: MedicineOrder = {
        id: `order-${Date.now()}`,
        farmerId: params.farmerId,
        animalId: params.animalId,
        items: lineItemsSnapshot,
        totalAmount,
        deliveryMethod: params.deliveryMethod,
        deliveryAddress: params.deliveryAddress,
        status: initialStatus,
        createdAt: new Date().toISOString(),
      };
      const updated = [newOrder, ...medicineOrders];
      setMedicineOrders(updated);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.orders, updated);
      }
      if (!params.itemsOverride) {
        setCartItems([]);
      }

      await writeDocSafe(COLLECTIONS.medicineOrders, newOrder.id, newOrder);
      return newOrder;
    },
    [cartItems, medicineOrders, writeDocSafe]
  );

  const advanceOrderStatus = useCallback(
    async (orderId: string) => {
      const sequence: OrderStatus[] = [
        "Prescribed",
        "Packed at Vet Pharmacy",
        "Out for Village Delivery",
        "Delivered",
      ];
      const existing = medicineOrders.find((o) => o.id === orderId);
      if (!existing) return;

      const idx = sequence.indexOf(existing.status);
      const nextStatus =
        idx >= 0 && idx < sequence.length - 1 ? sequence[idx + 1] : existing.status;
      const updatedItems: PrescriptionLineItem[] = Array.isArray(existing.items)
        ? existing.items.map((it) => ({ ...it, status: nextStatus }))
        : [];
      const updatedOrder: MedicineOrder = {
        ...existing,
        status: nextStatus,
        items: updatedItems,
      };

      const updatedList = medicineOrders.map((o) =>
        o.id === orderId ? updatedOrder : o
      );
      setMedicineOrders(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.orders, updatedList);
      }

      await writeDocSafe(COLLECTIONS.medicineOrders, orderId, updatedOrder);
    },
    [medicineOrders, writeDocSafe]
  );

  const signInFirebase = useCallback(
    async (email: string, password: string) => {
      if (!isFirebaseConfigured || !auth) {
        setRole("farmer");
        return;
      }
      await signInWithEmailAndPassword(auth, email, password);
      setRole("farmer");
    },
    [setRole]
  );

  const loginFarmerWithPin = useCallback(
    async (phone: string, pin: string) => {
      const normalizeDigits = (val: string) => {
        const digits = val.replace(/\D/g, "");
        return digits.length > 10 ? digits.slice(-10) : digits;
      };
      const targetPhone = normalizeDigits(phone);
      const matched = farmers.find(
        (f) => normalizeDigits(f.phone) === targetPhone
      );
      if (!matched) return { ok: false };
      const expectedPin = matched.pin ?? "1234";
      if (pin.trim() !== expectedPin) return { ok: false };

      setActiveFarmerIdState(matched.id);
      setCartItems([]);
      saveToStorage(STORAGE_KEYS.activeFarmerId, matched.id);
      setRole("farmer");
      return { ok: true, farmer: matched };
    },
    [farmers, setRole]
  );

  const loginVeterinarian = useCallback(() => {
    setCartItems([]);
    setRole("veterinarian");
  }, [setRole]);

  const signOutSession = useCallback(async () => {
    if (isFirebaseConfigured && auth && auth.currentUser) {
      await fbSignOut(auth);
    }
    setCartItems([]);
    setConsultationDraft(null);
    setRole(null);
  }, [setRole]);

  const resetDemoData = useCallback(() => {
    setFarmers(SEED_FARMERS);
    setAnimals(SEED_ANIMALS);
    setTriageCases(SEED_TRIAGE_CASES);
    setHomeVisits(SEED_HOME_VISITS);
    setMedicineOrders(SEED_MEDICINE_ORDERS);
    setCartItems([]);
    setConsultationDraft(null);
    setActiveFarmerIdState(SEED_FARMERS[0].id);
    saveToStorage(STORAGE_KEYS.activeFarmerId, SEED_FARMERS[0].id);

    if (!isFirebaseConfigured) {
      saveToStorage(STORAGE_KEYS.farmers, SEED_FARMERS);
      saveToStorage(STORAGE_KEYS.animals, SEED_ANIMALS);
      saveToStorage(STORAGE_KEYS.triage, SEED_TRIAGE_CASES);
      saveToStorage(STORAGE_KEYS.visits, SEED_HOME_VISITS);
      saveToStorage(STORAGE_KEYS.orders, SEED_MEDICINE_ORDERS);
      return;
    }

    const seedRx: PrescriptionDoc[] = SEED_TRIAGE_CASES.filter(
      (c) => c.prescriptions && c.prescriptions.length > 0
    ).map((c) => ({
      id: c.id,
      caseId: c.id,
      animalId: c.animalId,
      farmerId: c.farmerId,
      vetNotes: c.vetNotes ?? "",
      items: c.prescriptions ?? [],
      followUpDate: c.followUpDate ?? null,
      createdAt: c.createdAt,
    }));
    const seedSos: SosAlertDoc[] = SEED_TRIAGE_CASES.filter(
      (c) => c.urgency === "SOS"
    ).map((c) => ({
      id: c.id,
      caseId: c.id,
      animalId: c.animalId,
      animalLabel: c.animalLabel,
      farmerId: c.farmerId,
      urgency: "SOS",
      emergencyType: c.emergencyType,
      geoLocation: c.geoLocation,
      symptomKey: c.symptomKey,
      symptomsSummary: c.symptomsSummary,
      status: c.status,
      createdAt: c.createdAt,
    }));

    const seedAll = [
      ...SEED_FARMERS.map((f) => writeDocSafe(COLLECTIONS.farmers, f.id, f)),
      ...SEED_ANIMALS.map((a) => writeDocSafe(COLLECTIONS.animals, a.id, a)),
      ...SEED_TRIAGE_CASES.map((c) =>
        writeDocSafe(COLLECTIONS.consultations, c.id, c)
      ),
      ...seedRx.map((r) => writeDocSafe(COLLECTIONS.prescriptions, r.id, r)),
      ...SEED_MEDICINE_ORDERS.map((o) =>
        writeDocSafe(COLLECTIONS.medicineOrders, o.id, o)
      ),
      ...SEED_HOME_VISITS.map((v) =>
        writeDocSafe(COLLECTIONS.homeVisits, v.id, v)
      ),
      ...seedSos.map((s) => writeDocSafe(COLLECTIONS.sosAlerts, s.id, s)),
    ];
    void Promise.all(seedAll);
  }, [writeDocSafe]);

  const completeScheduleTask = useCallback(
    async (animalId: string, taskType: ScheduleTaskType) => {
      const existing = animals.find((a) => a.id === animalId);
      if (!existing) return;

      const today = getTodayDateString();
      let updatedAnimal: Animal;

      if (taskType === "FMD" || taskType === "HS_BQ") {
        const months = taskType === "FMD" ? 6 : 12;
        const vacRec: VaccinationRecord = {
          id: `vac-${Date.now()}`,
          vaccineName: getTaskVaccineName(taskType),
          dateAdministered: today,
          nextDueDate: addMonthsToDate(today, months),
          administeredBy: "Completed via PashuCare Schedule",
        };
        updatedAnimal = {
          ...existing,
          vaccinations: [vacRec, ...existing.vaccinations],
        };
      } else if (taskType === "Deworming") {
        updatedAnimal = {
          ...existing,
          lastDewormingDate: today,
        };
      } else if (taskType === "HeatCycle") {
        updatedAnimal = {
          ...existing,
          lastAiDate: today,
          pregnancyChecked: false,
        };
      } else {
        updatedAnimal = {
          ...existing,
          pregnancyChecked: true,
        };
      }

      const updatedList = animals.map((a) =>
        a.id === animalId ? updatedAnimal : a
      );
      setAnimals(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.animals, updatedList);
      }

      await writeDocSafe(COLLECTIONS.animals, animalId, updatedAnimal);
    },
    [animals, writeDocSafe]
  );

  const logBreedingAi = useCallback(
    async (animalId: string, aiDate: string) => {
      const existing = animals.find((a) => a.id === animalId);
      if (!existing) return;

      const updatedAnimal: Animal = {
        ...existing,
        lastAiDate: aiDate,
        pregnancyChecked: false,
      };
      const updatedList = animals.map((a) =>
        a.id === animalId ? updatedAnimal : a
      );
      setAnimals(updatedList);
      if (!isFirebaseConfigured) {
        saveToStorage(STORAGE_KEYS.animals, updatedList);
      }

      await writeDocSafe(COLLECTIONS.animals, animalId, updatedAnimal);
    },
    [animals, writeDocSafe]
  );

  const activeFarmer = useMemo(
    () => farmers.find((f) => f.id === activeFarmerId) ?? farmers[0],
    [farmers, activeFarmerId]
  );

  const value = useMemo(
    () => ({
      isHydrated,
      firebaseConnected: isFirebaseConfigured,
      firestoreError,
      clearFirestoreError,
      authUser,
      role,
      setRole,
      farmers,
      animals,
      triageCases,
      homeVisits,
      medicineOrders,
      cartItems,
      activeFarmerId,
      activeFarmer,
      setActiveFarmerId,
      addFarmer,
      addAnimal,
      addVaccination,
      addDiseaseRecord,
      createTriageCase,
      addConsultationMessage,
      replyToTriageCase,
      resolveTriageCase,
      createHomeVisitRequest,
      updateHomeVisit,
      updateHomeVisitStatus,
      addToCart,
      removeFromCart,
      clearCart,
      placeMedicineOrder,
      advanceOrderStatus,
      signInFirebase,
      loginFarmerWithPin,
      loginVeterinarian,
      signOutSession,
      resetDemoData,
      completeScheduleTask,
      logBreedingAi,
      consultationDraft,
      setConsultationDraft,
    }),
    [
      isHydrated,
      firestoreError,
      clearFirestoreError,
      authUser,
      role,
      setRole,
      farmers,
      animals,
      triageCases,
      homeVisits,
      medicineOrders,
      cartItems,
      activeFarmerId,
      activeFarmer,
      setActiveFarmerId,
      addFarmer,
      addAnimal,
      addVaccination,
      addDiseaseRecord,
      createTriageCase,
      addConsultationMessage,
      replyToTriageCase,
      resolveTriageCase,
      createHomeVisitRequest,
      updateHomeVisit,
      updateHomeVisitStatus,
      addToCart,
      removeFromCart,
      clearCart,
      placeMedicineOrder,
      advanceOrderStatus,
      signInFirebase,
      loginFarmerWithPin,
      loginVeterinarian,
      signOutSession,
      resetDemoData,
      completeScheduleTask,
      logBreedingAi,
      consultationDraft,
    ]
  );

  return (
    <PashuCareContext.Provider value={value}>
      {children}
    </PashuCareContext.Provider>
  );
}

export function usePashuCare() {
  const ctx = useContext(PashuCareContext);
  if (!ctx) {
    throw new Error("usePashuCare must be used within a PashuCareProvider");
  }
  return ctx;
}
