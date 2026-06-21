import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc 
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { ScheduleData } from "./types";

// Pre-populated default dataset strictly matching the user's initial setup
export const defaultSchedule: ScheduleData = {
  weekId: "2026-06-15",
  period: "15 - 21 Juni 2026",
  locked: false,
  note: "Bagus 1, Bagus Semuaa.",
  rows: [
    {
      id: "row-1",
      name: "Indah Puji Lestari",
      division: "Manager",
      team: "MANAGER",
      days: ["", "", "", "", "", "", ""]
    },
    // CASHIER TEAM
    {
      id: "row-2",
      name: "Windy",
      division: "Cashier",
      team: "CASHIER TEAM",
      days: ["SIANG", "SIANG", "SIANG", "OFF", "HP3", "SIANG", "SIANG"]
    },
    {
      id: "row-3",
      name: "Egistina",
      division: "Cashier",
      team: "CASHIER TEAM",
      days: ["OFF", "PAGI", "HP1", "SIANG", "PAGI", "PAGI", "PAGI"]
    },
    {
      id: "row-4",
      name: "Risma",
      division: "DW",
      team: "CASHIER TEAM",
      days: ["PAGI", "OFF", "OFF", "SIANG", "SIANG", "MIDLE", "MIDLE"]
    },
    // mixio
    {
      id: "row-5",
      name: "Arif Ikhsan",
      division: "Mixio/Mobile",
      team: "MIXIO & COMMIES TEAM",
      days: ["PAGI", "HP1", "OFF", "SIANG", "PAGI", "PAGI", "PAGI"]
    },
    {
      id: "row-6",
      name: "Adi Rohadi",
      division: "Mixio/Mobile",
      team: "MIXIO & COMMIES TEAM",
      days: ["HP3", "SIANG", "SIANG", "PAGI", "OFF", "SIANG", "SIANG"]
    },
    {
      id: "row-7",
      name: "Ardi",
      division: "Commies",
      team: "MIXIO & COMMIES TEAM",
      days: ["OFF", "HP3", "PAGI", "SIANG", "SIANG", "PAGI", "PAGI"]
    },
    {
      id: "row-8",
      name: "Didan",
      division: "DW",
      team: "MIXIO & COMMIES TEAM",
      days: ["SIANG", "PAGI", "SIANG", "OFF", "HP3", "SIANG", "SIANG"]
    },
    // guide team
    {
      id: "row-9",
      name: "Adelia",
      division: "Guide",
      team: "GUIDE TEAM",
      days: ["SIANG", "MIDLE", "PAGI", "SIANG", "HP1", "OFF", "PAGI"]
    },
    {
      id: "row-10",
      name: "Syafira",
      division: "Guide",
      team: "GUIDE TEAM",
      days: ["PAGI", "HP1", "OFF", "MIDLE", "SIANG", "SIANG", "MIDLE"]
    },
    {
      id: "row-11",
      name: "Febrianti",
      division: "Guide",
      team: "GUIDE TEAM",
      days: ["OFF", "SIANG", "SIANG", "HP1", "MIDLE", "PAGI", "SIANG"]
    },
    // technical
    {
      id: "row-12",
      name: "Naslim",
      division: "Technical",
      team: "TECHNICAL TEAM",
      days: ["PIKET", "MIDLE", "HP -1", "HOLIDAY", "MIDLE", "AWAL", "MIDLE"]
    },
    {
      id: "row-13",
      name: "Zulkarnain",
      division: "Technical",
      team: "TECHNICAL TEAM",
      days: ["HOLIDAY", "PIKET", "PIKET", "HP -1", "AWAL", "PIKET", "AWAL"]
    },
    {
      id: "row-14",
      name: "Dimas Saptaji",
      division: "Technical",
      team: "TECHNICAL TEAM",
      days: ["AWAL", "AWAL", "HOLIDAY", "PIKET", "HP -3", "MIDLE", "PIKET"]
    },
    // cr
    {
      id: "row-15",
      name: "Rizal",
      division: "CR",
      team: "CR TEAM",
      days: ["MIDLE", "PIKET", "HP -1", "HOLIDAY", "PIKET", "AWAL", "PIKET"]
    },
    {
      id: "row-16",
      name: "Subhan",
      division: "CR",
      team: "CR TEAM",
      days: ["HOLIDAY", "AWAL", "PIKET", "MIDLE", "HP -1", "PIKET", "AWAL"]
    },
    // cleaner
    {
      id: "row-17",
      name: "Andi",
      division: "Cleaner",
      team: "CLEANER TEAM",
      days: ["15:00 - 23:00", "15:00 - 23:00", "15:00 - 23:00", "15:00 - 23:00", "OFF", "15:00 - 23:00", "15:00 - 23:00"]
    },
    {
      id: "row-18",
      name: "Elan H",
      division: "Cleaner",
      team: "CLEANER TEAM",
      days: ["07:00 - 15:00", "07:00 - 15:00", "07:00 - 15:00", "OFF", "15:00 - 23:00", "15:00 - 23:00", "15:00 - 23:00"]
    },
    {
      id: "row-19",
      name: "Hatipah",
      division: "Cleaner",
      team: "CLEANER TEAM",
      days: ["14:00 - 22:00", "15:00 - 23:00", "OFF", "07:00 - 15:00", "08:00 - 16:00", "08:00 - 16:00", "08:00 - 16:00"]
    },
    {
      id: "row-20",
      name: "Virda",
      division: "Cleaner",
      team: "CLEANER TEAM",
      days: ["OFF", "14:00 - 22:00", "14:00 - 22:00", "14:00 - 22:00", "14:00 - 22:00", "14:00 - 22:00", "14:00 - 22:00"]
    }
  ],
  pantry: [
    { day: "SENIN", assignees: ["ADEL", "DIDAN"] },
    { day: "SELASA", assignees: ["ARDI", "HATIPAH"] },
    { day: "RABU", assignees: ["ADI", "FEBRI", "SUBHAN"] },
    { day: "KAMIS", assignees: ["EGIS", "DIMAS", "ARIF"] },
    { day: "JUMAT", assignees: ["RISMA", "RIZAL", "PAK LAN"] },
    { day: "SABTU", assignees: ["WINDY", "PAK ZUL", "VIRDA"] },
    { day: "MINGGU", assignees: ["SYAFIRA", "NASLIM", "ANDI"] }
  ]
};

