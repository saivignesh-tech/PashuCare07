import type {
  Animal,
  EducationVideo,
  Farmer,
  HomeVisitRequest,
  MedicineOrder,
  TriageCase,
  VetClinic,
} from "@/types/pashucare";

// Relative dates anchored around December 2026 so Overdue, Due This Week, and Upcoming alerts appear on first launch.
export const SEED_FARMERS: Farmer[] = [
  {
    id: "farmer-1",
    name: "Muruganandam S.",
    village: "Thondamuthur",
    district: "Coimbatore",
    phone: "+91 98422 11408",
    pin: "1234",
    preferredLanguage: "ta",
    createdAt: "2026-08-12T09:15:00Z",
  },
  {
    id: "farmer-2",
    name: "Lakshmi Narayana R.",
    village: "Shadnagar",
    district: "Rangareddy",
    phone: "+91 98490 55219",
    pin: "1234",
    preferredLanguage: "te",
    createdAt: "2026-09-03T11:40:00Z",
  },
  {
    id: "farmer-3",
    name: "Rajeshwari Devi",
    village: "Fatehpur",
    district: "Barabanki",
    phone: "+91 94150 32814",
    pin: "1234",
    preferredLanguage: "hi",
    createdAt: "2026-10-19T07:30:00Z",
  },
];

