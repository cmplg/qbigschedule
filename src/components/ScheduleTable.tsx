import React from "react";
import { ScheduleRow } from "../types";
import { Trash2, Plus, CornerDownRight, CalendarDays, KeyRound, Edit2, AlertTriangle, ChevronDown, ChevronUp, Bell, Info, Venus, Mars } from "lucide-react";
import { getShiftBadgeStyle } from "./ShiftSelectorModal";

interface ScheduleTableProps {
  rows: ScheduleRow[];
  locked: boolean;
  weekId: string;
  holidays?: boolean[];
  holidayNames?: string[];
  onCellClick: (rowId: string, dayIndex: number) => void;
  onDeleteRow: (rowId: string) => void;
  onAddRowClick: () => void;
  onEditRowClick?: (row: ScheduleRow) => void;
}

const renderGenderIcon = (row: ScheduleRow) => {
  const femaleKeywords = [
    "WINDA", "WINDY", "INDAH", "RISMA", "SYAFIRA", "ADELA", "EGISTINA", "PUTRI", "SITI", "AYU", "DEWI", "FITRI", "SARI", "ANISA", "ANNISA", "RINA", "LIA", "NOVI", "TRI", "SRI", "WULAN", "DIAN", "KARTIKA", "MEGA", "SULASTRI", "LESTARI", "RAHMA", "DESI", "CANTIKA", "BELLA", "NAILA", "PUJI", "LESTARI"
  ];
  const isFemale = row.gender 
    ? row.gender === "FEMALE" 
    : (
        femaleKeywords.some(kw => row.name.toUpperCase().includes(kw)) ||
        row.name.toUpperCase().endsWith("WATI") ||
        row.name.toUpperCase().endsWith("SARI") ||
        row.name.toUpperCase().endsWith("NINGSIH") ||
        row.name.toUpperCase().endsWith("ASTUTI") ||
        row.name.toUpperCase().endsWith("LESTARI") ||
        row.name.toUpperCase().endsWith("IA") ||
        row.name.toUpperCase().endsWith("NI")
      );

  if (isFemale) {
    return (
      <Venus 
        size={13} 
        className="text-pink-500 shrink-0 bg-pink-50 rounded-md p-0.5 border border-pink-200/50" 
        title="Gender: Perempuan" 
      />
    );
  } else {
    return (
      <Mars 
        size={13} 
        className="text-blue-500 shrink-0 bg-blue-50 rounded-md p-0.5 border border-blue-200/50" 
        title="Gender: Laki-laki" 
      />
    );
  }
};

const TEAMS_ORDER = [
  "CASHIER TEAM",
  "MIXIO & COMMIES TEAM",
  "GUIDE TEAM",
  "TECHNICAL TEAM",
  "CR TEAM",
  "CLEANER TEAM"
];

// Helper to map color borders/text specifically for teams with soft pastel vibes
const getTeamHeaderStyle = (teamName: string) => {
  const name = teamName.toUpperCase();
  if (name.includes("MANAGER")) {
    return "bg-[#fefce8] text-yellow-900 border-yellow-200/60";
  }
  if (name.includes("CASHIER")) {
    return "bg-[#fff1f2] text-rose-900 border-rose-200/50";
  }
  if (name.includes("MIXIO")) {
    return "bg-[#fff7ed] text-orange-950 border-orange-200/50";
  }
  if (name.includes("GUIDE")) {
    return "bg-[#f0fdf4] text-emerald-950 border-emerald-200/50";
  }
  if (name.includes("TECHNICAL")) {
    return "bg-[#f0fdfa] text-teal-950 border-teal-200/50";
  }
  if (name.includes("CR")) {
    return "bg-[#f5f3ff] text-indigo-950 border-indigo-200/50";
  }
  if (name.includes("CLEANER")) {
    return "bg-[#fafaf9] text-stone-800 border-stone-200/50";
  }
  return "bg-slate-50 text-slate-700 border-slate-200";
};

