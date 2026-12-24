"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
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

interface PashuCareContextValue {
  isHydrated: boolean;
  firebaseConnected: boolean;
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

function saveToStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // If oversized base64 media exceeds localStorage quota, persist metadata without large data URIs
    try {
      if (Array.isArray(value)) {
        const compact = value.map((item) => {
          if (item && typeof item === "object") {
            const copy = { ...(item as Record<string, unknown>) };
            if (typeof copy.videoUrl === "string" && copy.videoUrl.length > 50000) {
              delete copy.videoUrl;
            }
            if (typeof copy.photoUrl === "string" && copy.photoUrl.length > 150000) {
              delete copy.photoUrl;
            }
            return copy;
          }
          return item;
        });
        localStorage.setItem(key, JSON.stringify(compact));
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
}

export function PashuCareProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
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

  // Hydrate state from localStorage and optionally Firestore
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;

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
      const storedActiveId = loadFromStorage<string>(
        STORAGE_KEYS.activeFarmerId,
        SEED_FARMERS[0].id
      );
      const storedRole = loadFromStorage<UserRole | null>(
        STORAGE_KEYS.role,
        null
      );

      setFarmers(storedFarmers.length > 0 ? storedFarmers : SEED_FARMERS);
      setAnimals(storedAnimals.length > 0 ? storedAnimals : SEED_ANIMALS);
      setTriageCases(storedTriage.length > 0 ? storedTriage : SEED_TRIAGE_CASES);
      setHomeVisits(storedVisits.length > 0 ? storedVisits : SEED_HOME_VISITS);
      setMedicineOrders(
        storedOrders.length > 0
          ? storedOrders.map(normalizeMedicineOrder)
          : SEED_MEDICINE_ORDERS
      );
      setActiveFarmerIdState(storedActiveId || SEED_FARMERS[0].id);
      setRoleState(storedRole);
      setIsHydrated(true);

      if (isFirebaseConfigured && db) {
        const firestore = db;
        try {
          const [fSnap, aSnap] = await Promise.all([
            getDocs(collection(firestore, "farmers")),
            getDocs(collection(firestore, "animals")),
          ]);
          if (cancelled) return;
          if (!fSnap.empty) {
            const fbFarmers = fSnap.docs.map((d) => d.data() as Farmer);
            setFarmers(fbFarmers);
          }
          if (!aSnap.empty) {
            const fbAnimals = aSnap.docs.map((d) => d.data() as Animal);
            setAnimals(fbAnimals);
          }
        } catch {
          // Keep seeded/local data if Firestore rules or network fail
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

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
      setFarmers((prev) => {
        const updated = [newFarmer, ...prev];
        saveToStorage(STORAGE_KEYS.farmers, updated);
        return updated;
      });
      setActiveFarmerIdState(newFarmer.id);
      setCartItems([]);
      saveToStorage(STORAGE_KEYS.activeFarmerId, newFarmer.id);
      setRole("farmer");

      if (isFirebaseConfigured && db) {
        try {
          await setDoc(doc(db, "farmers", newFarmer.id), newFarmer);
        } catch {
          // Local persistence still succeeded
        }
      }
      return newFarmer;
    },
    [setRole]
  );

  const addAnimal = useCallback(
    async (data: Omit<Animal, "id" | "createdAt">) => {
      const newAnimal: Animal = {
        ...data,
        id: `animal-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setAnimals((prev) => {
        const updated = [newAnimal, ...prev];
        saveToStorage(STORAGE_KEYS.animals, updated);
        return updated;
      });

      if (isFirebaseConfigured && db) {
        try {
          await setDoc(doc(db, "animals", newAnimal.id), newAnimal);
        } catch {
          // Local persistence still succeeded
        }
      }
      return newAnimal;
    },
    []
  );

  const addVaccination = useCallback(
    async (animalId: string, record: Omit<VaccinationRecord, "id">) => {
      const nextRec: VaccinationRecord = {
        ...record,
        id: `vac-${Date.now()}`,
      };
      let updatedAnimal: Animal | undefined;
      setAnimals((prev) => {
        const updated = prev.map((a) => {
          if (a.id !== animalId) return a;
          updatedAnimal = {
            ...a,
            vaccinations: [nextRec, ...a.vaccinations],
          };
          return updatedAnimal;
        });
        saveToStorage(STORAGE_KEYS.animals, updated);
        return updated;
      });

      if (isFirebaseConfigured && db && updatedAnimal) {
        try {
          await updateDoc(doc(db, "animals", animalId), {
            vaccinations: updatedAnimal.vaccinations,
          });
        } catch {
          // Ignore Firestore error in demo
        }
      }
    },
    []
  );

  const addDiseaseRecord = useCallback(
    async (animalId: string, record: Omit<DiseaseRecord, "id">) => {
      const nextRec: DiseaseRecord = {
        ...record,
        id: `dis-${Date.now()}`,
      };
      let updatedAnimal: Animal | undefined;
      setAnimals((prev) => {
        const updated = prev.map((a) => {
          if (a.id !== animalId) return a;
          updatedAnimal = {
            ...a,
            previousDiseases: [nextRec, ...a.previousDiseases],
          };
          return updatedAnimal;
        });
        saveToStorage(STORAGE_KEYS.animals, updated);
        return updated;
      });

      if (isFirebaseConfigured && db && updatedAnimal) {
        try {
          await updateDoc(doc(db, "animals", animalId), {
            previousDiseases: updatedAnimal.previousDiseases,
          });
        } catch {
          // Ignore Firestore error in demo
        }
      }
    },
    []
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
      setTriageCases((prev) => {
        const updated = [newCase, ...prev];
        saveToStorage(STORAGE_KEYS.triage, updated);
        return updated;
      });

      if (params.urgency === "SOS") {
        const newVisit: HomeVisitRequest = {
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
        setHomeVisits((prev) => {
          const updated = [newVisit, ...prev];
          saveToStorage(STORAGE_KEYS.visits, updated);
          return updated;
        });
      }

      if (isFirebaseConfigured && db) {
        try {
          await setDoc(doc(db, "consultations", newCase.id), newCase);
        } catch {
          // Ignore
        }
      }

      return newCase;
    },
    [farmers]
  );

  const addConsultationMessage = useCallback(
    async (
      caseId: string,
      params: { senderRole: UserRole; senderName: string; text: string }
    ) => {
      if (!params.text.trim()) return;
      const msg: ConsultationMessage = {
        id: `msg-${Date.now()}`,
        senderRole: params.senderRole,
        senderName: params.senderName,
        text: params.text.trim(),
        createdAt: new Date().toISOString(),
      };
      setTriageCases((prev) => {
        const updated = prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                status:
                  c.status === "Pending" && params.senderRole === "veterinarian"
                    ? ("InReview" as const)
                    : c.status,
                messages: [...(c.messages ?? []), msg],
              }
            : c
        );
        saveToStorage(STORAGE_KEYS.triage, updated);
        return updated;
      });
    },
    []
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

      setTriageCases((prev) => {
        const updated = prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                status: "Prescribed" as const,
                vetNotes: params.vetNotes,
                prescriptions: params.prescriptions,
                followUpDate: params.followUpDate,
                messages: [...(c.messages ?? []), vetMsg],
              }
            : c
        );
        saveToStorage(STORAGE_KEYS.triage, updated);
        return updated;
      });

      if (isFirebaseConfigured && db) {
        try {
          await updateDoc(doc(db, "consultations", caseId), {
            status: "Prescribed",
            vetNotes: params.vetNotes,
            prescriptions: params.prescriptions,
            followUpDate: params.followUpDate ?? null,
          });
        } catch {
          // Ignore
        }
      }
    },
    []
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
      setHomeVisits((prev) => {
        const updated = [newVisit, ...prev];
        saveToStorage(STORAGE_KEYS.visits, updated);
        return updated;
      });
      if (isFirebaseConfigured && db) {
        try {
          await setDoc(doc(db, "homeVisits", newVisit.id), newVisit);
        } catch {
          // Ignore
        }
      }
      return newVisit;
    },
    []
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
      setHomeVisits((prev) => {
        const updated = prev.map((v) =>
          v.id === visitId ? { ...v, ...updates } : v
        );
        saveToStorage(STORAGE_KEYS.visits, updated);
        return updated;
      });
    },
    []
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
      setMedicineOrders((prev) => {
        const updated = [newOrder, ...prev];
        saveToStorage(STORAGE_KEYS.orders, updated);
        return updated;
      });
      if (!params.itemsOverride) {
        setCartItems([]);
      }
      return newOrder;
    },
    [cartItems]
  );

  const advanceOrderStatus = useCallback(async (orderId: string) => {
    const sequence: OrderStatus[] = [
      "Prescribed",
      "Packed at Vet Pharmacy",
      "Out for Village Delivery",
      "Delivered",
    ];
    setMedicineOrders((prev) => {
      const updated = prev.map((o) => {
        if (o.id !== orderId) return o;
        const idx = sequence.indexOf(o.status);
        const nextStatus =
          idx >= 0 && idx < sequence.length - 1 ? sequence[idx + 1] : o.status;
        const updatedItems: PrescriptionLineItem[] = Array.isArray(o.items)
          ? o.items.map((it) => ({ ...it, status: nextStatus }))
          : [];
        return { ...o, status: nextStatus, items: updatedItems };
      });
      saveToStorage(STORAGE_KEYS.orders, updated);
      return updated;
    });
  }, []);

  const signInFirebase = useCallback(
    async (email: string, password: string) => {
      if (!isFirebaseConfigured || !auth) {
        // Fallback demo sign-in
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
    saveToStorage(STORAGE_KEYS.farmers, SEED_FARMERS);
    saveToStorage(STORAGE_KEYS.animals, SEED_ANIMALS);
    saveToStorage(STORAGE_KEYS.triage, SEED_TRIAGE_CASES);
    saveToStorage(STORAGE_KEYS.visits, SEED_HOME_VISITS);
    saveToStorage(STORAGE_KEYS.orders, SEED_MEDICINE_ORDERS);
    saveToStorage(STORAGE_KEYS.activeFarmerId, SEED_FARMERS[0].id);
  }, []);

  const completeScheduleTask = useCallback(
    async (animalId: string, taskType: ScheduleTaskType) => {
      const today = getTodayDateString();
      let updatedAnimal: Animal | undefined;

      setAnimals((prev) => {
        const updated = prev.map((a) => {
          if (a.id !== animalId) return a;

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
              ...a,
              vaccinations: [vacRec, ...a.vaccinations],
            };
            return updatedAnimal;
          }

          if (taskType === "Deworming") {
            updatedAnimal = {
              ...a,
              lastDewormingDate: today,
            };
            return updatedAnimal;
          }

          if (taskType === "HeatCycle") {
            updatedAnimal = {
              ...a,
              lastAiDate: today,
              pregnancyChecked: false,
            };
            return updatedAnimal;
          }

          // PregnancyCheck
          updatedAnimal = {
            ...a,
            pregnancyChecked: true,
          };
          return updatedAnimal;
        });

        saveToStorage(STORAGE_KEYS.animals, updated);
        return updated;
      });

      if (isFirebaseConfigured && db && updatedAnimal) {
        try {
          await setDoc(doc(db, "animals", animalId), updatedAnimal);
        } catch {
          // Local persistence succeeded
        }
      }
    },
    []
  );

  const logBreedingAi = useCallback(async (animalId: string, aiDate: string) => {
    let updatedAnimal: Animal | undefined;
    setAnimals((prev) => {
      const updated = prev.map((a) => {
        if (a.id !== animalId) return a;
        updatedAnimal = {
          ...a,
          lastAiDate: aiDate,
          pregnancyChecked: false,
        };
        return updatedAnimal;
      });
      saveToStorage(STORAGE_KEYS.animals, updated);
      return updated;
    });

    if (isFirebaseConfigured && db && updatedAnimal) {
      try {
        await setDoc(doc(db, "animals", animalId), updatedAnimal);
      } catch {
        // Local persistence succeeded
      }
    }
  }, []);

  const activeFarmer = useMemo(
    () => farmers.find((f) => f.id === activeFarmerId) ?? farmers[0],
    [farmers, activeFarmerId]
  );

  const value = useMemo(
    () => ({
      isHydrated,
      firebaseConnected: isFirebaseConfigured,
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