// Helper to get Indonesian date range format from Monday's date string
export function formatIndonesianPeriod(mondayStr: string): string {
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const parts = mondayStr.split("-");
  if (parts.length !== 3) return mondayStr;
  const year = parseInt(parts[0]);
  const month = parseInt(parts[1]) - 1;
  const day = parseInt(parts[2]);

  const mondayDate = new Date(year, month, day);
  const sundayDate = new Date(year, month, day + 6);

  const startDay = mondayDate.getDate();
  const startMonth = mondayDate.getMonth();
  const startYear = mondayDate.getFullYear();

  const endDay = sundayDate.getDate();
  const endMonth = sundayDate.getMonth();
  const endYear = sundayDate.getFullYear();

  if (startYear !== endYear) {
    return `${startDay} ${months[startMonth]} ${startYear} - ${endDay} ${months[endMonth]} ${endYear}`;
  } else if (startMonth !== endMonth) {
    return `${startDay} ${months[startMonth]} - ${endDay} ${months[endMonth]} ${startYear}`;
  } else {
    return `${startDay} - ${endDay} ${months[startMonth]} ${startYear}`;
  }
}

// Indonesian major public holidays lookup for 2026 (Tanggal Merah / Hari Besar)
export const INDONESIAN_HOLIDAYS_2026: Record<string, string> = {
  "2026-01-01": "Tahun Baru Masehi",
  "2026-01-18": "Isra Mi'raj",
  "2026-02-17": "Tahun Baru Imlek 2577",
  "2026-03-11": "Hari Raya Nyepi Saka 1948",
  "2026-03-20": "Hari Raya Idul Fitri 1447 H",
  "2026-03-21": "Hari Raya Idul Fitri Hari Ke-2",
  "2026-04-03": "Wafat Yesus Kristus",
  "2026-05-01": "Hari Buruh Internasional",
  "2026-05-14": "Kenaikan Yesus Kristus",
  "2026-05-27": "Hari Raya Idul Adha 1447 H",
  "2026-05-31": "Hari Raya Waisak 2570",
  "2026-06-01": "Hari Lahir Pancasila",
  "2026-06-16": "Tahun Baru Islam 1448 H",
  "2026-08-17": "Hari Kemerdekaan RI Ke-81",
  "2026-09-15": "Maulid Nabi Muhammad SAW",
  "2026-12-25": "Hari Raya Natal"
};