export default function ScheduleTable({
  rows,
  locked,
  weekId,
  holidays = [false, false, false, false, false, false, false],
  holidayNames = ["", "", "", "", "", "", ""],
  onCellClick,
  onDeleteRow,
  onAddRowClick,
  onEditRowClick
}: ScheduleTableProps) {
  const [isWarningsExpanded, setIsWarningsExpanded] = React.useState(false);

  // Compute live logic warnings if two or more people in the same division have same schedule on same day
  const warningsList = React.useMemo(() => {
    const list: {
      id: string;
      dayIndex: number;
      dayName: string;
      division: string;
      value: string;
      names: string[];
      isOff: boolean;
    }[] = [];

    const daysInd = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];

    // Group rows by division (normalized)
    const divisionGroups: Record<string, ScheduleRow[]> = {};
    rows.forEach((row) => {
      const rawDiv = row.division || "";
      const divName = rawDiv.trim();
      if (!divName) return; // Ignore if empty division

      // Group together if same spelling
      const key = divName.toUpperCase();
      if (!divisionGroups[key]) {
        divisionGroups[key] = [];
      }
      divisionGroups[key].push(row);
    });

    // Check conflict in each group
    Object.entries(divisionGroups).forEach(([divNameKey, divRows]) => {
      if (divRows.length < 2) return;

      const displayDivName = divRows[0].division; // grab original casing

      // Check each day 0 to 6
      for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
        const valueGroups: Record<string, string[]> = {};

        divRows.forEach((row) => {
          const shiftVal = (row.days[dayIdx] || "").trim().toUpperCase();
          if (!shiftVal) return; // skip unset/empty fields

          if (!valueGroups[shiftVal]) {
            valueGroups[shiftVal] = [];
          }
          valueGroups[shiftVal].push(row.name);
        });

        // Find duplicates
        Object.entries(valueGroups).forEach(([shiftVal, names]) => {
          if (names.length >= 2) {
            const isOff = ["OFF", "LIBUR", "HOLIDAY", "CUTI"].includes(shiftVal);
            list.push({
              id: `${divNameKey}-${dayIdx}-${shiftVal}`,
              dayIndex: dayIdx,
              dayName: daysInd[dayIdx] || `Hari #${dayIdx + 1}`,
              division: displayDivName,
              value: shiftVal,
              names,
              isOff
            });
          }
        });
      }
    });

    return list;
  }, [rows]);

  // Group rows by team
  const managerRow = rows.find((r) => r.team === "MANAGER");
  const groupedRows: Record<string, ScheduleRow[]> = {};

  TEAMS_ORDER.forEach((team) => {
    groupedRows[team] = rows.filter((r) => r.team === team);
  });

  // Check if there are unclassified rows
  const otherRows = rows.filter(
    (r) => r.team !== "MANAGER" && !TEAMS_ORDER.includes(r.team)
  );

  // Generate real calendar dates depending on weekId
  const getWeekDates = (id: string) => {
    const parts = id.split("-");
    const defaultHeaders = [
      { date: "15", name: "SENIN", label: "MON" },
      { date: "16", name: "SELASA", label: "TUE" },
      { date: "17", name: "RABU", label: "WED" },
      { date: "18", name: "KAMIS", label: "THU" },
      { date: "19", name: "JUMAT", label: "FRI" },
      { date: "20", name: "SABTU", label: "SAT" },
      { date: "21", name: "MINGGU", label: "SUN" }
    ];

    if (parts.length !== 3) return defaultHeaders;

    try {
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1;
      const day = parseInt(parts[2]);

      const daysEng = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
      const daysInd = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];

      return Array.from({ length: 7 }).map((_, i) => {
        const dObj = new Date(year, month, day + i);
        return {
          date: String(dObj.getDate()),
          name: daysInd[i],
          label: daysEng[i]
        };
      });
    } catch (e) {
      return defaultHeaders;
    }
  };

  const dynamicDays = getWeekDates(weekId);

  return (
    <div className="w-full bg-white/80 backdrop-blur-md rounded-2xl border border-pink-200/40 shadow-sm overflow-hidden text-slate-800">
      {/* Table Header Controls */}
      {!locked && (
        <div className="px-4 py-2.5 bg-white/90 border-b border-pink-100 flex items-center justify-end select-none" data-html2canvas-ignore="true">
          <button
            onClick={onAddRowClick}
            className="flex items-center gap-1 px-3 py-1 bg-[#fff5f5] hover:bg-[#fff0f0] text-[#9f1239] border border-pink-200/60 rounded-xl text-[11px] font-bold transition shadow-3xs"
          >
            <Plus size={13} />
            <span>Tambah Staff</span>
          </button>
        </div>
      )}

      {/* Real-time Schedule Warnings Panel */}
      {warningsList.length > 0 && (
        <div 
          className="border-b border-amber-200/60 bg-amber-50/50 backdrop-blur-xs select-none" 
          data-html2canvas-ignore="true"
        >
          <button
            type="button"
            onClick={() => setIsWarningsExpanded(!isWarningsExpanded)}
            className="w-full flex items-center justify-between px-4 py-2 hover:bg-amber-100/30 transition text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle size={14} className="text-amber-600 animate-bounce shrink-0" />
              <span className="text-[11px] font-black tracking-wide uppercase">
                Periksa Distribusi Jadwal ({warningsList.length} Peringatan Ringan)
              </span>
              <span className="hidden sm:inline text-[9px] font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full uppercase">
                Informasi Shift &amp; Libur Sama
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-amber-700">
              <span className="text-[10px] font-bold underline decoration-dotted">
                {isWarningsExpanded ? "Sembunyikan" : "Lihat Detail"}
              </span>
              {isWarningsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </button>

          {isWarningsExpanded && (
            <div className="px-4 py-3 bg-amber-50/20 border-t border-amber-200/40 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 animate-slide-down">
              {warningsList.map((warning) => {
                const namesJoined = warning.names.slice(0, -1).join(", ") + " dan " + warning.names.slice(-1);
                return (
                  <div 
                    key={warning.id} 
                    className="p-2.5 rounded-xl border border-amber-200/30 bg-white shadow-3xs flex items-start gap-2.5 hover:shadow-2xs transition-shadow duration-150"
                  >
                    <div className="p-1.5 bg-amber-100/50 rounded-lg text-amber-700 shrink-0 mt-0.5">
                      <Bell size={11} />
                    </div>
                    <div>
                      <p className="text-[9px] font-black tracking-widest text-[#800020] uppercase font-sans">
                        {warning.dayName} • {warning.division}
                      </p>
                      <p className="text-[10.5px] font-medium text-slate-800 mt-1 leading-normal">
                        <span className="font-bold text-slate-900">{namesJoined}</span>
                        {warning.isOff ? (
                          <> mempunyai hari <span className="font-extrabold text-rose-700 bg-rose-50 border border-rose-100/40 px-1.5 py-0.5 rounded-md uppercase text-[9px] font-mono inline-block">{warning.value}</span> yang bersamaan.</>
                        ) : (
                          <> dijadwalkan pada shift <span className="font-extrabold text-blue-700 bg-blue-50 border border-blue-100/40 px-1.5 py-0.5 rounded-md uppercase text-[9px] font-mono inline-block">{warning.value}</span> yang sama.</>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Responsive Table Wrapper with dynamic layout adjustments */}
      <div className="overflow-x-auto relative scroll-smooth">
        <table className="w-full text-left border-collapse table-fixed min-w-[900px] md:min-w-[960px]">
          <colgroup>
            <col className="w-[115px]" />
            <col className="hidden md:table-column w-[68px]" />
            {dynamicDays.map((_, idx) => (
              <col key={idx} className="w-[95px]" />
            ))}
            {!locked && <col data-html2canvas-ignore="true" className="w-[45px]" />}
          </colgroup>

          <thead>
            <tr className="bg-[#fcf8fa] text-slate-700 select-none border-b border-pink-100">
              {/* Sticky Name Header */}
              <th className="sticky left-0 bg-[#fcf8fa] z-10 px-2 py-2 text-[10px] font-extrabold uppercase tracking-wider border-r border-pink-100 text-stone-700">
                NAMA
              </th>
              {/* Sticky Div Header */}
              <th className="hidden md:table-cell sticky left-[115px] bg-[#fcf8fa] z-10 px-2 py-2 text-[10px] font-extrabold uppercase tracking-wider border-r border-pink-100 text-stone-700">
                DIVISI
              </th>
              {dynamicDays.map((day, idx) => {
                const isHoliday = holidays[idx];
                const holidayLabel = holidayNames[idx];

                return (
                  <th
                    key={idx}
                    className={`px-2 py-1 text-center border-r border-pink-50 relative ${
                      isHoliday ? "bg-[#fff1f2] border-r border-red-100" : ""
                    }`}
                  >
                    <div className={`text-[10px] font-bold ${isHoliday ? "text-rose-500 font-extrabold" : "text-pink-500"}`}>
                      {day.date}
                    </div>
                    <div className={`text-[11px] font-black tracking-wide ${isHoliday ? "text-rose-900" : "text-slate-800"}`}>
                      {day.name}
                    </div>
                    <div className="text-[9px] text-slate-400 font-semibold uppercase">{day.label}</div>

                    {/* Holiday Indicator Label */}
                    {isHoliday && (
                      <div
                        className="absolute bottom-0.5 left-0.5 right-0.5 px-1 py-0.5 bg-rose-200 text-rose-900 rounded-[4px] text-[8px] font-extrabold truncate uppercase scale-90"
                        title={holidayLabel}
                      >
                        {holidayLabel || "LIBUR BESAR"}
                      </div>
                    )}
                  </th>
                );
              })}
              {!locked && (
                <th data-html2canvas-ignore="true" className="px-2 py-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  HAPUS
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-pink-100">
            {/* 1. MANAGER ROW (IF EXISTS) */}
            {managerRow && (
              <tr className="hover:bg-cream/40 transition-colors duration-150">
                <td className="sticky left-0 bg-white hover:bg-[#fffdfa] transition z-10 px-2 py-1.5 text-[11px] font-bold text-slate-900 border-r border-pink-100 max-w-[115px] group" title={managerRow.name}>
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <div className="font-extrabold text-slate-900 truncate max-w-[65px]">{managerRow.name}</div>
                      {renderGenderIcon(managerRow)}
                    </div>
                    {!locked && onEditRowClick && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditRowClick(managerRow);
                        }}
                        className="p-1 rounded-sm text-pink-400 hover:text-pink-650 hover:bg-pink-50 transition cursor-pointer opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                        title="Edit Profil Karyawan"
                        data-html2canvas-ignore="true"
                      >
                        <Edit2 size={10} />
                      </button>
                    )}
                  </div>
                  <div className="md:hidden text-[8px] font-black tracking-wide text-amber-850 bg-amber-50/80 border border-amber-100/70 px-1.5 py-0.5 rounded-md mt-1 truncate inline-block uppercase select-none">
                    {managerRow.division}
                  </div>
                </td>
                <td className="hidden md:table-cell sticky left-[115px] bg-white hover:bg-[#fffdfa] transition z-10 px-1 py-1.5 text-[9px] uppercase text-amber-800 bg-amber-50/50 font-bold border-r border-[#ffeecb]/60 max-w-[68px] group" title={managerRow.division}>
                  <div className="flex items-center justify-between gap-0.5">
                    <div className="truncate max-w-[45px]">{managerRow.division}</div>
                    {!locked && onEditRowClick && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditRowClick(managerRow);
                        }}
                        className="p-1 rounded-sm text-pink-400 hover:text-pink-650 hover:bg-pink-50 transition cursor-pointer opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                        title="Edit Profil Karyawan"
                        data-html2canvas-ignore="true"
                      >
                        <Edit2 size={9} />
                      </button>
                    )}
                  </div>
                </td>
                {managerRow.days.map((day, dIdx) => (
                  <td
                    key={dIdx}
                    onClick={() => !locked && onCellClick(managerRow.id, dIdx)}
                    className={`px-1 py-1.5 text-center text-[10px] border-r border-pink-50/50 transition ${
                      !locked ? "cursor-pointer hover:bg-[#fffdfa]" : "cursor-default"
                    } ${holidays[dIdx] ? "bg-[#fff8f8]" : ""}`}
                  >
                    {day ? (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded-lg text-[9.5px] font-bold uppercase tracking-wide truncate max-w-[85px] ${getShiftBadgeStyle(
                          day
                        )}`}
                      >
                        {day}
                      </span>
                    ) : (
                      <span className="empty-cell-plus inline-flex items-center justify-center w-5 h-5 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-400 border border-pink-100/60 transition shadow-3xs">
                        <Plus size={9} className="stroke-[3.5]" />
                      </span>
                    )}
                  </td>
                ))}
                {!locked && (
                  <td data-html2canvas-ignore="true" className="px-2 py-1.5 text-center">
                    <button
                      onClick={() => onDeleteRow(managerRow.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Hapus Staff"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                )}
              </tr>
            )}

            {/* TEAMS GROUPS */}
            {TEAMS_ORDER.map((teamName) => {
              const teamRows = groupedRows[teamName] || [];
              if (teamRows.length === 0) return null;

              const headerStyle = getTeamHeaderStyle(teamName);

              return (
                <React.Fragment key={teamName}>
                  {/* GROUP BANNER ROW WITH EXQUISITE PASTEL ACCENTS */}
                  <tr className="select-none">
                    <td
                      colSpan={12}
                      className={`px-3 py-1 text-[10px] font-extrabold tracking-widest uppercase border-y border-pink-100/60 font-sans ${headerStyle}`}
                    >
                      {teamName}
                    </td>
                  </tr>

                  {/* GROUP MEMBERS ROWS - COMPACTED SIZES */}
                  {teamRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/50 transition-colors duration-150"
                    >
                      {/* Sticky Name elements */}
                      <td className="sticky left-0 bg-white hover:bg-slate-50 transition z-10 px-2 py-1.5 text-[11px] font-medium text-stone-800 border-r border-[#ffeef4]/60 max-w-[115px] group" title={row.name}>
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <div className="font-bold text-slate-800 truncate max-w-[65px]">{row.name}</div>
                            {renderGenderIcon(row)}
                          </div>
                          {!locked && onEditRowClick && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditRowClick(row);
                              }}
                              className="p-1 rounded-sm text-pink-400 hover:text-pink-650 hover:bg-pink-50 transition cursor-pointer opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                              title="Edit Profil Karyawan"
                              data-html2canvas-ignore="true"
                            >
                              <Edit2 size={10} />
                            </button>
                          )}
                        </div>
                        <div className="md:hidden text-[8px] font-bold text-slate-500 uppercase mt-0.5 select-none font-sans">
                          {row.division}
                        </div>
                      </td>
                      {/* Sticky Div elements */}
                      <td className="hidden md:table-cell sticky left-[115px] bg-white hover:bg-slate-50 transition z-10 px-1.5 py-1.5 text-[9px] text-slate-500 font-bold border-r border-[#ffeef4]/60 uppercase max-w-[68px] group" title={row.division}>
                        <div className="flex items-center justify-between gap-0.5">
                          <div className="truncate max-w-[45px]">{row.division}</div>
                          {!locked && onEditRowClick && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditRowClick(row);
                              }}
                              className="p-1 rounded-sm text-pink-400 hover:text-pink-650 hover:bg-pink-50 transition cursor-pointer opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                              title="Edit Profil Karyawan"
                              data-html2canvas-ignore="true"
                            >
                              <Edit2 size={9} />
                            </button>
                          )}
                        </div>
                      </td>
                      {row.days.map((day, dIdx) => (
                        <td
                          key={dIdx}
                          onClick={() => {
                            if (!locked) {
                              onCellClick(row.id, dIdx);
                            }
                          }}
                          className={`px-1 py-1 text-center text-xs border-r border-pink-50/40 transition ${
                            !locked ? "cursor-pointer hover:bg-indigo-50/40" : "cursor-default"
                          } ${holidays[dIdx] ? "bg-[#fff1f2]/30" : ""}`}
                        >
                          {day ? (
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded-lg text-[9.5px] font-bold text-center tracking-wide min-w-[76px] ${getShiftBadgeStyle(
                                day
                              )}`}
                            >
                              {day}
                            </span>
                          ) : (
                            <span className="empty-cell-plus inline-flex items-center justify-center w-5 h-5 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-400 border border-pink-100/60 transition shadow-3xs">
                              <Plus size={9} className="stroke-[3.5]" />
                            </span>
                          )}
                        </td>
                      ))}
                      {!locked && (
                        <td data-html2canvas-ignore="true" className="px-2 py-1 text-center">
                          <button
                            onClick={() => onDeleteRow(row.id)}
                            className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Hapus Staff"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </React.Fragment>
              );
            })}

            {/* OTHER / OTHER CLASSIFIED ROWS (IF ANY) */}
            {otherRows.length > 0 && (
              <>
                <tr className="bg-stone-50 select-none">
                  <td
                    colSpan={12}
                    className="px-3 py-1.5 text-[10px] font-bold tracking-widest text-[#854d0e] uppercase"
                  >
                    LAIN-LAIN
                  </td>
                </tr>
                {otherRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/50 transition-colors duration-150"
                  >
                    <td className="sticky left-0 bg-white hover:bg-slate-50 transition z-10 px-2 py-1.5 text-[11px] font-medium text-stone-800 border-r border-[#ffeef4]/60 max-w-[115px] group" title={row.name}>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <div className="font-bold text-slate-800 truncate max-w-[65px]">{row.name}</div>
                          {renderGenderIcon(row)}
                        </div>
                        {!locked && onEditRowClick && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditRowClick(row);
                            }}
                            className="p-1 rounded-sm text-pink-400 hover:text-pink-650 hover:bg-pink-50 transition cursor-pointer opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                            title="Edit Profil Karyawan"
                            data-html2canvas-ignore="true"
                          >
                            <Edit2 size={10} />
                          </button>
                        )}
                      </div>
                      <div className="md:hidden text-[8px] font-bold text-slate-500 uppercase mt-0.5 select-none font-sans">
                        {row.division}
                      </div>
                    </td>
                    <td className="hidden md:table-cell sticky left-[115px] bg-white hover:bg-slate-50 transition z-10 px-1.5 py-1.5 text-[9px] text-slate-500 font-bold border-r border-pink-100 uppercase max-w-[68px] group" title={row.division}>
                      <div className="flex items-center justify-between gap-0.5">
                        <div className="truncate max-w-[45px]">{row.division}</div>
                        {!locked && onEditRowClick && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditRowClick(row);
                            }}
                            className="p-1 rounded-sm text-pink-400 hover:text-pink-650 hover:bg-pink-50 transition cursor-pointer opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0"
                            title="Edit Profil Karyawan"
                            data-html2canvas-ignore="true"
                          >
                            <Edit2 size={9} />
                          </button>
                        )}
                      </div>
                    </td>
                    {row.days.map((day, dIdx) => (
                      <td
                        key={dIdx}
                        onClick={() => !locked && onCellClick(row.id, dIdx)}
                        className={`px-1 py-1 text-center text-xs border-r border-pink-50/50 transition ${
                          !locked ? "cursor-pointer hover:bg-indigo-50/40" : "cursor-default"
                        } ${holidays[dIdx] ? "bg-[#fff1f2]/30" : ""}`}
                      >
                        {day ? (
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded-lg text-[9.5px] font-bold tracking-wider ${getShiftBadgeStyle(
                              day
                            )}`}
                          >
                            {day}
                          </span>
                        ) : (
                          <span className="empty-cell-plus inline-flex items-center justify-center w-5 h-5 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-400 border border-pink-100/60 transition shadow-3xs">
                            <Plus size={9} className="stroke-[3.5]" />
                          </span>
                        )}
                      </td>
                    ))}
                    {!locked && (
                      <td data-html2canvas-ignore="true" className="px-2 py-1 text-center">
                        <button
                          onClick={() => onDeleteRow(row.id)}
                          className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Swipe instructions for mobile devices */}
      <div data-html2canvas-ignore="true" className="p-3 bg-slate-50/80 border-t border-pink-100 text-center block lg:hidden select-none">
        <p className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
          <CornerDownRight size={12} className="text-pink-500" />
          <span>Geser tabel ke samping kiri/kanan untuk melihat lengkap jadwal Senin-Minggu.</span>
        </p>
      </div>
    </div>
  );
}
