import React, { useState } from "react";
import { X, Lock, Unlock, AlertCircle } from "lucide-react";

interface LockModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLockedState: boolean;
  onToggleLock: (password: string) => Promise<boolean>;
}

export default function LockModal({
  isOpen,
  onClose,
  currentLockedState,
  onToggleLock
}: LockModalProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!password) {
      setError("Password tidak boleh kosong.");
      setLoading(false);
      return;
    }

    const success = await onToggleLock(password);
    setLoading(false);

    if (success) {
      setPassword("");
      onClose();
    } else {
      setError("Password salah. Silahkan coba lagi! (Hint: xxi2121)");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            {currentLockedState ? (
              <Unlock className="text-emerald-500" size={18} />
            ) : (
              <Lock className="text-amber-500" size={18} />
            )}
            <h3 className="font-semibold text-slate-800 text-sm">
              {currentLockedState ? "Buka Kunci Jadwal" : "Kunci Jadwal Kerja"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            {currentLockedState
              ? "Masukkan password admin untuk membuka kunci jadwal kerja agar semua orang bisa melakukan pengeditan kembali."
              : "Kunci jadual agar tidak dapat diedit secara sembarangan oleh staff lain. Hanya admin dengan password yang dapat merubah."}
          </p>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-500 tracking-wider mb-1 uppercase">
              PASSWORD ADMIN
            </label>
            <input
              type="password"
              required
              autoFocus
              placeholder="Masukkan password admin..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-pink-100 text-stone-850 focus:outline-hidden focus:ring-2 focus:ring-pink-300 text-xs tracking-widest text-center"
            />
          </div>

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-pink-100 text-stone-600 hover:bg-pink-50/30 font-medium text-xs transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 rounded-xl text-white font-bold text-xs transition flex items-center gap-1.5 ${
                currentLockedState
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-pink-600 hover:bg-pink-700"
              }`}
            >
              {loading ? (
                "Memproses..."
              ) : currentLockedState ? (
                <>
                  <Unlock size={14} /> Buka Kunci
                </>
              ) : (
                <>
                  <Lock size={14} /> Kunci Sekarang
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
