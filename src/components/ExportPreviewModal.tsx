import React from "react";
import { X, Download, ExternalLink, Image, FileText, Check, AlertCircle } from "lucide-react";

interface ExportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "jpg" | "pdf";
  dataUrl: string;
  filename: string;
}

export default function ExportPreviewModal({
  isOpen,
  onClose,
  type,
  dataUrl,
  filename
}: ExportPreviewModalProps) {
  if (!isOpen) return null;

  const handleManualDownload = () => {
    try {
      const link = document.createElement("a");
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Manual download invocation failed:", err);
      // Fallback: Open in new tab
      window.open(dataUrl, "_blank");
    }
  };

  const handleOpenInNewTab = () => {
    const newWindow = window.open();
    if (newWindow) {
      if (type === "jpg") {
        newWindow.document.write(
          `<html><head><title>${filename}</title><style>body{margin:0;background:#111;display:flex;justify-content:center;align-items:center;min-height:100vh}img{max-width:100%;max-height:100vh;object-fit:contain;box-shadow:0 0 20px rgba(0,0,0,0.5)}</style></head><body><img src="${dataUrl}"/></body></html>`
        );
      } else {
        newWindow.location.href = dataUrl;
      }
    } else {
      alert("Popup diblokir oleh browser. Silakan aktifkan izin popup untuk membuka di tab baru.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs select-none">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-pink-100 overflow-hidden transform transition-all flex flex-col max-h-[85vh] animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-pink-50 flex items-center justify-between bg-[#fbf5f7]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-pink-100 rounded-xl text-pink-600">
              {type === "jpg" ? <Image size={18} /> : <FileText size={18} />}
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">
                Pratinjau Hasil Ekspor {type === "jpg" ? "Gambar (JPG)" : "Dokumen (PDF)"}
              </h3>
              <p className="text-[10px] text-slate-500 font-bold tracking-wide mt-0.5 uppercase truncate max-w-[280px] sm:max-w-md">
                {filename}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Outer */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Iframe/Sandbox Warning Notification */}
          <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 text-amber-805 rounded-2xl text-xs leading-normal">
            <AlertCircle size={17} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-950">Petunjuk Penting Unduh (Iframe Sandbox)</p>
              <p className="mt-0.5 opacity-90 text-[11px]">
                Jika tombol <strong>"Unduh Otomatis"</strong> di bawah tidak memicu proses download, itu karena pembatasan keamanan browser di dalam pratinjau editor:
              </p>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-[11px] opacity-90">
                {type === "jpg" ? (
                  <li>
                    Silakan <strong>klik kanan gambar</strong> di bawah (atau <strong>ketuk dan tahan</strong> jika di HP) lalu pilih <strong>"Simpan gambar sebagai..."</strong> (Save image as).
                  </li>
                ) : (
                  <li>
                    Silakan klik tombol <strong>"Buka di Tab Baru"</strong> terlebih dahulu, lalu lakukan cetak/unduh PDF di halaman mandiri tersebut.
                  </li>
                )}
                <li>
                  Atau buka aplikasi ini di <strong>Tab Baru</strong> (tombol pojok kanan atas browser preview) agar unduhan otomatis berfungsi normal.
                </li>
              </ul>
            </div>
          </div>

          {/* Visual Preview Container */}
          <div className="border border-pink-100 rounded-2xl bg-neutral-50 p-2 overflow-hidden flex items-center justify-center min-h-[220px]">
            {type === "jpg" ? (
              <div className="relative group max-w-full">
                <img
                  src={dataUrl}
                  alt="Roster Preview"
                  className="max-w-full max-h-[350px] object-contain rounded-xl border border-stone-200 shadow-3xs hover:shadow-xs transition duration-200"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute bottom-2 left-2 bg-slate-900/70 text-white text-[9px] px-2 py-1 rounded-md backdrop-blur-xs font-bold font-mono">
                  Klik kanan / Tahan & simpan gambar ini
                </div>
              </div>
            ) : (
              <div className="text-center py-8 px-4 flex flex-col items-center">
                <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center mb-3">
                  <FileText size={32} className="text-pink-600 animate-pulse" />
                </div>
                <h4 className="font-bold text-slate-800 text-xs">Dokumen PDF Terbuat Berhasil</h4>
                <p className="text-[11px] text-slate-500 mt-1 max-w-sm">
                  Format dokumen adalah A4 Lanskap yang telah disesuaikan agar pas dengan halaman cetak standar.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-pink-50 flex flex-col sm:flex-row gap-2 justify-between bg-slate-50">
          <button
            onClick={handleOpenInNewTab}
            className="flex items-center justify-center gap-1.5 py-2 px-4 bg-white border border-slate-200 hover:border-slate-350 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <ExternalLink size={14} />
            <span>Buka di Tab Baru</span>
          </button>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-initial py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={handleManualDownload}
              className="flex-1 sm:flex-auto flex items-center justify-center gap-1.5 py-2 px-5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Download size={14} />
              <span>Unduh Otomatis</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
