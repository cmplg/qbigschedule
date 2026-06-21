import React, { useState, useEffect } from "react";
import {
  Calendar,
  Lock,
  Unlock,
  Download,
  FileDown,
  Edit2,
  Check,
  RotateCcw,
  AlertCircle,
  HelpCircle,
  ShieldAlert,
  Settings,
  X,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  LockKeyhole,
  FileImage,
  FileText,
  FileSpreadsheet,
  BarChart3,
  Copy
} from "lucide-react";
import ScheduleTable from "./components/ScheduleTable";
import PantrySchedule from "./components/PantrySchedule";
import ShiftSelectorModal from "./components/ShiftSelectorModal";
import AddMemberModal from "./components/AddMemberModal";
import LockModal from "./components/LockModal";
import WhoIsWorkingToday from "./components/WhoIsWorkingToday";
import { ActiveUsersTicker } from "./components/ActiveUsersTicker";
import ShiftStatsModal from "./components/ShiftStatsModal";
import EditMemberModal from "./components/EditMemberModal";
import { ScheduleData, ScheduleRow, PantryDay } from "./types";
import {
  fetchWeeksListFirestore,
  fetchScheduleFirestore,
  saveScheduleFirestore,
  toggleLockScheduleFirestore
} from "./firebaseService";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import ExportPreviewModal from "./components/ExportPreviewModal";