export const SEED_ANIMALS: Animal[] = [
  {
    id: "animal-1",
    farmerId: "farmer-1",
    name: "Kaveri",
    species: "Cow",
    breed: "Kangayam",
    age: "4 yrs 3 mos",
    weightKg: 385,
    earTagId: "TN-CBE-40921",
    createdAt: "2026-08-12T09:30:00Z",
    lastDewormingDate: "2026-09-12", // Due in 3 days (Due This Week)
    lastAiDate: "2026-10-08", // 60-90d pregnancy check starts Dec 7 (Due This Week / active)
    pregnancyChecked: false,
    vaccinations: [
      {
        id: "vac-101",
        vaccineName: "FMD (Foot & Mouth Disease)",
        dateAdministered: "2026-06-14",
        nextDueDate: "2026-12-14", // Due in 5 days (Due This Week)
        administeredBy: "Dr. Karthikeyan (Govt Vet Dispensary)",
      },
      {
        id: "vac-102",
        vaccineName: "HS + BQ Combined",
        dateAdministered: "2026-05-10",
        nextDueDate: "2027-05-10", // Upcoming
        administeredBy: "Dr. Karthikeyan",
      },
    ],
    previousDiseases: [
      {
        id: "dis-101",
        diseaseKey: "Mastitis",
        date: "2026-09-22",
        symptoms: "Swollen left hind quarter, flaky milk, mild fever (103.2°F)",
        treatment: "Intramammary Ceftiofur + Meloxicam 3-day course",
        status: "Recovered",
      },
    ],
  },
  {
    id: "animal-2",
    farmerId: "farmer-1",
    name: "Karuppan",
    species: "Goat",
    breed: "Tellicherry",
    age: "2 yrs 1 mo",
    weightKg: 34,
    earTagId: "TN-CBE-40922",
    createdAt: "2026-08-14T10:15:00Z",
    lastDewormingDate: "2026-08-25", // Overdue (> 3 months)
    vaccinations: [
      {
        id: "vac-103",
        vaccineName: "FMD + PPR Combined",
        dateAdministered: "2026-05-30",
        nextDueDate: "2026-11-30", // Overdue
        administeredBy: "Block Vet Camp",
      },
      {
        id: "vac-103b",
        vaccineName: "HS + BQ Combined",
        dateAdministered: "2025-12-12",
        nextDueDate: "2026-12-12", // Due This Week
        administeredBy: "Block Vet Camp",
      },
    ],
    previousDiseases: [
      {
        id: "dis-102",
        diseaseKey: "Fever",
        date: "2026-12-08",
        symptoms: "Lethargy, nasal discharge, reduced grazing since morning",
        treatment: "Pending veterinary tele-triage review",
        status: "Active",
      },
    ],
  },
  {
    id: "animal-3",
    farmerId: "farmer-2",
    name: "Godavari",
    species: "Buffalo",
    breed: "Murrah",
    age: "5 yrs 6 mos",
    weightKg: 520,
    earTagId: "TS-RRD-77102",
    createdAt: "2026-09-03T12:00:00Z",
    lastDewormingDate: "2026-10-05", // Upcoming (Jan 2027)
    lastAiDate: "2026-11-20", // 21-day heat cycle due Dec 11 (Due This Week)
    pregnancyChecked: false,
    vaccinations: [
      {
        id: "vac-104",
        vaccineName: "HS + BQ (Hemorrhagic Septicemia)",
        dateAdministered: "2025-12-02",
        nextDueDate: "2026-12-02", // Overdue by 7 days
        administeredBy: "Dr. Srinivas Rao",
      },
      {
        id: "vac-105",
        vaccineName: "FMD Booster",
        dateAdministered: "2026-08-01",
        nextDueDate: "2027-02-01", // Upcoming
        administeredBy: "Dr. Srinivas Rao",
      },
    ],
    previousDiseases: [
      {
        id: "dis-103",
        diseaseKey: "Bloat",
        date: "2026-10-14",
        symptoms: "Acute left flank distension after wet leguminous fodder",
        treatment: "Oral Simethicone emulsion + trocar decompression",
        status: "Recovered",
      },
    ],
  },
  {
    id: "animal-4",
    farmerId: "farmer-2",
    name: "Mallika",
    species: "Sheep",
    breed: "Deccani",
    age: "3 yrs",
    weightKg: 38,
    earTagId: "TS-RRD-77109",
    createdAt: "2026-09-10T16:10:00Z",
    lastDewormingDate: "2026-09-15", // Due in 6 days (Due This Week)
    vaccinations: [
      {
        id: "vac-106",
        vaccineName: "FMD + Enterotoxemia (ET)",
        dateAdministered: "2026-06-09",
        nextDueDate: "2026-12-09", // Due today
        administeredBy: "Mobile Vet Unit",
      },
      {
        id: "vac-106b",
        vaccineName: "HS + BQ Combined",
        dateAdministered: "2026-03-20",
        nextDueDate: "2027-03-20", // Upcoming
        administeredBy: "Mobile Vet Unit",
      },
    ],
    previousDiseases: [
      {
        id: "dis-104",
        diseaseKey: "FMD",
        date: "2026-04-18",
        symptoms: "Interdigital hoof lesions and mild salivation",
        treatment: "Potassium permanganate footbath + antiseptic spray",
        status: "Recovered",
      },
    ],
  },
  {
    id: "animal-5",
    farmerId: "farmer-3",
    name: "Ganga",
    species: "Buffalo",
    breed: "Murrah",
    age: "6 yrs",
    weightKg: 545,
    earTagId: "UP-BBK-88210",
    createdAt: "2026-10-19T08:00:00Z",
    lastDewormingDate: "2026-11-01", // Upcoming
    lastAiDate: "2026-10-01", // Pregnancy check window Oct->Nov/Dec (60d = Nov 30)
    pregnancyChecked: false,
    vaccinations: [
      {
        id: "vac-107",
        vaccineName: "FMD + HS + BQ Combined",
        dateAdministered: "2026-07-02",
        nextDueDate: "2027-01-02", // Upcoming
        administeredBy: "Pashu Chikitsalaya Barabanki",
      },
    ],
    previousDiseases: [
      {
        id: "dis-105",
        diseaseKey: "Mastitis",
        date: "2026-12-09",
        symptoms: "Hard udder, blood-tinged milk, acute pain & 104.5°F fever",
        treatment: "SOS emergency triage raised",
        status: "Active",
      },
    ],
  },
  {
    id: "animal-6",
    farmerId: "farmer-3",
    name: "Nandini",
    species: "Cow",
    breed: "Gir",
    age: "3 yrs 8 mos",
    weightKg: 410,
    earTagId: "UP-BBK-88214",
    createdAt: "2026-10-21T09:20:00Z",
    lastDewormingDate: "2026-09-01", // Overdue
    lastAiDate: "2026-11-24", // 21-day heat cycle due Dec 15 (Due This Week)
    pregnancyChecked: false,
    vaccinations: [
      {
        id: "vac-108",
        vaccineName: "FMD Booster",
        dateAdministered: "2026-06-18",
        nextDueDate: "2026-12-18", // Upcoming in 9 days
        administeredBy: "Dr. Amitabh Verma",
      },
      {
        id: "vac-109",
        vaccineName: "HS + BQ + Brucellosis",
        dateAdministered: "2026-01-25",
        nextDueDate: "2027-01-25", // Upcoming
        administeredBy: "Dr. Amitabh Verma",
      },
    ],
    previousDiseases: [
      {
        id: "dis-106",
        diseaseKey: "TickFever",
        date: "2026-07-28",
        symptoms: "High fever, swollen prescapular lymph nodes, pale mucosa",
        treatment: "Buparvaquone single IM dose + iron supplementation",
        status: "Recovered",
      },
    ],
  },
];

