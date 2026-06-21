import React, { useState } from "react";
import { PantryDay, ScheduleRow } from "../types";
import { Trash, Plus, Check, Sparkles, AlertCircle, Info, RefreshCw } from "lucide-react";

interface PantryScheduleProps {
  pantry: PantryDay[];
  locked: boolean;
  onUpdatePantry: (updatedPantry: PantryDay[]) => void;
  rows: ScheduleRow[];
}

// Indonesian female names keywords / endings
const isProbablyFemale = (name: string): boolean => {
  const n = name.toUpperCase();
  const femaleKeywords = [
    "WINDA", "WINDY", "INDAH", "RISMA", "SYAFIRA", "ADELA", "EGISTINA", "PUTRI", "SITI", "AYU", "DEWI", "FITRI", "SARI", "ANISA", "ANNISA", "RINA", "LIA", "NOVI", "TRI", "SRI", "WULAN", "DIAN", "KARTIKA", "MEGA", "SULASTRI", "LESTARI", "RAHMA", "DESI", "CANTIKA", "BELLA", "NAILA"
  ];
  if (femaleKeywords.some(kw => n.includes(kw))) {
    return true;
  }
  if (n.endsWith("WATI") || n.endsWith("SARI") || n.endsWith("NINGSIH") || n.endsWith("ASTUTI") || n.endsWith("LESTARI") || n.endsWith("IA") || n.endsWith("NI")) {
    return true;
  }
  return false;
};