export default function App() {
  // Application State
  const [selectedWeek, setSelectedWeek] = useState<string>("2026-06-15"); // YYYY-MM-DD format representing Mon of the week
  const [weeksList, setWeeksList] = useState<{ weekId: string; period: string }[]>([]);
  const [scheduleData, setScheduleData] = useState<ScheduleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Editing state
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [tempNote, setTempNote] = useState("");

  // Modals Trigger State
  const [activeCell, setActiveCell] = useState<{ rowId: string; dayIndex: number } | null>(null);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [isEditMemberOpen, setIsEditMemberOpen] = useState(false);
  const [selectedMemberToEdit, setSelectedMemberToEdit] = useState<ScheduleRow | null>(null);

  // Notification state
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isDownloadDropdownOpen, setIsDownloadDropdownOpen] = useState(false);
  const [exportPreview, setExportPreview] = useState<{ type: "jpg" | "pdf"; dataUrl: string; filename: string } | null>(null);

  // Load weeks dropdown list
  const loadWeeksList = async () => {
    try {
      const data = await fetchWeeksListFirestore();
      if (data && Array.isArray(data)) {
        setWeeksList(data);
      }
    } catch (e) {
      console.error("Error loading weeks list:", e);
    }
  };

  // Fetch API inside useEffect on week change
  const loadSchedule = async (targetWeek: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchScheduleFirestore(targetWeek);
      setScheduleData(data);
      setTempNote(data.note);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeeksList();
    loadSchedule(selectedWeek);
  }, [selectedWeek]);

  // Handle toast notification
  const triggerToast = (message: string, type: "success" | "error" | "info") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Post update to Server
  const saveScheduleUpdate = async (updatedData: ScheduleData) => {
    try {
      await saveScheduleFirestore(selectedWeek, updatedData);
      setScheduleData(updatedData);
      triggerToast("Perubahan jadwal berhasil disimpan!", "success");
    } catch (err) {
      console.error(err);
      triggerToast(err instanceof Error ? err.message : "Gagal menyimpan jadwal", "error");
      loadSchedule(selectedWeek); // rollback
    }
  };

  // Helper to determine the YYYY-MM-DD representing the previous Monday
  const getPreviousWeekMondayId = (currentWeekId: string) => {
    const parts = currentWeekId.split("-");
    if (parts.length !== 3) return "";
    try {
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1;
      const day = parseInt(parts[2]);
      const currentMonday = new Date(year, month, day);
      const prevMonday = new Date(currentMonday);
      prevMonday.setDate(currentMonday.getDate() - 7);
      
      const y = prevMonday.getFullYear();
      const m = String(prevMonday.getMonth() + 1).padStart(2, "0");
      const d = String(prevMonday.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    } catch (e) {
      return "";
    }
  };

  // Copy shifts from the previous week's roster
  const handleCopyPreviousWeekShifts = async () => {
    if (!scheduleData || scheduleData.locked) return;
    
    const prevWeekId = getPreviousWeekMondayId(selectedWeek);
    if (!prevWeekId) {
      triggerToast("Gagal mendeteksi tanggal minggu sebelumnya.", "error");
      return;
    }

    const confirmCopy = window.confirm(
      `Apakah Anda yakin ingin menyalin seluruh isi shift dari minggu lalu (${prevWeekId}) ke minggu ini? Shift yang ada saat ini akan ditimpa.`
    );
    if (!confirmCopy) return;

    try {
      setLoading(true);
      const prevData = await fetchScheduleFirestore(prevWeekId);
      
      if (!prevData || !prevData.rows || prevData.rows.length === 0) {
        triggerToast(`Tidak ada data shift minggu lalu (${prevWeekId}) untuk disalin.`, "error");
        setLoading(false);
        return;
      }

      // Map and copy shifts from previous week
      const updatedRows = scheduleData.rows.map((currentRow) => {
        const matchedPrevRow = prevData.rows.find(
          (prevRow) => prevRow.name.toLowerCase().trim() === currentRow.name.toLowerCase().trim()
        );
        
        if (matchedPrevRow) {
          return {
            ...currentRow,
            days: [...matchedPrevRow.days]
          };
        }
        return currentRow;
      });

      const newData = {
        ...scheduleData,
        rows: updatedRows,
        pantry: prevData.pantry && prevData.pantry.length > 0 ? prevData.pantry : scheduleData.pantry
      };

      await saveScheduleUpdate(newData);
      triggerToast("Berhasil menyalin seluruh shift & jadwal pantry dari minggu lalu!", "success");
    } catch (err) {
      console.error("Error copying previous week shifts:", err);
      triggerToast("Gagal mengambil data minggu lalu dari server.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Toggle lock state via password verification
  const handleToggleLock = async (password: string): Promise<boolean> => {
    if (!scheduleData) return false;
    try {
      const targetState = !scheduleData.locked;
      const success = await toggleLockScheduleFirestore(selectedWeek, targetState, password);
      if (!success) {
        throw new Error("Gagal memperbarui status penguncian.");
      }

      setScheduleData((prev) => prev ? { ...prev, locked: targetState } : null);
      triggerToast(
        targetState
          ? "Jadwal berhasil dikunci rapat oleh Admin! Seluruh isi data diamankan."
          : "Kunci jadwal berhasil dibuka! Siapa saja sekarang dapat mengedit draf kembali.",
        "success"
      );
      return true;
    } catch (err) {
      console.error(err);
      triggerToast(err instanceof Error ? err.message : "Password verifikasi salah.", "error");
      return false;
    }
  };

  // Cell shift update trigger
  const handleShiftSelect = (newValue: string) => {
    if (!scheduleData || !activeCell) return;
    const updatedRows = scheduleData.rows.map((row) => {
      if (row.id === activeCell.rowId) {
        const updatedDays = [...row.days];
        updatedDays[activeCell.dayIndex] = newValue;
        return { ...row, days: updatedDays };
      }
      return row;
    });

    const newData = { ...scheduleData, rows: updatedRows };
    saveScheduleUpdate(newData);
  };

  // Pantry schedule update trigger
  const handlePantryUpdate = (updatedPantry: PantryDay[]) => {
    if (!scheduleData) return;
    const newData = { ...scheduleData, pantry: updatedPantry };
    saveScheduleUpdate(newData);
  };

  // Delete staff row trigger
  const handleDeleteRow = (rowId: string) => {
    if (!scheduleData || scheduleData.locked) return;
    const confirmed = window.confirm("Apakah Anda yakin ingin menghapus karyawan ini dari daftar?");
    if (!confirmed) return;

    const updatedRows = scheduleData.rows.filter((row) => row.id !== rowId);
    const newData = { ...scheduleData, rows: updatedRows };
    saveScheduleUpdate(newData);
  };

  // Add new staff row trigger
  const handleAddMember = (name: string, division: string, team: string, gender: "MALE" | "FEMALE") => {
    if (!scheduleData) return;
    const newRow: ScheduleRow = {
      id: "row-" + Date.now(),
      name,
      division,
      team,
      days: ["", "", "", "", "", "", ""],
      gender
    };

    const newData = { ...scheduleData, rows: [...scheduleData.rows, newRow] };
    saveScheduleUpdate(newData);
    triggerToast(`Karyawan ${name} berhasil didaftarkan!`, "success");
  };

  // Edit existing staff row trigger
  const handleEditMember = (id: string, name: string, division: string, team: string, gender: "MALE" | "FEMALE") => {
    if (!scheduleData || scheduleData.locked) return;

    const updatedRows = scheduleData.rows.map((row) => {
      if (row.id === id) {
        return {
          ...row,
          name,
          division,
          team,
          gender
        };
      }
      return row;
    });

    const newData = { ...scheduleData, rows: updatedRows };
    saveScheduleUpdate(newData);
    triggerToast(`Profil Karyawan ${name} berhasil diperbarui!`, "success");
  };

  // Save note edit trigger
  const handleSaveNote = () => {
    if (!scheduleData) return;
    const newData = { ...scheduleData, note: tempNote };
    saveScheduleUpdate(newData);
    setIsEditingNote(false);
  };

  // Clean-up and calculate surrounding week
  const navigateWeek = (direction: "prev" | "next") => {
    const parts = selectedWeek.split("-");
    if (parts.length !== 3) return;
    const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    // Add or remove 7 days
    date.setDate(date.getDate() + (direction === "next" ? 7 : -7));
    
    const yStr = date.getFullYear();
    const mStr = String(date.getMonth() + 1).padStart(2, '0');
    const dStr = String(date.getDate()).padStart(2, '0');
    const newWeekId = `${yStr}-${mStr}-${dStr}`;

    setSelectedWeek(newWeekId);
    
    // Add to local weeks list if not exists for quick UI selection
    if (!weeksList.some(w => w.weekId === newWeekId)) {
      setWeeksList(prev => [...prev, { weekId: newWeekId, period: `${dStr}-${mStr}-${yStr}` }].sort((a,b) => a.weekId.localeCompare(b.weekId)));
    }
  };

  // Date selection triggers Monday date alignment
  const handleCustomCalendarSelect = (rawDateStr: string) => {
    if (!rawDateStr) return;
    try {
      const selected = new Date(rawDateStr);
      const day = selected.getDay();
      // Calculate Monday of that chosen date's week
      const diff = selected.getDate() - day + (day === 0 ? -6 : 1);
      const mondayDate = new Date(selected.setDate(diff));

      const yStr = mondayDate.getFullYear();
      const mStr = String(mondayDate.getMonth() + 1).padStart(2, '0');
      const dStr = String(mondayDate.getDate()).padStart(2, '0');
      const targetMonday = `${yStr}-${mStr}-${dStr}`;

      setSelectedWeek(targetMonday);
      triggerToast(`Menuju tanggal minggu yang dipilih...`, "info");
    } catch (e) {
      console.error(e);
    }
  };

  const oklchToRgb = (oklchStr: string): string | null => {
    try {
      const regex = /oklch\(\s*([\d\.]+%?)[,\s]+([\d\.]+)[,\s]+([\d\.]+(?:deg)?)(?:\s*[\/\s,]\s*([\d\.]+%?))?\s*\)/i;
      const match = regex.exec(oklchStr);
      if (!match) return null;

      const L_val = match[1];
      const C_val = match[2];
      const H_val = match[3];
      const A_val = match[4];

      const L = L_val.endsWith('%') ? parseFloat(L_val) / 100 : parseFloat(L_val);
      const C = parseFloat(C_val);
      const H = H_val.endsWith('deg') ? parseFloat(H_val) : parseFloat(H_val);

      let alpha = 1;
      if (A_val) {
        alpha = A_val.endsWith('%') ? parseFloat(A_val) / 100 : parseFloat(A_val);
      }

      // OKLCH to OKLAB
      const h_rad = (H * Math.PI) / 180;
      const a = C * Math.cos(h_rad);
      const b = C * Math.sin(h_rad);

      // OKLAB to LMS
      const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
      const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
      const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

      // Non-linear to Linear LMS
      const l = l_ * l_ * l_;
      const m = m_ * m_ * m_;
      const s = s_ * s_ * s_;

      // Linear LMS to Linear sRGB
      const r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

      // Linear sRGB to standard sRGB (Gamma correction)
      const toSRGB = (c: number) => {
        return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
      };

      const rgbR = Math.round(Math.max(0, Math.min(1, toSRGB(r_lin))) * 255);
      const rgbG = Math.round(Math.max(0, Math.min(1, toSRGB(g_lin))) * 255);
      const rgbB = Math.round(Math.max(0, Math.min(1, toSRGB(b_lin))) * 255);

      if (alpha === 1) {
        return `rgb(${rgbR}, ${rgbG}, ${rgbB})`;
      } else {
        return `rgba(${rgbR}, ${rgbG}, ${rgbB}, ${alpha})`;
      }
    } catch (err) {
      console.warn("Failed oklchToRgb conversion for", oklchStr, err);
      return null;
    }
  };

  const oklabToRgb = (oklabStr: string): string | null => {
    try {
      const regex = /oklab\(\s*([\d\.]+%?)[,\s]+([\-\d\.]+)[,\s]+([\-\d\.]+)(?:\s*[\/\s,]\s*([\d\.]+%?))?\s*\)/i;
      const match = regex.exec(oklabStr);
      if (!match) return null;

      const L_val = match[1];
      const a_val = match[2];
      const b_val = match[3];
      const A_val = match[4];

      const L = L_val.endsWith('%') ? parseFloat(L_val) / 100 : parseFloat(L_val);
      const a = parseFloat(a_val);
      const b = parseFloat(b_val);

      let alpha = 1;
      if (A_val) {
        alpha = A_val.endsWith('%') ? parseFloat(A_val) / 100 : parseFloat(A_val);
      }

      // OKLAB to LMS
      const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
      const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
      const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

      // Non-linear to Linear LMS
      const l = l_ * l_ * l_;
      const m = m_ * m_ * m_;
      const s = s_ * s_ * s_;

      // Linear LMS to Linear sRGB
      const r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

      const toSRGB = (c: number) => {
        return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
      };

      const rgbR = Math.round(Math.max(0, Math.min(1, toSRGB(r_lin))) * 255);
      const rgbG = Math.round(Math.max(0, Math.min(1, toSRGB(g_lin))) * 255);
      const rgbB = Math.round(Math.max(0, Math.min(1, toSRGB(b_lin))) * 255);

      if (alpha === 1) {
        return `rgb(${rgbR}, ${rgbG}, ${rgbB})`;
      } else {
        return `rgba(${rgbR}, ${rgbG}, ${rgbB}, ${alpha})`;
      }
    } catch (err) {
      console.warn("Failed oklabToRgb conversion for", oklabStr, err);
      return null;
    }
  };

  const replaceColorsInCssText = (cssText: string): string => {
    if (!cssText) return "";
    
    // 1. Process character-by-character to perfectly capture matching parens for complex and nested oklch/oklab/color-mix functions
    let result = "";
    let i = 0;
    const n = cssText.length;
    
    while (i < n) {
      const remaining6 = cssText.substring(i, i + 6).toLowerCase();
      const remaining10 = cssText.substring(i, i + 10).toLowerCase();
      
      if (remaining6 === "oklch(") {
        const start = i;
        i += 6;
        let depth = 1;
        while (i < n && depth > 0) {
          if (cssText[i] === "(") depth++;
          else if (cssText[i] === ")") depth--;
          i++;
        }
        const fullExpr = cssText.substring(start, i);
        const converted = oklchToRgb(fullExpr);
        // Fallback to a solid soft blush pink color instead of keeping the crashing oklch syntax
        result += converted || "rgb(244, 114, 182)";
      } else if (remaining6 === "oklab(") {
        const start = i;
        i += 6;
        let depth = 1;
        while (i < n && depth > 0) {
          if (cssText[i] === "(") depth++;
          else if (cssText[i] === ")") depth--;
          i++;
        }
        const fullExpr = cssText.substring(start, i);
        const converted = oklabToRgb(fullExpr);
        // Fallback to a solid soft blush pink color instead of keeping the crashing oklab syntax
        result += converted || "rgb(244, 114, 182)";
      } else if (remaining10 === "color-mix(") {
        const start = i;
        i += 10;
        let depth = 1;
        while (i < n && depth > 0) {
          if (cssText[i] === "(") depth++;
          else if (cssText[i] === ")") depth--;
          i++;
        }
        // color-mix behaves unstable in html2canvas, replace with soft blush pink/transparent fallback
        result += "rgba(244, 114, 182, 0.15)";
      } else {
        result += cssText[i];
        i++;
      }
    }
    
    // 2. Clean up any other potential instances of "in oklab" or "in oklch" inside gradient functions which crash html2canvas's parser
    result = result.replace(/\bin\s+oklab\b/gi, "");
    result = result.replace(/\bin\s+oklch\b/gi, "");
    
    return result;
  };

  const sanitizeStylesheetsForHtml2Canvas = (clonedDoc: Document) => {
    try {
      // 1. Sanitize standard <style> tags content inside the cloned doc
      clonedDoc.querySelectorAll("style").forEach((style) => {
        try {
          const cssText = style.innerHTML || "";
          if (cssText.includes("oklch") || cssText.includes("oklab") || cssText.includes("color-mix")) {
            style.innerHTML = replaceColorsInCssText(cssText);
          }
        } catch (styleErr) {
          console.warn("Failed to sanitize style innerHTML", styleErr);
        }
      });

      // 2. Inline and sanitize external stylesheets to avoid CORS/loading parse failures
      const rawSheets: string[] = [];
      Array.from(document.styleSheets).forEach((sheet) => {
        try {
          const rules = sheet.cssRules || sheet.rules;
          if (rules) {
            const rulesText = Array.from(rules)
              .map((r) => r.cssText)
              .join("\n");
            rawSheets.push(rulesText);
          }
        } catch (sheetErr) {
          console.warn("Failed to read external style rules", sheetErr);
        }
      });

      if (rawSheets.length > 0) {
        // Remove active <link> stylesheets inside cloned doc so they aren't parsed by html2canvas again
        clonedDoc.querySelectorAll("link[rel='stylesheet']").forEach((link) => {
          try {
            link.remove();
          } catch (e) {}
        });

        // Setup clean fallback stylesheet
        const combinedCss = replaceColorsInCssText(rawSheets.join("\n"));
        const customStyle = clonedDoc.createElement("style");
        customStyle.innerHTML = combinedCss;
        clonedDoc.head.appendChild(customStyle);
      }

      // 3. Clean inline style attributes for extra safety
      clonedDoc.querySelectorAll("[style]").forEach((el) => {
        try {
          const styleAttr = el.getAttribute("style") || "";
          if (styleAttr.includes("oklch") || styleAttr.includes("oklab") || styleAttr.includes("color-mix")) {
            el.setAttribute("style", replaceColorsInCssText(styleAttr));
          }
        } catch (elStyleErr) {}
      });
    } catch (err) {
      console.warn("Global stylesheet sanitization failed", err);
    }
  };

  // Helper to customize the cloned document elements for unclipped, presentation-ready widescreen render
  const handleOnCloneExport = (clonedDoc: Document) => {
    sanitizeStylesheetsForHtml2Canvas(clonedDoc);

    const clonedContainer = clonedDoc.getElementById("schedule-export-container");
    if (clonedContainer) {
      // Force clean, fixed horizontal wide size so it renders identically to high-res widescreen viewport
      clonedContainer.style.width = "1120px";
      clonedContainer.style.maxWidth = "none";
      clonedContainer.style.boxShadow = "none";
      clonedContainer.style.borderRadius = "14px";
      clonedContainer.style.border = "1px solid #fbcfe8"; // elegant blush pink border matching theme
      clonedContainer.style.backgroundColor = "#ffffff";
      clonedContainer.style.padding = "24px";

      // Fully expand all overflow containers inside the cloned element so html2canvas captures entire tables
      const scrollContainers = clonedContainer.querySelectorAll(".overflow-x-auto");
      scrollContainers.forEach((el) => {
        if (el instanceof HTMLElement) {
          el.style.overflow = "visible";
          el.style.overflowX = "visible";
          el.style.width = "100%";
          el.style.maxWidth = "none";
        }
      });

      // Force the table itself to take 100% of the wide container size
      const table = clonedContainer.querySelector("table");
      if (table instanceof HTMLElement) {
        table.style.width = "100%";
        table.style.minWidth = "100%";
      }

      // Hide all "+", "Add", or "Hapus" buttons inside empty cells to produce clean printed text
      const emptyPluses = clonedContainer.querySelectorAll(".empty-cell-plus");
      emptyPluses.forEach((el) => {
        if (el instanceof HTMLElement) {
          el.style.display = "none";
        }
      });

      // Force the bottom metadata and pantry section to lay out side-by-side (12 columns)
      const bottomMetaGrid = clonedContainer.querySelector("#bottom-meta-grid") as HTMLElement;
      if (bottomMetaGrid) {
        bottomMetaGrid.style.display = "grid";
        bottomMetaGrid.style.gridTemplateColumns = "repeat(12, minmax(0, 1fr))";
        bottomMetaGrid.style.gap = "16px";
        bottomMetaGrid.style.width = "100%";
      }

      const mottoBoxContainer = clonedContainer.querySelector("#motto-box-container") as HTMLElement;
      if (mottoBoxContainer) {
        mottoBoxContainer.style.gridColumn = "span 4 / span 4";
      }

      const pantryListContainer = clonedContainer.querySelector("#pantry-list-container") as HTMLElement;
      if (pantryListContainer) {
        pantryListContainer.style.gridColumn = "span 8 / span 8";
      }

      // Force pantry schedule list of days to style horizontally in 7 columns
      const pantryDaysGrid = clonedContainer.querySelector("#pantry-days-grid") as HTMLElement;
      if (pantryDaysGrid) {
        pantryDaysGrid.style.display = "grid";
        pantryDaysGrid.style.gridTemplateColumns = "repeat(7, minmax(0, 1fr))";
        pantryDaysGrid.style.gap = "10px";
        pantryDaysGrid.style.width = "100%";
      }
    }
  };

  // Export clean layout image
  const handleExportJpg = async () => {
    const container = document.getElementById("schedule-export-container");
    if (!container) {
      triggerToast("Gagal menemukan elemen target ekspor.", "error");
      return;
    }

    try {
      triggerToast("Sedang menyiapkan cetakan gambar...", "info");
      await new Promise((resolve) => setTimeout(resolve, 350));

      let canvas;
      try {
        canvas = await html2canvas(container, {
          scale: 2.0, // Highly crisp quality
          useCORS: true,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: true,
          onclone: (clonedDoc) => {
            handleOnCloneExport(clonedDoc);
          }
        });
      } catch (errFirst) {
        console.warn("First html2canvas attempt failed, trying fallback...", errFirst);
        canvas = await html2canvas(container, {
          scale: 2.0,
          useCORS: false,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: true,
          onclone: (clonedDoc) => {
            handleOnCloneExport(clonedDoc);
          }
        });
      }

      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const filename = `ROSTER-XXI-QBIG-${selectedWeek}.jpg`;

      setExportPreview({
        type: "jpg",
        dataUrl: imgData,
        filename
      });

      // Try automatic download as well (might be blocked in iframe but works in full tab)
      try {
        const link = document.createElement("a");
        link.download = filename;
        link.href = imgData;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        triggerToast("Gambar JPG berhasil dibuat & diunduh!", "success");
      } catch (dlErr) {
        console.warn("Automatic download block detected, using modal instead.", dlErr);
        triggerToast("Roster berhasil diekspor! Silakan simpan melalui jendela pratinjau.", "info");
      }
    } catch (err) {
      console.error(err);
      triggerToast(`Gagal mengekspor gambar: ${err instanceof Error ? err.message : String(err)}`, "error");
    }
  };

  // Export clean landscape PDF document
  const handleExportPdf = async () => {
    const container = document.getElementById("schedule-export-container");
    if (!container) {
      triggerToast("Gagal menemukan elemen target ekspor.", "error");
      return;
    }

    try {
      triggerToast("Sedang menyusun lembar PDF lanskap...", "info");
      await new Promise((resolve) => setTimeout(resolve, 350));

      let canvas;
      try {
        canvas = await html2canvas(container, {
          scale: 2.0,
          useCORS: true,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: true,
          onclone: (clonedDoc) => {
            handleOnCloneExport(clonedDoc);
          }
        });
      } catch (errFirst) {
        console.warn("First html2canvas attempt failed, trying fallback...", errFirst);
        canvas = await html2canvas(container, {
          scale: 2.0,
          useCORS: false,
          allowTaint: true,
          backgroundColor: "#ffffff",
          logging: true,
          onclone: (clonedDoc) => {
            handleOnCloneExport(clonedDoc);
          }
        });
      }

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const imageRatio = canvasHeight / canvasWidth;

      const fittedImageWidth = pdfWidth - 12; // Precise margins around document
      const fittedImageHeight = fittedImageWidth * imageRatio;

      const topPosition = (pdfHeight - fittedImageHeight) / 2;

      pdf.addImage(
        imgData,
        "PNG",
        6,
        topPosition > 0 ? topPosition : 6,
        fittedImageWidth,
        fittedImageHeight
      );

      const filename = `ROSTER-XXI-QBIG-${selectedWeek}.pdf`;
      const pdfDataUrl = pdf.output("datauristring");

      setExportPreview({
        type: "pdf",
        dataUrl: pdfDataUrl,
        filename
      });

      // Try automatic download
      try {
        pdf.save(filename);
        triggerToast("Dokumen PDF berhasil dibuat & diunduh!", "success");
      } catch (dlErr) {
        console.warn("Automatic PDF download blocked, showing modal instead", dlErr);
        triggerToast("PDF berhasil dibuat! Silakan buka di Tab Baru untuk menyimpan.", "info");
      }
    } catch (err) {
      console.error(err);
      triggerToast(`Gagal merangkai PDF: ${err instanceof Error ? err.message : String(err)}`, "error");
    }
  };

  // Export clean Excel/CSV file with pure roster table data
  const handleExportCsv = () => {
    try {
      if (!scheduleData || !scheduleData.rows) {
        triggerToast("Data jadwal tidak ditemukan untuk diekspor.", "error");
        return;
      }

      triggerToast("Membuat dokumen CSV...", "info");

      let csvContent = "";
      csvContent += `"SCHEDULE ALL DIVISION - QBIG XXI"\r\n`;
      csvContent += `"PERIODE KERJA: ${scheduleData.period || ""}"\r\n\r\n`;

      // Table Headers
      const headers = ["NAMA", "DIVISI", "TIM", "SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];
      csvContent += headers.map(h => `"${h}"`).join(",") + "\r\n";

      // Table Rows
      scheduleData.rows.forEach(row => {
        const dCells = row.days.map(d => d || "-");
        const rowCells = [
          row.name,
          row.division,
          row.team || "LAIN-LAIN",
          ...dCells
        ];
        csvContent += rowCells.map(c => `"${c.replace(/"/g, '""')}"`).join(",") + "\r\n";
      });

      // Add Pantry cleaning schedules below
      if (scheduleData.pantry && scheduleData.pantry.length > 0) {
        csvContent += "\r\n";
        csvContent += `"PETUGAS PANTRY CLEANING"\r\n`;
        scheduleData.pantry.forEach(p => {
          const assigneesStr = p.assignees && p.assignees.length > 0 ? p.assignees.join(" & ") : "Belum ada petugas";
          csvContent += `"${p.day}","${assigneesStr.replace(/"/g, '""')}"\r\n`;
        });
      }

      // Add Motto Note
      if (scheduleData.note) {
        csvContent += "\r\n";
        csvContent += `"MOTTO BERSAMA","${scheduleData.note.replace(/"/g, '""')}"\r\n`;
      }

      // Create blob with UTF-8 BOM so Excel opens with proper character encoding immediately
      const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `ROSTER-XXI-QBIG-${selectedWeek}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      triggerToast("Roster berhasil diunduh sebagai tabel CSV!", "success");
    } catch (err) {
      console.error(err);
      triggerToast("Gagal mengunduh tabel CSV.", "error");
    }
  };

  // Loading indicator screen
  if (loading && !scheduleData) {
    return (
      <div className="min-h-screen bg-[#fff6f6] flex flex-col items-center justify-center p-6 text-slate-800">
        <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-pink-100 p-8 shadow-sm max-w-sm text-center space-y-4">
          <div className="relative w-10 h-10 mx-auto">
            <span className="absolute inset-0 rounded-full border-4 border-pink-100 animate-pulse"></span>
            <span className="absolute inset-x-0 bottom-0 top-0 rounded-full border-4 border-pink-500 border-t-transparent animate-spin"></span>
          </div>
          <div>
            <h3 className="font-extrabold text-slate-700 text-sm">Menghubungkan Server</h3>
            <p className="text-[11px] text-stone-500 mt-1">Mengambil data roster kalender QBIG XXI...</p>
          </div>
        </div>
      </div>
    );
  }

  // Error screen
  if (error || !scheduleData) {
    return (
      <div className="min-h-screen bg-[#fff6f6] flex flex-col items-center justify-center p-6">
        <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-pink-200 p-8 shadow-md max-w-sm text-center space-y-4">
          <div className="inline-flex p-3 bg-rose-50 text-rose-600 rounded-full">
            <ShieldAlert size={26} />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-800 text-base">Gagal Membuka Jadwal</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {error || "Rencana jadwal tidak dapat dicapai."}
            </p>
          </div>
          <button
            onClick={() => loadSchedule(selectedWeek)}
            className="w-full py-2 bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs rounded-xl transition"
          >
            Segarkan Koneksi
          </button>
        </div>
      </div>
    );
  }

  const activeCellRow = activeCell ? scheduleData.rows.find((r) => r.id === activeCell.rowId) : null;
  const activeCellDayLabel = activeCell ? ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"][activeCell.dayIndex] : "";

  return (
    <div className="min-h-screen dynamic-pastel-gradient px-3 py-6 sm:px-6 md:py-8 transition-all font-sans antialiased text-stone-850">
      
      {/* Dynamic Style Wrapper for Spacious Viewport limits: Fluid screen width */}
      <div className="w-full max-w-full xl:px-4 mx-auto space-y-4">

        {/* Floating Notification Toast */}
        {toast && (
          <div
            className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-2xl border shadow-sm max-w-[340px] animate-fade-in ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-100 text-emerald-800"
                : toast.type === "error"
                ? "bg-rose-50 border-rose-100 text-rose-700"
                : "bg-pink-50 border-pink-100 text-pink-800"
            }`}
          >
            <AlertCircle size={15} className="shrink-0 text-pink-500" />
            <span className="text-[11px] font-bold leading-tight">{toast.message}</span>
          </div>
        )}

        {/* Header Dashboard Control Panel */}
        <header className="relative z-30 bg-white/85 backdrop-blur-md rounded-3xl border border-pink-100 p-3 md:p-4.5 shadow-sm flex flex-row items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            {/* Title Pairings */}
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm md:text-lg font-black text-[#800020] md:text-slate-800 tracking-wider font-sans select-none">
                QBIG XXI SCHEDULE
              </h1>
            </div>

            {/* Subtitle Information - Hidden on Mobile */}
            <div className="text-[11px] text-stone-500 font-bold hidden md:flex items-center gap-1">
              <span>Periode Aktif:</span>
              <span className="text-pink-600 font-black tracking-wide border-b border-pink-200">
                {scheduleData.period}
              </span>
            </div>
          </div>

          {/* Action Tools: Lock toggle, PDF export, Manuals - Right Aligned and Compacted */}
          <div className="flex items-center gap-1.5 md:gap-2 ml-auto shrink-0">
            {/* Real-time shift statistics button */}
            <button
              onClick={() => setIsStatsModalOpen(true)}
              className="flex items-center gap-1.5 py-1.5 px-2.5 md:px-3 border border-pink-100 bg-rose-50/50 hover:bg-rose-50 text-rose-900 rounded-xl text-[10px] md:text-xs font-bold transition shadow-3xs cursor-pointer select-none"
              title="Statistik & Analisis Shift Kerja"
            >
              <BarChart3 size={13} className="shrink-0 text-[#800020]" />
              <span className="hidden md:inline">Statistik Shift</span>
            </button>

            {/* Instruction manual */}
            <button
              onClick={() => setShowGuideModal(true)}
              className="flex items-center gap-1 py-1.5 px-2.5 md:px-3 border border-pink-100 bg-white hover:bg-pink-50/35 rounded-xl text-[10px] md:text-xs font-bold text-[#800020] transition cursor-pointer"
              title="Petunjuk Penggunaan"
            >
              <HelpCircle size={13} className="shrink-0" />
              <span className="hidden md:inline">Petunjuk</span>
            </button>

            {/* Toggle security lock block */}
            <button
              onClick={() => setIsLockModalOpen(true)}
              className={`flex items-center gap-1 py-1.5 px-2.5 md:px-3.5 rounded-xl text-[10px] md:text-xs font-bold border transition ${
                scheduleData.locked
                  ? "bg-rose-500 text-white border-rose-500 hover:bg-rose-600"
                  : "bg-emerald-50 text-emerald-800 border-emerald-100 hover:bg-emerald-100/50"
              }`}
              title={scheduleData.locked ? "Jadwal Dikunci" : "Buka Edit"}
            >
              {scheduleData.locked ? (
                <>
                  <LockKeyhole size={13} className="shrink-0" />
                  <span className="hidden md:inline">Jadwal Dikunci</span>
                </>
              ) : (
                <>
                  <Unlock size={13} className="shrink-0" />
                  <span className="hidden md:inline">Buka Edit</span>
                </>
              )}
            </button>

            {/* Combined Download JPG and PDF Selector Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsDownloadDropdownOpen(!isDownloadDropdownOpen)}
                className="flex items-center gap-1.5 py-1.5 px-2.5 md:px-3.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-[10px] md:text-xs font-bold transition shadow-3xs cursor-pointer select-none"
                title="Unduh Jadwal"
              >
                <Download size={13} className="shrink-0" />
                <span className="hidden md:inline">Unduh Jadwal</span>
                <span className="text-[9px] opacity-90 ml-0.5 hidden md:inline">▼</span>
              </button>

              {isDownloadDropdownOpen && (
                <>
                  <div
                     className="fixed inset-0 z-40"
                     onClick={() => setIsDownloadDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-44 bg-white border border-pink-100 rounded-xl shadow-lg py-1 z-50 animate-fade-in text-xs">
                    <button
                      onClick={() => {
                        setIsDownloadDropdownOpen(false);
                        handleExportJpg();
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-pink-50/50 font-bold text-slate-750 flex items-center gap-2 cursor-pointer transition"
                    >
                      <FileImage size={13} className="text-pink-500 shrink-0" />
                      <span>Unduh JPG (Gambar)</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsDownloadDropdownOpen(false);
                        handleExportPdf();
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-pink-50/50 font-bold text-slate-750 flex items-center gap-2 cursor-pointer transition border-t border-pink-50"
                    >
                      <FileText size={13} className="text-pink-500 shrink-0" />
                      <span>Cetak PDF (Dokumen)</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsDownloadDropdownOpen(false);
                        handleExportCsv();
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-pink-50/50 font-bold text-slate-750 flex items-center gap-2 cursor-pointer transition border-t border-pink-50"
                    >
                      <FileSpreadsheet size={13} className="text-pink-500 shrink-0" />
                      <span>Unduh Excel (Tabel/CSV)</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic & Gorgeous Multi-Week Navigation Bar (Pastel Sweet) */}
        <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-pink-100 p-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 select-none">
          {/* Week Selector Dropdown + Arrow controls */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            <button
              onClick={() => navigateWeek("prev")}
              className="p-1.5 rounded-xl border border-pink-100 hover:bg-pink-50/50 text-pink-600 transition"
              title="Seminggu Sebelumnya"
            >
              <ArrowLeft size={14} />
            </button>

            {/* Beautiful Custom Dropdown Selection */}
            <select
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              className="px-3 py-1 bg-pink-50/40 hover:bg-pink-50/80 text-pink-900 border border-pink-100 rounded-xl text-xs font-extrabold focus:outline-hidden transition"
            >
              {weeksList.map((w) => (
                <option key={w.weekId} value={w.weekId}>
                  {w.period}
                </option>
              ))}
            </select>

            <button
              onClick={() => navigateWeek("next")}
              className="p-1.5 rounded-xl border border-pink-100 hover:bg-pink-50/50 text-pink-600 transition"
              title="Seminggu Sesudahnya"
            >
              <ArrowRight size={14} />
            </button>

            {!scheduleData.locked && (
              <button
                onClick={handleCopyPreviousWeekShifts}
                className="flex items-center gap-1 py-1.5 px-3 rounded-xl border border-pink-100 hover:bg-pink-50/45 text-pink-700 bg-pink-50/10 text-[10px] md:text-[11px] font-black transition cursor-pointer shadow-3xs ml-1 select-none"
                title="Salin seluruh Roster Shift & Pantry dari minggu sebelumnya ke draf aktif"
              >
                <Copy size={12} className="shrink-0 text-pink-600" />
                <span>Salin Roster Minggu Lalu</span>
              </button>
            )}
          </div>

          {/* Direct Indonesian Date Picker aligned to Monday */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <span className="text-[10px] font-extrabold text-stone-500 uppercase tracking-widest hidden md:inline">
              Cari Kalender:
            </span>
            <input
              type="date"
              onChange={(e) => handleCustomCalendarSelect(e.target.value)}
              className="px-2 py-1 border border-pink-100 bg-white rounded-xl text-[11px] font-bold text-slate-700 outline-hidden focus:ring-1 focus:ring-pink-300 transition w-full sm:w-[130px]"
            />
          </div>
        </div>

        {/* Security Warning Banner if locked completely */}
        {scheduleData.locked && (
          <div className="bg-rose-50 border border-rose-100 rounded-2xl p-3 flex items-start gap-2 text-[11px] text-rose-800 select-none shadow-3xs animate-fade-in">
            <Lock size={15} className="shrink-0 mt-0.5 text-rose-600" />
            <div>
              <p className="font-bold text-rose-950">Roster Telah Dikunci Admin (Hak Akses Terbatas)</p>
              <p className="mt-0.5 leading-normal opacity-90">
                Seluruh data shift kerja dan pantry telah disahkan dan tidak dapat dirubah oleh siapapun tanpa otorisasi kunci. Silahkan hubungi Admin untuk melakukan otorisasi pin verifikasi demi mengaktifkan kembali kolom pengisian draf.
              </p>
            </div>
          </div>
        )}

        {/* CONTAINER FOR EXPORT EXCLUSIVES */}
        <div
          id="schedule-export-container"
          className="p-4 sm:p-5 bg-white rounded-3xl border border-pink-150 shadow-md space-y-4"
        >
          {/* Header watermark in print file */}
          <div className="text-center py-2 border-b border-pink-50/50 select-none">
            <h2 className="text-base font-black tracking-widest text-[#800020] uppercase font-sans">
              SCHEDULE ALL DIVISION • QBIG XXI
            </h2>
            <p className="text-[10px] font-bold text-stone-500 tracking-wider mt-0.5 uppercase">
              PERIODE KERJA: {scheduleData.period}
            </p>
          </div>

          {/* Main Roster Schedule Table */}
          <ScheduleTable
            rows={scheduleData.rows}
            locked={scheduleData.locked}
            weekId={selectedWeek}
            holidays={scheduleData.holidays}
            holidayNames={scheduleData.holidayNames}
            onCellClick={(rowId, dayIndex) => {
              if (scheduleData.locked) {
                triggerToast("Data telah dikunci admin! Hubungi penanggung jawab untuk membuka kunci sebelum mengedit.", "error");
                return;
              }
              setActiveCell({ rowId, dayIndex });
            }}
            onDeleteRow={(id) => {
              if (scheduleData.locked) {
                triggerToast("Tidak bisa menghapus staff saat data dikunci.", "error");
                return;
              }
              handleDeleteRow(id);
            }}
            onAddRowClick={() => {
              if (scheduleData.locked) {
                triggerToast("Tidak bisa menambah staff saat data dikunci.", "error");
                return;
              }
              setIsAddMemberOpen(true);
            }}
            onEditRowClick={(row) => {
              if (scheduleData.locked) {
                triggerToast("Tidak bisa mengedit staff saat data dikunci.", "error");
                return;
              }
              setSelectedMemberToEdit(row);
              setIsEditMemberOpen(true);
            }}
          />

          {/* Bottom Motive & Cleaning schedules */}
          <div id="bottom-meta-grid" className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1">
            
            {/* Motto Box (Indonesian) */}
            <div id="motto-box-container" className="md:col-span-4 bg-[#fffbfb] rounded-2xl border border-pink-100 p-4 flex flex-col justify-between shadow-3xs transition hover:shadow-2xs">
              <div className="space-y-2">
                <div className="text-[9px] font-black tracking-widest text-[#800020] uppercase">
                  Motto Bersama
                </div>
                {isEditingNote && !scheduleData.locked ? (
                  <div className="space-y-1.5">
                    <textarea
                      value={tempNote}
                      onChange={(e) => setTempNote(e.target.value)}
                      placeholder="Masukkan draf kutipan..."
                      rows={2}
                      className="w-full p-2 text-xs text-stone-750 bg-white border border-pink-100 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-pink-300 font-medium"
                    />
                    <div className="flex gap-1 justify-end">
                      <button
                        onClick={handleSaveNote}
                        className="px-2 py-0.5 bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold rounded-lg transition"
                      >
                        Simpan
                      </button>
                      <button
                        onClick={() => {
                          setTempNote(scheduleData.note);
                          setIsEditingNote(false);
                        }}
                        className="px-2 py-0.5 bg-stone-100 text-stone-705 text-[10px] font-extrabold rounded-lg transition"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="group relative">
                    <p className="text-xs font-black text-emerald-800 italic leading-relaxed pr-5">
                      "{scheduleData.note || "Bagus 1, Bagus Semuaa."}"
                    </p>
                    {!scheduleData.locked && (
                      <button
                        onClick={() => setIsEditingNote(true)}
                        data-html2canvas-ignore="true"
                        className="absolute right-0 top-0 p-1 text-stone-400 hover:text-pink-600 opacity-0 group-hover:opacity-100 transition rounded"
                        title="Ubah Motto"
                      >
                        <Edit2 size={10} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="text-[8.5px] text-stone-400 font-bold mt-4 tracking-wider uppercase select-none">
                Developed By Technical QBIG XXI - 2026 Alright Reserved
              </div>
            </div>

            {/* Pantry List on right */}
            <div id="pantry-list-container" className="md:col-span-8">
              <PantrySchedule
                pantry={scheduleData.pantry}
                locked={scheduleData.locked}
                rows={scheduleData.rows}
                onUpdatePantry={(updated) => {
                  if (scheduleData.locked) {
                    triggerToast("Tugas pantry tidak dapat dirubah saat jadwal terkunci.", "error");
                    return;
                  }
                  handlePantryUpdate(updated);
                }}
              />
            </div>
          </div>
        </div>

        {/* Footer info logs */}
        <footer className="text-center py-2 text-stone-400 text-[10px] font-bold tracking-wider uppercase select-none leading-relaxed">
          <p>
            Developed By Technical QBIG XXI - 2026 Alright Reserved
          </p>
        </footer>
      </div>

      {/* ADMIN SECURITY LOCK MODAL */}
      <LockModal
        isOpen={isLockModalOpen}
        onClose={() => setIsLockModalOpen(false)}
        currentLockedState={scheduleData?.locked || false}
        onToggleLock={handleToggleLock}
      />

      {/* SHIFT OPTION CONFIGURATOR SELECTOR MODAL */}
      {activeCell && activeCellRow && (
        <ShiftSelectorModal
          isOpen={true}
          onClose={() => setActiveCell(null)}
          onSelect={handleShiftSelect}
          currentValue={activeCellRow.days[activeCell.dayIndex]}
          name={activeCellRow.name}
          dayName={activeCellDayLabel}
          division={activeCellRow.division}
        />
      )}

      {/* MEMBER ENROLLMENT MODAL */}
      <AddMemberModal
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        onAdd={handleAddMember}
      />

      {/* GENERAL MANUAL GUIDE MODAL */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs select-none">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-pink-100 overflow-hidden transform transition-all text-xs text-stone-750">
            <div className="px-5 py-3 border-b border-pink-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-1.5">
                <Settings className="text-pink-600" size={16} />
                <h3 className="font-extrabold text-slate-800 text-xs">Petunjuk Penggunaan & Bantuan</h3>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 transition"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-3.5 max-h-[380px] overflow-y-auto leading-relaxed text-stone-650">
              <section className="space-y-1">
                <h4 className="font-extrabold text-pink-600 text-[11px] uppercase tracking-wide">📝 Cara Mengisi & Mengedit Jadwal</h4>
                <ol className="list-decimal pl-4.5 space-y-1 text-slate-700">
                  <li><strong>Pastikan Kunci Terbuka:</strong> Periksa tombol status edit di header. Jika sedang terkunci, minta verifikasi sandi admin untuk membukanya.</li>
                  <li><strong>Pilih Sel Hari:</strong> Klik langsung pada sel kosong berikon <strong className="text-pink-500 font-bold">+</strong> atau sel shift kerja staff pada hari yang ingin Anda atur.</li>
                  <li><strong>Pilih Shift Kerja:</strong> Pilih dari daftar shift yang direkomendasikan divisi staff, gunakan preset divisi lain, atau masukkan shift/jam kustom Anda sendiri pada kolom isian.</li>
                  <li><strong>Simpan Otomatis:</strong> Jadwal otomatis disimpan di database server seketika setelah Anda memilih atau menyimpan nilai baru.</li>
                </ol>
              </section>

              <section className="space-y-0.5">
                <h4 className="font-extrabold text-pink-600 text-[11px] uppercase tracking-wide">🔒 Otorisasi Kunci Admin</h4>
                <p>
                  Seluruh roster kerja, daftar petugas kebersihan pantry harian, serta penambahan/penghapusan staff dapat dikunci rapat oleh Admin untuk mencegah manipulasi data yang telah disetujui. Gunakan token otorisasi tersendiri untuk membuka kembali.
                </p>
              </section>

              <section className="space-y-0.5">
                <h4 className="font-extrabold text-pink-600 text-[11px] uppercase tracking-wide">📅 Navigasi Kalender Rinci</h4>
                <p>
                  Gunakan menu dropdown pengubah minggu di bilah navigasi atas untuk berpindah dari minggu lalu ke minggu depan. Dan fitur <strong>Cari Kalender</strong> memungkinkan pemilihan sembarang tanggal dari masa lalu/mendatang, otomatis menyelaraskan jadwal draf baru!
                </p>
              </section>

              <section className="space-y-0.5">
                <h4 className="font-extrabold text-pink-600 text-[11px] uppercase tracking-wide">🌺 Warna Pastel & Hari Besar</h4>
                <p>
                  Sistem otomatis melacak dan mengkontraskan hari libur nasional Indonesia (Hari Besar / Tanggal Merah) dengan memberikan bingkai soft-rose dan spanduk festival yang didesain manis.
                </p>
              </section>

              <section className="space-y-0.5">
                <h4 className="font-extrabold text-pink-600 text-[11px] uppercase tracking-wide">📂 Pembuatan Rantai Jadwal Cerdas</h4>
                <p>
                  Tiap kali minggu baru yang belum pernah diisi dibuka, tracker cerdas akan otomatis menyalin nama staf, tim, dan tugas terakhir dari database, namun mengosongkan draf shift kerja agar mempermudah draf ulang!
                </p>
              </section>
            </div>

            <div className="p-3 bg-slate-50 border-t border-pink-100 flex justify-end">
              <button
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-1.5 bg-pink-600 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl hover:bg-pink-700 transition"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REAL-TIME ONLINE USERS TICKER */}
      <ActiveUsersTicker />

      {/* ANALYTICS & EXTRA STATS OVERVIEW PANEL */}
      <ShiftStatsModal
        isOpen={isStatsModalOpen}
        onClose={() => setIsStatsModalOpen(false)}
        rows={scheduleData.rows}
        weekPeriod={scheduleData.period}
      />

      {/* EDIT MEMBER PROFILE MODAL */}
      <EditMemberModal
        isOpen={isEditMemberOpen}
        onClose={() => {
          setIsEditMemberOpen(false);
          setSelectedMemberToEdit(null);
        }}
        onEdit={handleEditMember}
        member={selectedMemberToEdit}
      />

      {/* FLOATING SCHEDULE ASSIGNEE NOTIFICATION DRAWER / WIDGET */}
      <WhoIsWorkingToday rows={scheduleData.rows} weekPeriod={scheduleData.period} />

      {/* EXPORT PREVIEW BACKUP SCREEN MODAL */}
      {exportPreview && (
        <ExportPreviewModal
          isOpen={true}
          onClose={() => setExportPreview(null)}
          type={exportPreview.type}
          dataUrl={exportPreview.dataUrl}
          filename={exportPreview.filename}
        />
      )}

    </div>
  );
}