export const SEED_TRIAGE_CASES: TriageCase[] = [
  {
    id: "case-1",
    animalId: "animal-5",
    farmerId: "farmer-3",
    urgency: "SOS",
    symptomKey: "Mastitis",
    symptomsSummary:
      "Acute udder swelling, blood-streaked milk, refusal to eat, temperature 104.5°F.",
    status: "Pending",
    createdAt: "2026-12-09T07:50:00Z",
    messages: [
      {
        id: "msg-101",
        senderRole: "farmer",
        senderName: "Rajeshwari Devi",
        text: "Buffalo Ganga is in acute pain since morning milking. Please advise urgent treatment.",
        createdAt: "2026-12-09T07:51:00Z",
      },
    ],
  },
  {
    id: "case-2",
    animalId: "animal-2",
    farmerId: "farmer-1",
    urgency: "High",
    symptomKey: "Fever",
    symptomsSummary:
      "High fever, nasal discharge, shivering, and off-feed for 12 hours.",
    status: "InReview",
    createdAt: "2026-12-09T06:20:00Z",
    messages: [
      {
        id: "msg-102",
        senderRole: "farmer",
        senderName: "Muruganandam S.",
        text: "Karuppan has nasal discharge and is not grazing.",
        createdAt: "2026-12-09T06:22:00Z",
      },
      {
        id: "msg-103",
        senderRole: "veterinarian",
        senderName: "Dr. Karthikeyan (Vet)",
        text: "Please isolate Karuppan from the rest of the goats and check body temperature if possible.",
        createdAt: "2026-12-09T06:45:00Z",
      },
    ],
  },
  {
    id: "case-3",
    animalId: "animal-1",
    farmerId: "farmer-1",
    urgency: "Routine",
    symptomKey: "Healthy",
    symptomsSummary:
      "Pre-vaccination checkup requested before upcoming FMD booster on Dec 14.",
    status: "Prescribed",
    createdAt: "2026-12-08T14:10:00Z",
    vetNotes:
      "Animal vitals normal. Proceed with deworming 5 days prior to FMD booster.",
    messages: [
      {
        id: "msg-104",
        senderRole: "farmer",
        senderName: "Muruganandam S.",
        text: "Requesting pre-FMD deworming dosage for Kaveri.",
        createdAt: "2026-12-08T14:12:00Z",
      },
      {
        id: "msg-105",
        senderRole: "veterinarian",
        senderName: "Dr. Karthikeyan (Vet)",
        text: "Issued digital prescription for Albendazole + Mineral Mixture prior to FMD booster.",
        createdAt: "2026-12-08T14:35:00Z",
      },
    ],
    prescriptions: [
      {
        medicine: "Albendazole Oral Suspension (300 ml)",
        dosage: "10 mg/kg single oral dose",
        duration: "1 Day",
        price: 165,
      },
      {
        medicine: "Chelated Mineral Mixture (1 kg)",
        dosage: "50g daily with concentrate",
        duration: "15 Days",
        price: 290,
      },
    ],
    followUpDate: "2026-12-14",
  },
];

export const SEED_HOME_VISITS: HomeVisitRequest[] = [
  {
    id: "visit-1",
    farmerId: "farmer-3",
    animalId: "animal-5",
    reason: "Urgent mastitis examination & IV fluid support needed at farm.",
    urgency: "SOS",
    requestedDate: "2026-12-09",
    preferredTimeSlot: "Morning (08:00 AM - 12:00 PM)",
    villageLandmark: "Fatehpur, Near Panchayat Milk Booth",
    status: "Requested",
  },
  {
    id: "visit-2",
    farmerId: "farmer-2",
    animalId: "animal-4",
    reason: "Flock Enterotoxemia (ET) booster & hoof trimming check.",
    urgency: "Routine",
    requestedDate: "2026-12-11",
    preferredTimeSlot: "Afternoon (12:00 PM - 04:00 PM)",
    villageLandmark: "Shadnagar, Ward 4 Borewell Road",
    status: "Accepted",
  },
];

