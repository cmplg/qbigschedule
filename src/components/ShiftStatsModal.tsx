import React, { useState, useMemo } from "react";
import { X, Search, BarChart3, Users, Calendar, AlertTriangle, ShieldCheck, Award } from "lucide-react";
import { ScheduleRow } from "../types";

interface ShiftStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rows: ScheduleRow[];
  weekPeriod: string;
}

interface StaffStat {
  id: string;
  name: string;
  team: string;
  division: string;
  totalWorkingDays: number;
  totalOffDays: number;
  shiftCounts: Record<string, number>;
}

export default function ShiftStatsModal({ isOpen, onClose, rows, weekPeriod }: ShiftStatsModalProps) {
  if (!isOpen) return null;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTeamFilter, setSelectedTeamFilter] = useState("ALL");

  // Extract unique teams from rows for filtering
  const teamsList = useMemo(() => {
    const teams = new Set<string>();
    rows.forEach((r) => {
      if (r.team) teams.add(r.team);
    });
    return ["ALL", ...Array.from(teams)];
  }, [rows]);

  // Compute shift statistics in real time
  const statsList = useMemo((): StaffStat[] => {
    return rows.map((row) => {
      let workingCount = 0;
      let offCount = 0;
      const counts: Record<string, number> = {};

      row.days.forEach((dayVal) => {
        const val = (dayVal || "").trim().toUpperCase();
        if (!val) {
          // If blank, count as not working/unset
          return;
        }

        counts[val] = (counts[val] || 0) + 1;

        if (val === "OFF" || val === "HOLIDAY" || val === "LIBUR") {
          offCount++;
        } else {
          workingCount++;
        }
      });

      return {
        id: row.id,
        name: row.name,
        team: row.team,
        division: row.division,
        totalWorkingDays: workingCount,
        totalOffDays: offCount,
        shiftCounts: counts,
      };
    });
  }, [rows]);

  // Apply filters and searches
  const filteredStats = useMemo(() => {
    return statsList.filter((stat) => {
      const matchSearch =
        stat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stat.division.toLowerCase().includes(searchQuery.toLowerCase());
      const matchTeam = selectedTeamFilter === "ALL" || stat.team === selectedTeamFilter;
      return matchSearch && matchTeam;
    });
  }, [statsList, searchQuery, selectedTeamFilter]);

  // Compute general aggregate metrics
  const aggregates = useMemo(() => {
    let totalEmployees = rows.length;
    let totalActiveShifts = 0;
    let totalOffs = 0;
    
    statsList.forEach((s) => {
      totalActiveShifts += s.totalWorkingDays;
      totalOffs += s.totalOffDays;
    });

    return { totalEmployees, totalActiveShifts, totalOffs };
  }, [statsList, rows]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs select-none animate-fade-in text-stone-750 text-xs">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-pink-100 overflow-hidden transform transition-all flex flex-col max-h-[85vh]">
        
        {/* Banner Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#800020] via-pink-900 to-rose-900 border-b border-pink-100 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl border border-white/15 shadow-3xs text-pink-300">
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-sm tracking-wider uppercase">Analisis & Statistik Shift Kerja</h3>
              <p className="text-[10px] text-pink-100 font-bold uppercase mt-0.5 tracking-wider font-mono">
                Periode: {weekPeriod}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-pink-100 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Overview Stats Bento Metric Row */}
        <div className="grid grid-cols-3 gap-3 p-4 bg-rose-50/30 border-b border-pink-100 shrink-0">
          <div className="bg-white p-3 rounded-2xl border border-pink-100/50 flex items-center gap-3 shadow-3xs">
            <div className="p-2 bg-pink-50 rounded-lg text-[#800020] shrink-0">
              <Users size={16} />
            </div>
            <div>
              <p className="text-[10px] text-stone-500 font-extrabold uppercase tracking-wide">Total Karyawan</p>
              <p className="text-sm font-black text-slate-800">{aggregates.totalEmployees} Orang</p>
            </div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-pink-100/50 flex items-center gap-3 shadow-3xs">
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-700 shrink-0">
              <ShieldCheck size={16} />
            </div>
            <div>
              <p className="text-[10px] text-stone-500 font-extrabold uppercase tracking-wide">Total Hari Tugas</p>
              <p className="text-sm font-black text-slate-800">{aggregates.totalActiveShifts} Shift</p>
            </div>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-pink-100/50 flex items-center gap-3 shadow-3xs">
            <div className="p-2 bg-amber-50 rounded-lg text-amber-700 shrink-0">
              <Calendar size={16} />
            </div>
            <div>
              <p className="text-[10px] text-stone-500 font-extrabold uppercase tracking-wide">Hari Off / Libur</p>
              <p className="text-sm font-black text-slate-800">{aggregates.totalOffs} Hari</p>
            </div>
          </div>
        </div>

        {/* Filters and Search Tools */}
        <div className="p-4 bg-white border-b border-pink-50 flex flex-col md:flex-row items-center gap-2.5 shrink-0">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-400" size={14} />
            <input
              type="text"
              placeholder="Cari nama karyawan atau divisi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-pink-100 rounded-xl text-stone-750 focus:outline-hidden focus:ring-1 focus:ring-pink-300 font-bold transition"
            />
          </div>
          
          <div className="flex items-center gap-1.5 w-full md:w-auto">
            <span className="text-[10px] font-extrabold text-stone-500 uppercase shrink-0">Tim:</span>
            <select
              value={selectedTeamFilter}
              onChange={(e) => setSelectedTeamFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 text-slate-800 border border-pink-150 rounded-xl font-bold focus:outline-hidden transition w-full md:w-[180px]"
            >
              {teamsList.map((t) => (
                <option key={t} value={t}>
                  {t === "ALL" ? "Semua Tim / Divisi" : t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Details Table */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
          {filteredStats.length === 0 ? (
            <div className="py-12 text-center text-stone-400 space-y-1">
              <p className="font-extrabold text-sm text-stone-500">Karyawan tidak ditemukan</p>
              <p className="text-[11px]">Coba ubah filter atau kata kunci pencarian Anda.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-pink-100 shadow-3xs overflow-hidden">
              <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 text-stone-600 font-extrabold border-b border-pink-100 select-none text-[10px]">
                    <th className="px-4 py-3 w-[180px]">NAMA KARYAWAN</th>
                    <th className="px-3 py-3 w-[120px]">TIM & DIVISI</th>
                    <th className="px-3 py-3 w-[80px] text-center">TUGAS (HARI)</th>
                    <th className="px-3 py-3 w-[80px] text-center">OFF (HARI)</th>
                    <th className="px-4 py-3">BREAKDOWN PRESET SHIFT</th>
                    <th className="px-3 py-3 w-[90px] text-center">STATUS ADIL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50">
                  {filteredStats.map((stat) => {
                    // Quick check for scheduling fairness logic
                    // An ideal work week in retail is roughly 5 or 6 working days (1 or 2 offs)
                    const isOverworked = stat.totalWorkingDays >= 6;
                    const isUnderworked = stat.totalWorkingDays <= 4 && stat.totalWorkingDays > 0;
                    const hasNoOffDays = stat.totalWorkingDays === 7;

                    return (
                      <tr key={stat.id} className="hover:bg-pink-50/20 transition-colors text-[11px] font-medium text-slate-800">
                        <td className="px-4 py-3 font-bold">
                          {stat.name}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-black text-[#800020] text-[9px] uppercase tracking-wider">{stat.team}</p>
                          <p className="text-[10px] text-stone-500 font-bold mt-0.5">{stat.division}</p>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className="px-2 py-1 bg-sky-50 text-sky-800 rounded-lg font-black">{stat.totalWorkingDays} Hari</span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={`px-2 py-1 rounded-lg font-black ${stat.totalOffDays === 0 ? "bg-rose-50 text-rose-800 border border-rose-100" : "bg-emerald-50 text-emerald-800"}`}>
                            {stat.totalOffDays} Hari
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(stat.shiftCounts).map(([shiftKey, count]) => (
                              <span key={shiftKey} className="px-1.5 py-0.5 bg-slate-100 text-stone-700 font-bold rounded text-[10px] flex items-center gap-1 border border-slate-200">
                                <span className="font-extrabold text-pink-600">{shiftKey}:</span>
                                <span>{count}x</span>
                              </span>
                            ))}
                            {Object.keys(stat.shiftCounts).length === 0 && (
                              <span className="text-stone-400 italic text-[10px]">Belum diatur</span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center" data-html2canvas-ignore="true">
                          {hasNoOffDays ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-100 text-rose-800 font-black rounded-lg text-[9px] animate-pulse">
                              <AlertTriangle size={9} /> No Off!
                            </span>
                          ) : isOverworked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-800 font-black rounded-lg text-[9px]">
                              Padat (6 Hari)
                            </span>
                          ) : isUnderworked ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-800 font-black rounded-lg text-[9px]">
                              Senggang
                            </span>
                          ) : stat.totalWorkingDays === 0 ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-stone-100 text-stone-500 font-bold rounded-lg text-[9px]">
                              Kosong
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-100 text-emerald-800 font-black rounded-lg text-[9px]">
                              Sesuai Roster
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer info box */}
        <div className="px-6 py-3 border-t border-pink-50 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-stone-400 font-bold text-[10px]">
            <Award size={13} className="text-[#800020]" />
            <span>Membantu supervisor memastikan pembagian shift kerja yang merata & adil.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-[11px] font-bold rounded-xl transition cursor-pointer shadow-3xs"
          >
            Tutup Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
