import React, { useState, useEffect } from "react";
import { X, Edit2, Venus, Mars } from "lucide-react";
import { ScheduleRow } from "../types";

interface EditMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEdit: (id: string, name: string, division: string, team: string, gender: "MALE" | "FEMALE") => void;
  member: ScheduleRow | null;
}

const TEAMS = [
  "CASHIER TEAM",
  "MIXIO & COMMIES TEAM",
  "GUIDE TEAM",
  "TECHNICAL TEAM",
  "CR TEAM",
  "CLEANER TEAM",
  "MANAGER"
];

const SUGGESTED_DIVISIONS: Record<string, string[]> = {
  "CASHIER TEAM": ["Cashier", "DW"],
  "MIXIO & COMMIES TEAM": ["Mixio/Mobile", "Commies", "DW"],
  "GUIDE TEAM": ["Guide"],
  "TECHNICAL TEAM": ["Technical"],
  "CR TEAM": ["CR"],
  "CLEANER TEAM": ["Cleaner"],
  "MANAGER": ["Manager"]
};

// Simple helper to guess if a name is likely female
const isProbablyFemaleName = (name: string): boolean => {
  const n = name.toUpperCase();
  const femaleKeywords = [
    "WINDA", "WINDY", "INDAH", "RISMA", "SYAFIRA", "ADELA", "EGISTINA", "PUTRI", "SITI", "AYU", "DEWI", "FITRI", "SARI", "ANISA", "ANNISA", "RINA", "LIA", "NOVI", "TRI", "SRI", "WULAN", "DIAN", "KARTIKA", "MEGA", "SULASTRI", "LESTARI", "RAHMA", "DESI", "CANTIKA", "BELLA", "NAILA", "PUJI", "LESTARI"
  ];
  if (femaleKeywords.some(kw => n.includes(kw))) {
    return true;
  }
  if (n.endsWith("WATI") || n.endsWith("SARI") || n.endsWith("NINGSIH") || n.endsWith("ASTUTI") || n.endsWith("LESTARI") || n.endsWith("IA") || n.endsWith("NI")) {
    return true;
  }
  return false;
};

export default function EditMemberModal({ isOpen, onClose, onEdit, member }: EditMemberModalProps) {
  const [name, setName] = useState("");
  const [selectedTeam, setSelectedTeam] = useState("CASHIER TEAM");
  const [division, setDivision] = useState("Cashier");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");

  useEffect(() => {
    if (member) {
      setName(member.name);
      setSelectedTeam(member.team || "CASHIER TEAM");
      setDivision(member.division || "");
      // If gender is set, use it; otherwise, make a best-guess from name
      if (member.gender) {
        setGender(member.gender);
      } else {
        setGender(isProbablyFemaleName(member.name) ? "FEMALE" : "MALE");
      }
    }
  }, [member, isOpen]);

  if (!isOpen || !member) return null;

  const handleTeamChange = (team: string) => {
    setSelectedTeam(team);
    const options = SUGGESTED_DIVISIONS[team] || [];
    if (options.length > 0) {
      setDivision(options[0]);
    } else {
      setDivision("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onEdit(member.id, name.trim(), division.trim(), selectedTeam, gender);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs select-none">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-pink-100 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="px-5 py-4 border-b border-pink-100 flex items-center justify-between bg-[#fcf8fa]">
          <div className="flex items-center gap-2">
            <Edit2 className="text-[#800020]" size={16} />
            <h3 className="font-extrabold text-slate-800 text-sm">Edit Profil Karyawan</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-pink-50 hover:text-slate-600 transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
              NAMA KARYAWAN <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Indah Puji Lestari"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-pink-100 text-stone-850 font-bold focus:outline-hidden focus:ring-2 focus:ring-pink-300 text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
              JENIS KELAMIN (GENDER)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGender("MALE")}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  gender === "MALE"
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-white border-slate-100 text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Mars size={14} className={gender === "MALE" ? "text-blue-500" : ""} />
                Laki-laki
              </button>
              <button
                type="button"
                onClick={() => setGender("FEMALE")}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  gender === "FEMALE"
                    ? "bg-pink-50 border-pink-200 text-pink-700"
                    : "bg-white border-slate-100 text-slate-500 hover:bg-slate-50"
                }`}
              >
                <Venus size={14} className={gender === "FEMALE" ? "text-pink-500" : ""} />
                Perempuan
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
              TIM / DIVISI UTAMA
            </label>
            <select
              value={selectedTeam}
              onChange={(e) => handleTeamChange(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-pink-100 text-stone-850 font-bold focus:outline-hidden focus:ring-2 focus:ring-pink-300 text-xs bg-white"
            >
              {TEAMS.map((team) => (
                <option key={team} value={team}>
                  {team}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
              SUB-DIVISI (DI JADWAL)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Cashier"
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-pink-100 text-stone-850 font-bold focus:outline-hidden focus:ring-2 focus:ring-pink-300 text-xs"
            />
            <p className="text-[9px] font-bold text-slate-400 mt-1">
              Contoh rekomendasi: {SUGGESTED_DIVISIONS[selectedTeam]?.join(", ") || "lainnya"}
            </p>
          </div>

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-pink-100 text-[#800020] hover:bg-pink-50/20 font-bold text-xs transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 rounded-xl bg-pink-600 text-white font-black text-xs hover:bg-[#800020] transition disabled:opacity-50 cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