export const SEED_MEDICINE_ORDERS: MedicineOrder[] = [
  {
    id: "order-101",
    farmerId: "farmer-1",
    animalId: "animal-1",
    items: [
      {
        drugName: "Meloxicam + Paracetamol Bolus (4x)",
        dosage: "1 bolus BID after feed",
        quantity: "1 Strip (4 Boluses)",
        status: "Out for Village Delivery",
        price: 140,
        duration: "2 Days",
        caseId: "case-3",
        animalName: "Kaveri",
      },
      {
        drugName: "Povidone-Iodine Teat Dip Solution (250 ml)",
        dosage: "Topical post-milking",
        quantity: "1 Bottle (250 ml)",
        status: "Out for Village Delivery",
        price: 185,
        duration: "14 Days",
        caseId: "case-3",
        animalName: "Kaveri",
      },
    ],
    totalAmount: 325,
    deliveryMethod: "VillageCollection",
    deliveryAddress: "Thondamuthur Milk Society Collection Point, Coimbatore",
    status: "Out for Village Delivery",
    createdAt: "2026-12-08T16:00:00Z",
  },
];

export const SEED_CLINICS: VetClinic[] = [
  {
    id: "clinic-1",
    name: "Govt. 24x7 Emergency Veterinary Polyclinic, Thondamuthur",
    type: "24x7 Polyclinic",
    distanceKm: 2.4,
    isOpen24x7: true,
    hours: "Open 24x7 Emergency & Trauma",
    phone: "+91 422 2617420",
    doctor: "Dr. Karthikeyan M., BVSc & AH",
    address: "Thondamuthur Main Road, Coimbatore, TN",
    lat: 10.9905,
    lng: 76.8273,
    services: ["24/7 Emergency", "Calving & Dystocia", "Mastitis Lab", "IV Fluids"],
  },
  {
    id: "clinic-2",
    name: "1962 Mobile Veterinary Ambulance Unit — Coimbatore West",
    type: "Mobile Vet Unit",
    distanceKm: 3.1,
    isOpen24x7: true,
    hours: "24x7 Rapid Dispatch (1962)",
    phone: "1962",
    doctor: "Dr. Nandakumar R. (Mobile Unit)",
    address: "Narasipuram Dispatch Hub, Coimbatore, TN",
    lat: 10.9781,
    lng: 76.8142,
    services: ["Doorstep Emergency", "Snake Bite Antivenom", "AI & Ultrasound"],
  },
  {
    id: "clinic-3",
    name: "Shadnagar Area Veterinary Hospital",
    type: "24x7 Polyclinic",
    distanceKm: 4.1,
    isOpen24x7: true,
    hours: "Open 24x7 (Night Duty Vet On-Call)",
    phone: "+91 8542 252108",
    doctor: "Dr. Srinivas Rao, MVSc",
    address: "NH-44 Hospital Road, Shadnagar, Rangareddy, TS",
    lat: 17.0715,
    lng: 78.2096,
    services: ["FMD & HS Vaccination", "Surgery", "Deworming Camp", "Pharmacy"],
  },
  {
    id: "clinic-4",
    name: "Barabanki District Pashu Chikitsalaya",
    type: "Govt Dispensary",
    distanceKm: 5.6,
    isOpen24x7: false,
    hours: "08:30 AM - 05:30 PM (Mon–Sat)",
    phone: "+91 5248 220412",
    doctor: "Dr. Amitabh Verma, BVSc",
    address: "Civil Lines, Barabanki, UP",
    lat: 26.9261,
    lng: 81.1856,
    services: ["Artificial Insemination", "Tick Fever Testing", "Deworming"],
  },
  {
    id: "clinic-5",
    name: "Perur Veterinary Dispensary & Dairy Extension Center",
    type: "Govt Dispensary",
    distanceKm: 6.8,
    isOpen24x7: false,
    hours: "09:00 AM - 04:30 PM (Mon–Sat)",
    phone: "+91 422 2607119",
    doctor: "Dr. Kavitha S., BVSc",
    address: "Siruvani Road, Perur, Coimbatore, TN",
    lat: 10.9749,
    lng: 76.9154,
    services: ["Vaccination Drive", "Rumenotomy", "Mineral Supplements"],
  },
];

export const SAMPLE_CLINICS = SEED_CLINICS.map((c) => ({
  id: c.id,
  name: c.name,
  distance: `${c.distanceKm} km`,
  phone: c.phone,
  hours: c.hours,
  doctor: c.doctor,
}));

