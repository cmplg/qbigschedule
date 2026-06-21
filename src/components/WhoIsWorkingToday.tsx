import React, { useState } from "react";
import { Users, X, HelpCircle, CheckCircle2, ChevronRight, Search, CalendarDays } from "lucide-react";
import { ScheduleRow } from "../types";
import { getShiftBadgeStyle } from "./ShiftSelectorModal";

interface WhoIsWorkingTodayProps {
  rows: ScheduleRow[];
  weekPeriod: string;
}

const INDO_DAYS = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];
const ENG_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export default function WhoIsWorkingToday({ rows, weekPeriod }: WhoIsWorkingTodayProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);

  // Auto-collapse after 5 seconds of visibility
  React.useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isExpanded) {
      timer = setTimeout(() => {
        setIsExpanded(false);
      }, 5000);
    }
    return () => clearTimeout(timer);
  }, [isExpanded]);
  
  // Calculate today's index (0 = Monday, 6 = Sunday)
  const getTodayIndex = () => {
    const day = new Date().getDay(); // 0 is Sunday, 1 is Monday...
    return (day + 6) % 7;
  };

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(getTodayIndex());
  const [searchQuery, setSearchQuery] = useState("");
  const [filterActiveOnly, setFilterActiveOnly] = useState(true);

  const selectedDayName = INDO_DAYS[selectedDayIndex];

  // Group individuals by team/division for the selected day
  const getStaffForDay = () => {
    const list: { name: string; division: string; team: string; shift: string }[] = [];
    
    rows.forEach(row => {
      const shift = row.days[selectedDayIndex] || "";
      list.push({
        name: row.name,
        division: row.division,
        team: row.team,
        shift: shift
      });
    });

    // Filter based on search query
    let filtered = list;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(item => 
        item.name.toLowerCase().includes(q) || 
        item.division.toLowerCase().includes(q) ||
        item.shift.toLowerCase().includes(q)
      );
    }

    // Filter active (non-empty & not OFF)
    if (filterActiveOnly) {
      filtered = filtered.filter(item => item.shift && item.shift.toUpperCase() !== "OFF" && item.shift.toUpperCase() !== "HOLIDAY");
    }

    return filtered;
  };

  const staffList = getStaffForDay();

  // Highlight today's indicator
  const todayRealIndex = getTodayIndex();

  return (
    <>
      {/* FLOATING ACTION TRIGGER BUTTON */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-40 select-none">
          <button
            onClick={() => setIsOpen(true)}
            onMouseEnter={() => setIsExpanded(true)}
            className={`flex items-center bg-indigo-900 text-white hover:bg-indigo-950 border border-indigo-950 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-500 ease-in-out transform hover:scale-[1.03] active:scale-[0.98] font-black text-xs tracking-wide cursor-pointer overflow-hidden ${
              isExpanded ? "px-4.5 py-3.5 max-w-[280px] gap-2" : "p-3.5 max-w-[48px] gap-0"
            }`}
            title="Siapa Masuk Hari Ini?"
          >
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <Users size={15} className="text-pink-300" />
            </div>
            <span
              className={`transition-all duration-500 ease-in-out whitespace-nowrap block ${
                isExpanded ? "opacity-100 max-w-[200px] translate-x-0" : "opacity-0 max-w-0 -translate-x-2 pointer-events-none"
              }`}
            >
              Siapa Masuk Hari Ini?
            </span>
          </button>
        </div>
      )}

      {/* FLOATING RETRACTABLE PANEL DRAWER */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-22 sm:right-5 z-50 w-auto sm:w-[380px] bg-white rounded-2xl sm:rounded-3xl shadow-2xl border-2 border-indigo-950 overflow-hidden transform transition-all animate-slide-up select-none max-h-[72vh] sm:max-h-[82vh] flex flex-col">
          {/* Drawer Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 border-b border-indigo-950 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <div className="p-1 px-1.5 bg-white/10 text-pink-300 rounded-lg border border-white/10 shadow-3xs">
                <Users size={14} />
              </div>
              <div>
                <h3 className="font-extrabold text-white text-[11px] tracking-wider uppercase">On-Duty Hari Ini</h3>
                <p className="text-[9px] text-pink-200 font-bold uppercase mt-0.5 tracking-wider font-mono">
                  {weekPeriod}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition border border-transparent"
            >
              <X size={14} />
            </button>
          </div>

          {/* Quick Info Bar */}
          <div className="px-4 py-1.5 bg-indigo-50/40 border-b border-indigo-100 flex items-center justify-between text-[9px] text-indigo-950/70 font-bold">
            <span className="flex items-center gap-1">
              <CheckCircle2 size={10} className="text-emerald-600" />
              <span>Hari terpilih: <span className="text-indigo-900 font-extrabold">{selectedDayName}</span></span>
            </span>
            {selectedDayIndex === todayRealIndex && (
              <span className="px-1.5 py-0.5 bg-emerald-600 text-white rounded-md scale-90 font-black uppercase text-[8px] animate-pulse">
                Hari Ini
              </span>
            )}
          </div>

          {/* Interactive Day Tabs Selection */}
          <div className="px-3 py-1.5 bg-slate-50 border-b border-indigo-50 overflow-x-auto flex gap-1 scrollbar-thin select-none">
            {INDO_DAYS.map((dayName, idx) => {
              const isSelected = selectedDayIndex === idx;
              const isActualToday = todayRealIndex === idx;

              return (
                <button
                  key={dayName}
                  onClick={() => setSelectedDayIndex(idx)}
                  className={`px-2 py-0.5 text-[9px] font-extrabold rounded-lg tracking-wider transition shrink-0 uppercase flex items-center gap-0.5 cursor-pointer ${
                    isSelected
                      ? "bg-indigo-900 text-white shadow-3xs"
                      : "bg-white text-stone-600 hover:bg-indigo-50/50 border border-slate-200/80"
                  }`}
                >
                  <span>{ENG_DAYS[idx]}</span>
                  {isActualToday && (
                    <span className={`h-1 w-1 rounded-full ${isSelected ? "bg-white" : "bg-emerald-500"}`}></span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search and Filters */}
          <div className="p-2.5 bg-white border-b border-indigo-50 flex flex-col gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" size={12} />
              <input
                type="text"
                placeholder="Cari nama, shift, atau divisi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-7 pr-3 py-1.5 rounded-lg border border-slate-200 text-[10px] text-stone-850 hover:border-indigo-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-300 font-bold uppercase placeholder:normal-case placeholder:font-medium"
              />
            </div>
            {/* Active Only Filter Switch */}
            <button
              onClick={() => setFilterActiveOnly(!filterActiveOnly)}
              className={`w-full py-1 border rounded-lg text-[9px] font-black tracking-wider uppercase transition flex items-center justify-center gap-1 cursor-pointer ${
                filterActiveOnly
                  ? "bg-indigo-50 border-indigo-200 text-indigo-900"
                  : "bg-stone-50 border-stone-200 text-stone-500"
              }`}
            >
              <span>{filterActiveOnly ? "Masuk Saja" : "Lihat Semua (Termasuk OFF)"}</span>
            </button>
          </div>

          {/* Main List Area (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/50">
            {staffList.length === 0 ? (
              <div className="text-center py-6 space-y-1.5">
                <HelpCircle size={24} className="mx-auto text-indigo-300 animate-bounce" />
                <p className="text-indigo-950 text-[11px] font-bold font-sans">
                  Tidak ada petugas on-duty.
                </p>
                <p className="text-[9px] text-stone-400">
                  {filterActiveOnly
                    ? "Coba non-aktifkan filter 'Masuk Saja'."
                    : "Tidak ada data schedule."}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {staffList.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 bg-white rounded-lg border border-indigo-50 shadow-3xs hover:border-indigo-150 transition group"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="h-6.5 w-6.5 rounded-md bg-indigo-50/70 flex items-center justify-center font-bold text-indigo-900 border border-indigo-100 shrink-0 text-[9px] group-hover:scale-105 transition-transform">
                        {item.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-stone-850 text-[10.5px] truncate uppercase tracking-wide">
                          {item.name}
                        </p>
                        <p className="text-[8.5px] text-stone-400 font-bold uppercase truncate tracking-wider">
                          {item.division} {item.team ? `• ${item.team.replace(" TEAM", "")}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[8.5px] font-extrabold text-center tracking-wider max-w-[100px] uppercase shadow-3xs ${getShiftBadgeStyle(
                          item.shift
                        )}`}
                      >
                        {item.shift || "BELUM DI-SET"}
                      </span>
                      <ChevronRight size={10} className="text-stone-300 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Drawer Footer summary */}
          <div className="px-4 py-2 bg-slate-100 border-t border-indigo-100 flex items-center justify-between text-[9px] text-slate-500 font-bold uppercase select-none">
            <span>Total: <strong className="text-indigo-900 font-black">{staffList.filter(s => s.shift && s.shift.toUpperCase() !== "OFF").length} Staf</strong></span>
            <span>Jadwal Kompak</span>
          </div>
        </div>
      )}
    </>
  );
}