export default function PantrySchedule({ pantry, locked, onUpdatePantry, rows }: PantryScheduleProps) {
  const [activeInputDay, setActiveInputDay] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [showHelperTooltip, setShowHelperTooltip] = useState(false);

  const handleAddAssignee = (dayName: string) => {
    if (!newName.trim()) return;
    const updated = pantry.map((p) => {
      if (p.day === dayName) {
        if (p.assignees.includes(newName.trim().toUpperCase())) return p;
        return {
          ...p,
          assignees: [...p.assignees, newName.trim().toUpperCase()]
        };
      }
      return p;
    });
    onUpdatePantry(updated);
    setNewName("");
    setActiveInputDay(null);
  };

  const handleRemoveAssignee = (dayName: string, nameToRemove: string) => {
    const updated = pantry.map((p) => {
      if (p.day === dayName) {
        return {
          ...p,
          assignees: p.assignees.filter((name) => name !== nameToRemove)
        };
      }
      return p;
    });
    onUpdatePantry(updated);
  };

  // Automatic Pantry Scheduling Engine
  const handleAutoGenerate = () => {
    if (locked) return;

    // Track how many times each staff has been assigned across the entire week to distribute weight evenly
    const assignmentTracker: Record<string, number> = {};
    rows.forEach((r) => {
      assignmentTracker[r.name.toUpperCase()] = 0;
    });

    const daysMap = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];

    const updatedPantry = pantry.map((dayObj, dayIdx) => {
      const dayName = dayObj.day.toUpperCase();
      // Target count: 2 for Monday/Tuesday (idx 0, 1), 3 for Wednesday to Sunday
      const targetCount = (dayIdx === 0 || dayIdx === 1) ? 2 : 3;

      // Find all eligible staff on this day
      const eligibleCandidates: { row: ScheduleRow; weight: number; isFemale: boolean }[] = [];

      rows.forEach((row) => {
        // Skip Manager (Managers don't usually do pantry cleaner duty)
        if (row.team === "MANAGER") return;

        const shiftVal = (row.days[dayIdx] || "").trim().toUpperCase();

        // 1. Karyawan tidak sedang OFF/LIBUR/HOLIDAY/CUTI
        const isOff = !shiftVal || ["OFF", "LIBUR", "HOLIDAY", "CUTI"].includes(shiftVal);
        if (isOff) return;

        // Check if cleaner team
        const isCleaner = row.team === "CLEANER TEAM" || (row.division || "").toUpperCase().includes("CLEANER");

        // 2. Karyawan cleaner hanya jam masuk di atas 14:00 (14:00 - 22:00, 15:00 - 23:00, SIANG)
        if (isCleaner) {
          const isAbove14 = shiftVal === "14:00 - 22:00" || shiftVal === "15:00 - 23:00" || shiftVal.includes("14:") || shiftVal.includes("15:") || shiftVal.includes("SIANG");
          if (!isAbove14) return;
        } else {
          // Non-cleaners: hanya PIKET, MIDLE, HP3
          const isPiket = shiftVal.includes("PIKET");
          const isMidle = shiftVal.includes("MIDLE") || shiftVal.includes("MIDDLE") || shiftVal === "14:00 - 22:00" || shiftVal === "08:00 - 16:00";
          const isHp3 = shiftVal.includes("HP3") || shiftVal.includes("HP -3") || shiftVal.includes("HP3") || shiftVal.includes("-3");

          const isAllowedShift = isPiket || isMidle || isHp3;
          if (!isAllowedShift) return;

          // 4. Jika dalam 1 divisi ada yang libur dan jumlah divisi nya hanya 2 orang, karyawan MIDLE tidak dianjurkan.
          if (isMidle) {
            const rawDiv = row.division || "";
            const divisionKey = rawDiv.toUpperCase().trim();
            const sameDivRows = rows.filter(r => (r.division || "").toUpperCase().trim() === divisionKey);
            if (sameDivRows.length === 2) {
              const otherMember = sameDivRows.find(r => r.id !== row.id);
              if (otherMember) {
                const otherShiftVal = (otherMember.days[dayIdx] || "").trim().toUpperCase();
                const otherIsOff = !otherShiftVal || ["OFF", "LIBUR", "HOLIDAY", "CUTI"].includes(otherShiftVal);
                if (otherIsOff) {
                  // Skip this candidate because middle shift not recommended here
                  return;
                }
              }
            }
          }
        }

        // 5. Setiap karyawan hanya boleh piket maksimal 1 kali dalam seminggu
        if ((assignmentTracker[row.name.toUpperCase()] || 0) >= 1) return;

        // Guess gender (honor formal row.gender first, fallback to guessing)
        const isFemale = row.gender ? (row.gender === "FEMALE") : isProbablyFemale(row.name);

        // Add to candidates with a random weight to ensure rotation & avoid deterministic picking
        eligibleCandidates.push({
          row,
          weight: Math.random(),
          isFemale
        });
      });

      // Sort based on current total assignments first (to distribute work fairly), then secondary random weight
      const getSortedCandidates = () => {
        return [...eligibleCandidates].sort((a, b) => {
          const countA = assignmentTracker[a.row.name.toUpperCase()] || 0;
          const countB = assignmentTracker[b.row.name.toUpperCase()] || 0;
          if (countA !== countB) return countA - countB;
          return a.weight - b.weight;
        });
      };

      let selectedList: typeof eligibleCandidates = [];
      const candidatesSorted = getSortedCandidates();

      // Pick top up to targetCount
      selectedList = candidatesSorted.slice(0, Math.min(targetCount, candidatesSorted.length));

      // 3. Kalau bisa, tidak semuanya perempuan.
      // If we picked the target size, and all selected are female, and we have an unselected male candidate, replace one female.
      if (selectedList.length >= 2 && selectedList.every(c => c.isFemale)) {
        const remainingCandidates = candidatesSorted.slice(selectedList.length);
        const firstMaleCandidate = remainingCandidates.find(c => !c.isFemale);
        if (firstMaleCandidate) {
          // Swap the last picked female with this male
          selectedList[selectedList.length - 1] = firstMaleCandidate;
        }
      }

      // Record names
      const resultNames: string[] = [];
      selectedList.forEach((c) => {
        const nameUpper = c.row.name.toUpperCase();
        resultNames.push(nameUpper);
        // Increment their assignment counter so subsequent days prioritize others
        assignmentTracker[nameUpper] = (assignmentTracker[nameUpper] || 0) + 1;
      });

      return {
        ...dayObj,
        assignees: resultNames
      };
    });

    onUpdatePantry(updatedPantry);
  };

  return (
    <div className="w-full bg-white/85 backdrop-blur-md rounded-2xl border border-pink-100 shadow-sm p-4 space-y-3">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-pink-100 pb-2.5 gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <h3 className="font-extrabold text-slate-700 text-xs tracking-wider uppercase font-sans">
              DAFTAR TUGAS PANTRY CLEANING
            </h3>
            <button
              type="button"
              onClick={() => setShowHelperTooltip(!showHelperTooltip)}
              className="text-slate-400 hover:text-pink-600 transition"
              title="Lihat Syarat Piket Otomatis"
              data-html2canvas-ignore="true"
            >
              <Info size={13} />
            </button>
          </div>
          <p className="text-[10px] text-slate-500">
            Pembagian petugas kebersihan pantry harian (Senin - Minggu)
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5" data-html2canvas-ignore="true">
          {!locked && (
            <button
              type="button"
              onClick={handleAutoGenerate}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-pink-600 to-[#800020] hover:from-[#800020] hover:to-[#500010] text-white rounded-xl text-[10px] font-extrabold shadow-sm hover:shadow transition duration-150 cursor-pointer select-none"
              title="Generate Jadwal Piket Otomatis Sesuai Aturan"
            >
              <Sparkles size={11} className="shrink-0 animate-bounce" />
              <span>Piket Otomatis</span>
            </button>
          )}
          <div className="px-2 py-1 bg-rose-50 text-rose-800 rounded-lg text-[9px] font-black border border-rose-100 uppercase select-none">
            PANTRY DUTY
          </div>
        </div>
      </div>

      {/* Rules Information Alert Box */}
      {showHelperTooltip && (
        <div className="p-3 bg-pink-50/40 rounded-xl border border-pink-100/60 text-[10px] text-stone-700 space-y-1 md:space-y-1.5 animate-slide-down" data-html2canvas-ignore="true">
          <div className="flex items-center gap-1.5 font-extrabold text-[#800020] uppercase font-sans tracking-wide">
            <AlertCircle size={12} />
            <span>Kriteria Penunjukkan Piket Pantry Otomatis</span>
          </div>
          <ul className="list-decimal list-inside space-y-0.5 pl-1 font-medium leading-normal text-stone-600">
            <li>Karyawan sedang bekerja (tidak libur/OFF/Cuti).</li>
            <li>Hanya karyawan dengan shift masuk <span className="font-bold text-slate-800">PIKET, MIDLE, atau HP3</span>. Untuk tim <span className="font-bold text-slate-800">CLEANER</span> khusus shift di atas jam 14:00 (Siang/14:00-22:00/15:00-23:00).</li>
            <li>Senin &amp; Selasa ditugaskan <span className="font-bold text-slate-800">2 orang</span>, hari lainnya ditugaskan <span className="font-bold text-slate-800">3 orang</span>.</li>
            <li>Mengutamakan keseimbangan gender (diupayakan tidak semuanya perempuan dalam satu hari).</li>
            <li>Jika satu divisi hanya terdiri dari <span className="font-bold text-slate-800">2 orang</span> (seperti Security) dan salah satunya libur, maka staf yang bekerja shift <span className="font-bold text-slate-800">MIDLE</span> tidak akan ditugaskan piket pantry.</li>
            <li><span className="font-bold text-[#800020] underline">Setiap karyawan hanya boleh piket maksimal 1 kali dalam seminggu</span>.</li>
            <li>Menghitung frekuensi mingguan secara adil agar beban piket dapat terbagi merata ke seluruh staf.</li>
          </ul>
        </div>
      )}

      {/* Grid of Days */}
      <div id="pantry-days-grid" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {pantry.map((p) => {
          const isAdding = activeInputDay === p.day;

          return (
            <div
              key={p.day}
              className="bg-[#fdfbfc] rounded-xl border border-pink-50 p-2.5 flex flex-col justify-between hover:shadow-3xs transition duration-150"
            >
              {/* Day Header */}
              <div>
                <div className="text-[10px] font-extrabold tracking-wider text-pink-600 uppercase border-b border-pink-100 pb-1 mb-2">
                  {p.day}
                </div>

                {/* Assignees List */}
                <div className="space-y-1 min-h-[50px]">
                  {p.assignees.length === 0 ? (
                    <div className="text-[9px] italic text-stone-400 py-1">
                      Belum ada petugas
                    </div>
                  ) : (
                    p.assignees.map((name, idx) => (
                      <div
                        key={idx}
                        className="group flex items-center justify-between bg-white px-2 py-1 rounded-lg border border-pink-50/60 shadow-3xs text-[10px] text-stone-700 font-bold uppercase hover:border-pink-200 transition"
                      >
                        <span className="truncate">{name}</span>
                        {!locked && (
                          <button
                            type="button"
                            data-html2canvas-ignore="true"
                            onClick={() => handleRemoveAssignee(p.day, name)}
                            className="p-0.5 text-stone-400 hover:text-rose-600 rounded-sm hover:bg-rose-50 transition opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title={`Hapus ${name}`}
                          >
                            <Trash size={10} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Add form footer if unlocked */}
              {!locked && (
                <div data-html2canvas-ignore="true" className="mt-2 pt-1.5 border-t border-pink-50">
                  {isAdding ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        placeholder="Nama..."
                        value={newName}
                        autoFocus
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddAssignee(p.day);
                          if (e.key === "Escape") {
                            setActiveInputDay(null);
                            setNewName("");
                          }
                        }}
                        className="w-full px-1.5 py-0.5 text-[10px] rounded border border-pink-100 bg-white text-stone-850 uppercase focus:outline-hidden focus:ring-1 focus:ring-pink-300"
                      />
                      <button
                        onClick={() => handleAddAssignee(p.day)}
                        className="p-1 bg-pink-600 text-white rounded hover:bg-pink-700 transition"
                      >
                        <Check size={10} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setActiveInputDay(p.day)}
                      className="w-full flex items-center justify-center gap-1 py-0.5 rounded border border-dashed border-pink-200/60 text-pink-500 hover:bg-pink-50 hover:text-pink-600 hover:border-pink-300 transition text-[9px] font-bold"
                    >
                      <Plus size={9} />
                      <span>Tambah</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
