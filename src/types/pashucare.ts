export type LanguageCode = "en" | "ta" | "te" | "hi";

export type UserRole = "farmer" | "veterinarian";

export type Species = "Buffalo" | "Cow" | "Goat" | "Sheep";

export type UrgencyLevel = "SOS" | "High" | "Routine";

export interface Farmer {
  id: string;
  name: string;
  village: string;
  district: string;
  phone: string;
  pin?: string; // 4-digit PIN for Farmer Login
  preferredLanguage: LanguageCode;
  createdAt: string;
}

export interface VaccinationRecord {
  id: string;
  vaccineName: string;
  dateAdministered: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  administeredBy?: string;
}

export interface DiseaseRecord {
  id: string;
  diseaseKey:
    | "Fever"
    | "FMD"
    | "Mastitis"
    | "HS"
    | "BQ"
    | "PPR"
    | "Bloat"
    | "TickFever"
    | "HeatStress"
    | "Respiratory"
    | "Healthy";
  customName?: string;
  date: string; // YYYY-MM-DD
  symptoms: string;
  treatment: string;
  status: "Active" | "Recovered";
}

export interface Animal {
  id: string;
  farmerId: string;
  name: string;
  species: Species;
  breed: string;
  age: string;
  weightKg: number;
  earTagId: string;
  vaccinations: VaccinationRecord[];
  previousDiseases: DiseaseRecord[];
  lastDewormingDate?: string; // YYYY-MM-DD
  lastAiDate?: string; // YYYY-MM-DD (Artificial Insemination / Breeding)
  pregnancyChecked?: boolean;
  createdAt: string;
}

export interface PrescriptionItem {
  medicine: string;
  dosage: string;
  duration: string;
  price: number; // INR
}

export interface ConsultationMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  createdAt: string;
}

export type EmergencyType =
  | "Animal Collapsed"
  | "Severe Bleeding"
  | "Difficulty Calving"
  | "Snake Bite";

export interface TriageCase {
  id: string;
  animalId: string; // may be "unknown-urgent" for Module 9 SOS
  animalLabel?: string;
  farmerId: string;
  urgency: UrgencyLevel;
  emergencyType?: EmergencyType;
  geoLocation?: string;
  symptomKey: DiseaseRecord["diseaseKey"];
  symptomsSummary: string;
  photoUrl?: string;
  videoUrl?: string;
  messages?: ConsultationMessage[];
  status: "Pending" | "InReview" | "Prescribed" | "Resolved";
  createdAt: string;
  vetNotes?: string;
  prescriptions?: PrescriptionItem[];
  followUpDate?: string;
}

export interface VetClinic {
  id: string;
  name: string;
  type: "24x7 Polyclinic" | "Mobile Vet Unit" | "Govt Dispensary";
  distanceKm: number;
  isOpen24x7: boolean;
  hours: string;
  phone: string;
  doctor: string;
  address: string;
  lat: number;
  lng: number;
  services: string[];
}

export type EducationCategory =
  | "Dairy Farming"
  | "Goat Care"
  | "Sheep Diseases"
  | "Buffalo Nutrition";

export interface EducationVideo {
  id: string;
  title: string;
  category: EducationCategory;
  languageCode: LanguageCode;
  duration: string;
  youtubeId: string;
  takeaways: string[];
}

export interface HomeVisitRequest {
  id: string;
  farmerId: string;
  animalId: string;
  reason: string;
  urgency: UrgencyLevel;
  requestedDate: string;
  preferredTimeSlot?: string;
  villageLandmark?: string;
  vetScheduleNote?: string;
  status: "Requested" | "Accepted" | "Rescheduled" | "Scheduled" | "Completed";
}

export type OrderStatus =
  | "Prescribed"
  | "Packed at Vet Pharmacy"
  | "Out for Village Delivery"
  | "Delivered";

export type DeliveryMethod = "COD" | "VillageCollection";

export interface MedicineOrderItem {
  medicine: string;
  dosage: string;
  duration: string;
  quantity?: string;
  price: number;
  caseId?: string;
  animalName?: string;
}

export interface PrescriptionLineItem {
  drugName: string;
  dosage: string;
  quantity: string;
  status: OrderStatus;
  price?: number;
  duration?: string;
  caseId?: string;
  animalName?: string;
}

export interface MedicineOrder {
  id: string;
  farmerId: string;
  animalId?: string;
  items: PrescriptionLineItem[];
  totalAmount: number;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  status: OrderStatus;
  createdAt: string;
}

export type SymptomKey =
  | "fever"
  | "lossOfAppetite"
  | "skinInfection"
  | "coughBreathing"
  | "limpingHoof"
  | "milkDropUdder";

export type AiUrgencyLevel = "Routine" | "Consult Vet Soon" | "Emergency";

export interface AiConditionPrediction {
  conditionKey: DiseaseRecord["diseaseKey"];
  name: string;
  confidence: "High" | "Moderate" | "Low";
  guidance: string;
}

export interface AiTriageResponse {
  source: "gemini" | "rule-based";
  urgency: AiUrgencyLevel;
  mappedUrgency: UrgencyLevel;
  primaryConditionKey: DiseaseRecord["diseaseKey"];
  conditions: AiConditionPrediction[];
  summary: string;
  photoAnalyzed: boolean;
}

export interface ConsultationDraft {
  animalId: string;
  urgency: UrgencyLevel;
  symptomKey: DiseaseRecord["diseaseKey"];
  symptomsSummary: string;
}

export type ScheduleTaskType =
  | "FMD"
  | "HS_BQ"
  | "Deworming"
  | "HeatCycle"
  | "PregnancyCheck";

export type ScheduleStatus = "Overdue" | "DueThisWeek" | "Upcoming";

export interface ScheduleTask {
  id: string;
  animalId: string;
  farmerId: string;
  type: ScheduleTaskType;
  lastDate?: string;
  dueDate: string; // YYYY-MM-DD
  dueEndDate?: string; // YYYY-MM-DD (used for 60-90d pregnancy check window)
  daysUntilDue: number;
  status: ScheduleStatus;
  intervalDays: number;
}