export const SEED_EDUCATION_VIDEOS: EducationVideo[] = [
  {
    id: "edu-vid-1",
    title: "Mastitis Prevention & Clean Milking Protocol for Dairy Cows",
    category: "Dairy Farming",
    languageCode: "ta",
    duration: "06:45",
    youtubeId: "ZbdZj6WQE74",
    takeaways: [
      "Wash and dry teats cleanly before milking; use post-milking povidone-iodine dip.",
      "Inspect first 3 milk strips in a strip cup daily for clots or flakes.",
      "Keep cow shed floors dry and allow animals to stand 30 minutes after milking.",
    ],
  },
  {
    id: "edu-vid-2",
    title: "FMD & PPR Vaccination Calendar and Shed Biosecurity",
    category: "Goat Care",
    languageCode: "en",
    duration: "08:15",
    youtubeId: "97bdj9kvywU",
    takeaways: [
      "Administer PPR vaccine at 3–4 months of age and repeat per block schedule.",
      "Quarantine newly purchased goats for 14 days before mixing with the herd.",
      "Provide elevated slatted flooring to prevent foot rot during monsoon.",
    ],
  },
  {
    id: "edu-vid-3",
    title: "Managing Enterotoxemia (ET) & Bluetongue in Sheep Flocks",
    category: "Sheep Diseases",
    languageCode: "te",
    duration: "07:30",
    youtubeId: "6XctacHtyJM",
    takeaways: [
      "Avoid sudden shifts from dry grazing to lush green pastures without dry roughage.",
      "Vaccinate sheep flock against Enterotoxemia every 6 months before rainy season.",
      "Control biting midges (Culicoides) around sheds using neem oil smoke or sprays.",
    ],
  },
  {
    id: "edu-vid-4",
    title: "Balanced Ration & Mineral Mixture for High-Yield Murrah Buffaloes",
    category: "Buffalo Nutrition",
    languageCode: "hi",
    duration: "09:10",
    youtubeId: "itqyzSeBC6o",
    takeaways: [
      "Provide 50g chelated mineral mixture daily to sustain milk fat and timely heat cycles.",
      "Balance 60% green fodder with 40% dry chaffed straw and bypass protein concentrate.",
      "Ensure 60–80 liters of clean cool drinking water daily, especially in summer.",
    ],
  },
  {
    id: "edu-vid-5",
    title: "Detecting Silent Heat & Optimal Artificial Insemination (AI) Timing",
    category: "Dairy Farming",
    languageCode: "en",
    duration: "05:50",
    youtubeId: "O1Bq6dJOe1Q",
    takeaways: [
      "Watch for clear mucus discharge, mounting behavior, and restlessness every 21 days.",
      "Follow the AM-PM rule: inseminate 12 hours after heat onset for highest conception.",
      "Schedule veterinary pregnancy confirmation between 60–90 days post-AI.",
    ],
  },
  {
    id: "edu-vid-6",
    title: "Deworming & Kid Mortality Reduction in Stall-Fed Goats",
    category: "Goat Care",
    languageCode: "ta",
    duration: "07:05",
    youtubeId: "aZKSiWbZTyY",
    takeaways: [
      "Deworm every 3 months rotating Albendazole and Fenbendazole to prevent resistance.",
      "Ensure newborn kids receive colostrum within the first 2 hours of birth.",
      "Monitor lower eyelid paleness (FAMACHA check) for early barber-pole worm anemia.",
    ],
  },
];

export const EDUCATION_GUIDES = [
  {
    id: "edu-1",
    key: "FMD",
    season: "Winter / Post-Monsoon",
    summary:
      "Isolate animals showing salivation or hoof blisters immediately. Disinfect sheds with 4% sodium carbonate solution and avoid sharing water troughs.",
  },
  {
    id: "edu-2",
    key: "Mastitis",
    season: "Year-Round (Lactating Cows & Buffaloes)",
    summary:
      "Perform pre- and post-milking teat dipping with povidone-iodine. Keep bedding dry and check first milk strips daily for clots or flakes.",
  },
  {
    id: "edu-3",
    key: "Bloat",
    season: "Lush Green Fodder Season",
    summary:
      "Mix dry straw (bhusa) with fresh leguminous fodder (lucerne/berseem) before morning grazing to prevent acute ruminal gas buildup.",
  },
];
