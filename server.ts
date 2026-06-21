import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { ScheduleData } from "./src/types.js"; // Use TS-compatible imports (or plain types since it's compiled)

const app = express();
const PORT = 3000;

// Set up ESM helpers for path resolution
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middlewares
app.use(express.json());

// Path to persist schedule database
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "schedule.json");

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Pre-populated default dataset strictly matching the user's uploaded image
const defaultSchedule: ScheduleData = {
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
function formatIndonesianPeriod(mondayStr: string): string {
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
const INDONESIAN_HOLIDAYS_2026: Record<string, string> = {
  "2026-01-01": "Tahun Baru Masehi",
  "2526-01-18": "Isra Mi'raj",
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
function getHolidaysForWeek(weekId: string): { holidays: boolean[]; holidayNames: string[] } {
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

// Find week files in DB
function getWeekFilePath(weekId: string): string {
  return path.join(DATA_DIR, `schedule_${weekId}.json`);
}

// Helper to find the latest saved week's member list (or we fall back to default)
function findClosestPreviousWeekTemplate(): ScheduleData {
  try {
    const files = fs.readdirSync(DATA_DIR)
      .filter(f => f.startsWith("schedule_") && f.endsWith(".json"))
      .sort((a, b) => b.localeCompare(a)); // Descending order to get newest first

    if (files.length > 0) {
      const content = fs.readFileSync(path.join(DATA_DIR, files[0]), "utf-8");
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.rows)) {
        return parsed as ScheduleData;
      }
    }
  } catch (error) {
    console.error("Error reading templates:", error);
  }
  return defaultSchedule;
}

// Read database schedule for specific weekId
function readScheduleForWeek(weekId: string): ScheduleData {
  const file = getWeekFilePath(weekId);
  try {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, "utf-8");
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.rows)) {
        // Enforce holidays update according to official calendar
        const holidayMetadata = getHolidaysForWeek(weekId);
        parsed.holidays = holidayMetadata.holidays;
        parsed.holidayNames = holidayMetadata.holidayNames;
        return parsed as ScheduleData;
      }
    }
  } catch (error) {
    console.error(`Error reading database for week ${weekId}:`, error);
  }

  // File does not exist -> Create brand new week roster
  // We'll clone names, divisions, and teams, but clear their days
  const template = findClosestPreviousWeekTemplate();
  const clearedRows = template.rows.map(row => ({
    ...row,
    days: ["", "", "", "", "", "", ""] // Reset shift cells to clean empty state!
  }));

  const holidayMetadata = getHolidaysForWeek(weekId);

  const newWeekData: ScheduleData = {
    weekId,
    period: formatIndonesianPeriod(weekId),
    locked: false, // Start unlocked for edits
    note: template.note || "Bagus 1, Bagus Semuaa.",
    rows: clearedRows,
    pantry: template.pantry || defaultSchedule.pantry,
    holidays: holidayMetadata.holidays,
    holidayNames: holidayMetadata.holidayNames
  };

  saveScheduleForWeek(weekId, newWeekData);
  return newWeekData;
}

// Save database file for specific weekId
function saveScheduleForWeek(weekId: string, data: ScheduleData) {
  const file = getWeekFilePath(weekId);
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error(`Error saving database for week ${weekId}:`, error);
  }
}

// API Routes

// Get List of Saved Weeks + nearby surrounding weeks for prompt dropdown
app.get("/api/schedule/weeks", (req, res) => {
  // Read actual saved files in directory
  let savedWeeks: string[] = [];
  try {
    const files = fs.readdirSync(DATA_DIR);
    files.forEach(f => {
      const match = f.match(/^schedule_(\d{4}-\d{2}-\d{2})\.json$/);
      if (match) {
        savedWeeks.push(match[1]);
      }
    });
  } catch (_) {}

  // Standard preset starting week matching user's exact uploaded image
  const defaultWeek = "2026-06-15";
  if (!savedWeeks.includes(defaultWeek)) {
    savedWeeks.push(defaultWeek);
  }

  // Sort and remove duplicates
  savedWeeks = Array.from(new Set(savedWeeks)).sort();

  // Map to beautiful label results
  const items = savedWeeks.map(wId => ({
    weekId: wId,
    period: formatIndonesianPeriod(wId)
  }));

  res.json({ weeks: items });
});

// Get current or selected week's schedule
app.get("/api/schedule", (req, res) => {
  const queryWeek = req.query.week ? String(req.query.week) : "2026-06-15";
  const data = readScheduleForWeek(queryWeek);
  res.json(data);
});

// Update schedule (Blocked entirely if locked unless admin password is correct)
app.post("/api/schedule", (req, res) => {
  const { weekId, rows, pantry, note, password, period } = req.body;
  const targetWeekId = weekId || "2026-06-15";

  const current = readScheduleForWeek(targetWeekId);

  // If currently locked and password is not "xxi2121", forbid any edits at all
  if (current.locked && password !== "xxi2121") {
    return res.status(403).json({
      error: "Jadwal telah terkunci oleh admin. Silahkan masukkan password yang tepat 'xxi2121' untuk mengedit."
    });
  }

  if (!Array.isArray(rows)) {
    return res.status(400).json({ error: "Data rows tidak valid." });
  }

  const holidayMetadata = getHolidaysForWeek(targetWeekId);

  const updatedData: ScheduleData = {
    weekId: targetWeekId,
    period: period || current.period,
    locked: current.locked, // lock state updated via lock endpoint
    note: note !== undefined ? note : current.note,
    rows: rows,
    pantry: Array.isArray(pantry) ? pantry : current.pantry,
    holidays: holidayMetadata.holidays,
    holidayNames: holidayMetadata.holidayNames
  };

  saveScheduleForWeek(targetWeekId, updatedData);
  res.json({ message: "Jadwal berhasil diperbarui!", data: updatedData });
});

// Lock/Unlock specific week utilizing password
app.post("/api/schedule/lock", (req, res) => {
  const { password, locked, weekId } = req.body;
  const targetWeekId = weekId || "2026-06-15";

  if (password !== "xxi2121") {
    return res.status(401).json({
      error: "Password salah. Silakan coba lagi. (Petunjuk: xxi2121)"
    });
  }

  const current = readScheduleForWeek(targetWeekId);
  current.locked = !!locked;
  saveScheduleForWeek(targetWeekId, current);

  res.json({
    message: locked ? "Jadwal berhasil dikunci!" : "Jadwal berhasil dibuka untuk umum!",
    data: current
  });
});

// Integrate Vite middleware in development or serve static build files in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html for all single page app routes
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
