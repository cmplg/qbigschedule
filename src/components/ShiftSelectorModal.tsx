import React, { useState } from "react";
import { X, Sparkles, Plus, Check } from "lucide-react";

interface ShiftSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (value: string) => void;
  currentValue: string;
  name: string;
  dayName: string;
  division: string;
}

export const getShiftBadgeStyle = (value: string) => {
  if (!value) return "bg-slate-50 text-slate-400 border border-slate-100";
  const val = value.toUpperCase();

  // PAGI Shift
  if (val === "PAGI" || val === "07:00 - 15:00") {
    return "bg-sky-50 text-sky-800 border-sky-250/60 hover:bg-sky-100/80";
  }
  // SIANG Shift
  if (val === "SIANG" || val === "15:00 - 23:00") {
    return "bg-amber-50 text-amber-800 border-amber-250/60 hover:bg-amber-100/80";
  }
  // MIDLE Shift
  if (val === "MIDLE" || val === "14:00 - 22:00" || val === "08:00 - 16:00") {
    return "bg-purple-50 text-purple-800 border-purple-250/60 hover:bg-purple-100/80";
  }
  // HP1 / HP -1 Greenish
  if (val === "HP1" || val === "HP -1") {
    return "bg-emerald-50 text-emerald-800 border-emerald-250/60 hover:bg-emerald-100/80";
  }
  // HP3 / HP -3 Orangish
  if (val === "HP3" || val === "HP -3") {
    return "bg-orange-50 text-orange-850 border-orange-250/60 hover:bg-orange-100/80";
  }
  // PIKET
  if (val === "PIKET") {
    return "bg-teal-50 text-teal-800 border-teal-250/60 hover:bg-teal-100/80";
  }
  // AWAL
  if (val === "AWAL") {
    return "bg-indigo-50 text-indigo-800 border-indigo-250/60 hover:bg-indigo-100/80";
  }
  // OFF or HOLIDAY label
  if (val === "OFF" || val === "HOLIDAY") {
    return "bg-stone-100/80 text-stone-750 border-stone-300/60 hover:bg-stone-200/80";
  }

  // Fallback for custom pastel shifts
  return "bg-[#fff0f3] text-pink-800 border-pink-200/50 hover:bg-[#ffe1e6]";
};

export default function ShiftSelectorModal({
  isOpen,
  onClose,
  onSelect,
  currentValue,
  name,
  dayName,
  division
}: ShiftSelectorModalProps) {
  if (!isOpen) return null;

  const [customShift, setCustomShift] = useState("");

  // Determine standard recommended shift options based on division
  const getDivisionPresets = () => {
    const divLower = division.toLowerCase();
    if (divLower.includes("cleaner")) {
      return ["07:00 - 15:00", "08:00 - 16:00", "14:00 - 22:00", "15:00 - 23:00", "OFF"];
    }
    if (divLower.includes("technical") || divLower.includes("cr")) {
      return ["AWAL", "MIDLE", "PIKET", "HP -1", "HP -3", "HOLIDAY", "OFF"];
    }
    // Default cashiers, guides, commies
    return ["PAGI", "SIANG", "MIDLE", "HP1", "HP3", "OFF"];
  };

  // Other presets from other divisions to fulfill "tambah shift di divisi tertentu"
  const getOtherPresets = () => {
    const list = ["PAGI", "SIANG", "MIDLE", "AWAL", "PIKET", "HP1", "HP3", "HP -1", "HP -3", "07:00 - 15:00", "08:00 - 16:00", "14:00 - 22:00", "15:00 - 23:00", "HOLIDAY", "OFF"];
    const currentPresets = getDivisionPresets();
    return list.filter(item => !currentPresets.includes(item));
  };

  const recommendedPresets = getDivisionPresets();
  const otherPresets = getOtherPresets();

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customShift.trim()) {
      onSelect(customShift.trim().toUpperCase());
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs select-none">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-pink-100 overflow-hidden transform transition-all text-xs text-stone-750">
        
        {/* Header */}
        <div className="px-5 py-3 border-b border-pink-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-extrabold text-slate-800 text-[11px] uppercase tracking-wider">Atur Shift Jadwal</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {name} • {dayName.toUpperCase()} ({division.toUpperCase()})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
          >
            <X size={15} />
          </button>
        </div>

        {/* Dynamic List Content */}
        <div className="p-4 space-y-3.5 max-h-[380px] overflow-y-auto">
          
          {/* SECTION 1: RECOMMENDED DIVISION PRESETS */}
          <div className="space-y-1.5">
            <h4 className="font-extrabold text-pink-600 text-[10px] uppercase tracking-wider flex items-center gap-1">
              <Sparkles size={11} />
              <span>Rekomendasi Divisi {division}</span>
            </h4>
            <div className="grid grid-cols-2 gap-1.5">
              {recommendedPresets.map((opt) => {
                const isSelected = currentValue === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => {
                      onSelect(opt);
                      onClose();
                    }}
                    className={`flex items-center justify-between px-2.5 py-2.5 rounded-xl border transition text-left font-bold ${getShiftBadgeStyle(
                      opt
                    )} ${
                      isSelected
                        ? "ring-2 ring-pink-400 ring-offset-1"
                        : "opacity-90 hover:opacity-100"
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && <Check size={11} className="shrink-0 text-pink-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: OTHER PRESETS */}
          <div className="space-y-1.5 pt-1">
            <h4 className="font-extrabold text-slate-500 text-[10px] uppercase tracking-wider">
              Preset Divisi Lainnya
            </h4>
            <div className="flex flex-wrap gap-1">
              {otherPresets.map((opt) => {
                const isSelected = currentValue === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => {
                      onSelect(opt);
                      onClose();
                    }}
                    className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold transition ${getShiftBadgeStyle(
                      opt
                    )} ${
                      isSelected
                        ? "ring-2 ring-pink-400 ring-offset-1 text-pink-900 border-pink-300"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 3: CUSTOM SHIFT INPUT FORM */}
          <form onSubmit={handleCustomSubmit} className="space-y-1.5 border-t border-pink-50 pt-3">
            <h4 className="font-extrabold text-pink-600 text-[10px] uppercase tracking-wider flex items-center gap-1">
              <Plus size={11} />
              <span>Isi Shift Kustom</span>
            </h4>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Misal: 09:00 - 17:00, BACKUP, dsb..."
                value={customShift}
                onChange={(e) => setCustomShift(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-pink-100 text-stone-850 focus:outline-hidden focus:ring-1 focus:ring-pink-300 font-bold placeholder:font-medium placeholder:text-stone-400 uppercase"
              />
              <button
                type="submit"
                disabled={!customShift.trim()}
                className="px-3 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-extrabold rounded-xl transition shrink-0"
              >
                Simpan
              </button>
            </div>
          </form>

          {/* QUICK RESET / EMPTY CELLS */}
          <button
            onClick={() => {
              onSelect("");
              onClose();
            }}
            className="w-full mt-1.5 py-2 border border-dashed border-red-200 bg-rose-50/40 text-rose-800 hover:bg-rose-50 hover:border-red-300 transition text-center font-extrabold rounded-xl"
          >
            Kosongkan Shift Hari Ini
          </button>

        </div>
      </div>
    </div>
  );
}
