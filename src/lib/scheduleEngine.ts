import type {
  Animal,
  ScheduleStatus,
  ScheduleTask,
  ScheduleTaskType,
} from "@/types/pashucare";

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToDate(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function addMonthsToDate(dateStr: string, months: number): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const targetMonth = dt.getUTCMonth() + months;
  dt.setUTCMonth(targetMonth);
  return dt.toISOString().slice(0, 10);
}

export function diffDaysBetween(fromDateStr: string, toDateStr: string): number {
  const from = new Date(`${fromDateStr}T00:00:00Z`).getTime();
  const to = new Date(`${toDateStr}T00:00:00Z`).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

export function classifyScheduleStatus(daysUntilDue: number): ScheduleStatus {
  if (daysUntilDue < 0) return "Overdue";
  if (daysUntilDue <= 7) return "DueThisWeek";
  return "Upcoming";
}

function findLatestVaccination(animal: Animal, keywords: string[]) {
  const matches = animal.vaccinations.filter((v) =>
    keywords.some((kw) => v.vaccineName.toLowerCase().includes(kw.toLowerCase()))
  );
  if (matches.length === 0) return undefined;
  return [...matches].sort((a, b) =>
    b.dateAdministered.localeCompare(a.dateAdministered)
  )[0];
}

/**
 * Parses animal age strings like "4 yrs 3 mos" or "5 mos" into approximate total months
 * so species/age-appropriate schedule reminders can be calculated.
 */
function parseAgeMonths(ageStr: string): number {
  const yrsMatch = ageStr.match(/(\d+)\s*(?:yr|year)/i);
  const mosMatch = ageStr.match(/(\d+)\s*(?:mo|month)/i);
  const yrs = yrsMatch ? Number(yrsMatch[1]) : 0;
  const mos = mosMatch ? Number(mosMatch[1]) : 0;
  if (yrs === 0 && mos === 0) return 24; // default mature
  return yrs * 12 + mos;
}

/**
 * Generates auto-calculated Vaccination, Deworming, and Breeding/AI tasks for an animal.
 */
export function computeAnimalSchedule(
  animal: Animal,
  referenceToday: string = getTodayDateString()
): ScheduleTask[] {
  const tasks: ScheduleTask[] = [];
  const ageMonths = parseAgeMonths(animal.age);
  const createdDay = animal.createdAt.slice(0, 10);

  // 1. FMD Vaccination (Every 6 months)
  const lastFmd = findLatestVaccination(animal, ["fmd", "foot & mouth"]);
  const fmdLastDate = lastFmd?.dateAdministered;
  const fmdDueDate = fmdLastDate
    ? addMonthsToDate(fmdLastDate, 6)
    : ageMonths >= 4
    ? referenceToday
    : addMonthsToDate(createdDay, 4 - ageMonths);
  const fmdDays = diffDaysBetween(referenceToday, fmdDueDate);
  tasks.push({
    id: `${animal.id}-FMD`,
    animalId: animal.id,
    farmerId: animal.farmerId,
    type: "FMD",
    lastDate: fmdLastDate,
    dueDate: fmdDueDate,
    daysUntilDue: fmdDays,
    status: classifyScheduleStatus(fmdDays),
    intervalDays: 180,
  });

  // 2. HS / BQ Vaccination (Annually - every 12 months)
  const lastHsBq = findLatestVaccination(animal, [
    "hs",
    "bq",
    "hemorrhagic",
    "black quarter",
  ]);
  const hsbqLastDate = lastHsBq?.dateAdministered;
  const hsbqDueDate = hsbqLastDate
    ? addMonthsToDate(hsbqLastDate, 12)
    : ageMonths >= 6
    ? referenceToday
    : addMonthsToDate(createdDay, 6 - ageMonths);
  const hsbqDays = diffDaysBetween(referenceToday, hsbqDueDate);
  tasks.push({
    id: `${animal.id}-HS_BQ`,
    animalId: animal.id,
    farmerId: animal.farmerId,
    type: "HS_BQ",
    lastDate: hsbqLastDate,
    dueDate: hsbqDueDate,
    daysUntilDue: hsbqDays,
    status: classifyScheduleStatus(hsbqDays),
    intervalDays: 365,
  });

  // 3. Deworming (Every 3 months)
  const lastDeworm = animal.lastDewormingDate ?? createdDay;
  const dewormDueDate = addMonthsToDate(lastDeworm, 3);
  const dewormDays = diffDaysBetween(referenceToday, dewormDueDate);
  tasks.push({
    id: `${animal.id}-Deworming`,
    animalId: animal.id,
    farmerId: animal.farmerId,
    type: "Deworming",
    lastDate: lastDeworm,
    dueDate: dewormDueDate,
    daysUntilDue: dewormDays,
    status: classifyScheduleStatus(dewormDays),
    intervalDays: 90,
  });

  // 4. Breeding / AI (21-day heat cycle & 60-90 days post-AI pregnancy check)
  if (animal.lastAiDate && !animal.pregnancyChecked) {
    const heatDueDate = addDaysToDate(animal.lastAiDate, 21);
    const heatDays = diffDaysBetween(referenceToday, heatDueDate);
    // Show 21-day heat cycle check when upcoming or recently due (within 30 days past)
    if (heatDays >= -30) {
      tasks.push({
        id: `${animal.id}-HeatCycle`,
        animalId: animal.id,
        farmerId: animal.farmerId,
        type: "HeatCycle",
        lastDate: animal.lastAiDate,
        dueDate: heatDueDate,
        daysUntilDue: heatDays,
        status: classifyScheduleStatus(heatDays),
        intervalDays: 21,
      });
    }

    const pregStartDate = addDaysToDate(animal.lastAiDate, 60);
    const pregEndDate = addDaysToDate(animal.lastAiDate, 90);
    const pregDaysToStart = diffDaysBetween(referenceToday, pregStartDate);
    const pregDaysToEnd = diffDaysBetween(referenceToday, pregEndDate);

    // If inside the 60-90 day window, treat as DueThisWeek (actionable now!)
    const effectiveDays =
      pregDaysToStart <= 0 && pregDaysToEnd >= 0 ? 0 : pregDaysToStart;

    tasks.push({
      id: `${animal.id}-PregnancyCheck`,
      animalId: animal.id,
      farmerId: animal.farmerId,
      type: "PregnancyCheck",
      lastDate: animal.lastAiDate,
      dueDate: pregStartDate,
      dueEndDate: pregEndDate,
      daysUntilDue: effectiveDays,
      status:
        pregDaysToEnd < 0
          ? "Overdue"
          : pregDaysToStart <= 7
          ? "DueThisWeek"
          : "Upcoming",
      intervalDays: 75,
    });
  }

  return tasks;
}

export function computeAllSchedules(
  animals: Animal[],
  referenceToday: string = getTodayDateString()
): ScheduleTask[] {
  const all = animals.flatMap((a) => computeAnimalSchedule(a, referenceToday));
  const statusWeight: Record<ScheduleStatus, number> = {
    Overdue: 0,
    DueThisWeek: 1,
    Upcoming: 2,
  };
  return all.sort((a, b) => {
    const sDiff = statusWeight[a.status] - statusWeight[b.status];
    if (sDiff !== 0) return sDiff;
    return a.daysUntilDue - b.daysUntilDue;
  });
}

export function getTaskVaccineName(type: ScheduleTaskType): string {
  switch (type) {
    case "FMD":
      return "FMD (Foot & Mouth Disease)";
    case "HS_BQ":
      return "HS + BQ Combined";
    default:
      return type;
  }
}