// Calculate holiday arrays for a given Monday date string (7 days, Mon to Sun)
export function getHolidaysForWeek(weekId: string): { holidays: boolean[]; holidayNames: string[] } {
  const holidays = [false, false, false, false, false, false, false];
  const holidayNames = ["", "", "", "", "", "", ""];

  const parts = weekId.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0]);
    const month = parseInt(parts[1]) - 1;
    const day = parseInt(parts[2]);

    for (let i = 0; i < 7; i++) {
      const d = new Date(year, month, day + i);
      const yStr = d.getFullYear();
      const mStr = String(d.getMonth() + 1).padStart(2, '0');
      const dStr = String(d.getDate()).padStart(2, '0');
      const key = `${yStr}-${mStr}-${dStr}`;

      if (INDONESIAN_HOLIDAYS_2026[key]) {
        holidays[i] = true;
        holidayNames[i] = INDONESIAN_HOLIDAYS_2026[key];
      }
    }
  }
  return { holidays, holidayNames };
}

// Get lists of all registered schedules
export async function fetchWeeksListFirestore(): Promise<{ weekId: string; period: string }[]> {
  const colPath = "schedules";
  try {
    const querySnapshot = await getDocs(collection(db, colPath));
    const list: { weekId: string; period: string }[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      list.push({
        weekId: doc.id,
        period: data.period || formatIndonesianPeriod(doc.id)
      });
    });

    if (list.length === 0) {
      // Seed initial default week if database is completely blank!
      const initialWeekId = "2026-06-15";
      await saveScheduleFirestore(initialWeekId, defaultSchedule);
      list.push({
        weekId: initialWeekId,
        period: defaultSchedule.period
      });
    }

    return list.sort((a, b) => a.weekId.localeCompare(b.weekId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
    return [];
  }
}

// Fetch a single week's schedule
export async function fetchScheduleFirestore(weekId: string): Promise<ScheduleData> {
  const colPath = "schedules";
  const docPath = `${colPath}/${weekId}`;
  try {
    const docRef = doc(db, colPath, weekId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data() as ScheduleData;
      // Recalculate holiday overlays according to official dates
      const holidayMetadata = getHolidaysForWeek(weekId);
      data.holidays = holidayMetadata.holidays;
      data.holidayNames = holidayMetadata.holidayNames;
      return data;
    }

    // Creating new blank week roster based on current template options
    // Let's grab some existing rows template if available, else standard template
    let template = defaultSchedule;
    try {
      const snapshot = await getDocs(collection(db, colPath));
      let latestDoc: any = null;
      snapshot.forEach((d) => {
        if (!latestDoc || d.id > latestDoc.id) {
          latestDoc = { id: d.id, data: d.data() };
        }
      });
      if (latestDoc) {
        template = latestDoc.data as ScheduleData;
      }
    } catch (_) {}

    const clearedRows = template.rows.map((row) => ({
      ...row,
      days: ["", "", "", "", "", "", ""] // clear all shift inputs
    }));

    const holidayMetadata = getHolidaysForWeek(weekId);
    const newWeekData: ScheduleData = {
      weekId,
      period: formatIndonesianPeriod(weekId),
      locked: false,
      note: template.note || "Bagus 1, Bagus Semuaa.",
      rows: clearedRows,
      pantry: template.pantry || defaultSchedule.pantry,
      holidays: holidayMetadata.holidays,
      holidayNames: holidayMetadata.holidayNames
    };

    await saveScheduleFirestore(weekId, newWeekData);
    return newWeekData;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
    // Return empty fallback instead of crashing
    return {
      weekId,
      period: formatIndonesianPeriod(weekId),
      locked: false,
      note: "Bagus 1, Bagus Semuaa.",
      rows: [],
      pantry: [],
      holidays: [],
      holidayNames: []
    };
  }
}

// Save or Update a week's schedule
export async function saveScheduleFirestore(weekId: string, data: ScheduleData): Promise<void> {
  const colPath = "schedules";
  const docPath = `${colPath}/${weekId}`;
  try {
    const docRef = doc(db, colPath, weekId);
    // Merge or set values cleanly
    await setDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// Lock / Unlock toggle function
export async function toggleLockScheduleFirestore(
  weekId: string, 
  locked: boolean, 
  passcode: string
): Promise<boolean> {
  if (passcode !== "xxi2121") {
    throw new Error("Password salah. Silakan coba lagi. (Petunjuk: xxi2121)");
  }

  const colPath = "schedules";
  const docPath = `${colPath}/${weekId}`;
  try {
    const docRef = doc(db, colPath, weekId);
    await updateDoc(docRef, { locked: locked });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
    return false;
  }
}
