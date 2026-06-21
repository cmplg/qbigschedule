import React, { useEffect, useState, useMemo } from "react";
import { doc, setDoc, deleteDoc, onSnapshot, collection } from "firebase/firestore";
import { db } from "../firebase";
import { Users } from "lucide-react";

interface OnlineUser {
  id: string;
  os: string;
  browser: string;
  lastActive: number;
}

const SESSION_KEY = "qbig_ticker_session_id";
let memoizedSessionId = "";

function getSessionId(): string {
  if (memoizedSessionId) return memoizedSessionId;
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = "session-" + Math.random().toString(36).substring(2, 10);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    memoizedSessionId = id;
    return id;
  } catch (e) {
    const id = "session-" + Math.random().toString(36).substring(2, 10);
    memoizedSessionId = id;
    return id;
  }
}

function getDeviceDetails() {
  const ua = navigator.userAgent;
  let os = "Perangkat Lain";
  let browser = "Browser";

  // OS Detection
  if (/Android/i.test(ua)) {
    os = "Android";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = "iOS";
  } else if (/Windows/i.test(ua)) {
    os = "Windows";
  } else if (/Macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  // Browser Detection
  if (/Chrome/i.test(ua) && !/Edge|Edg|OPR|Opera/i.test(ua)) {
    browser = "Chrome";
  } else if (/Safari/i.test(ua) && !/Chrome|CriOS/i.test(ua)) {
    browser = "Safari";
  } else if (/Firefox/i.test(ua)) {
    browser = "Firefox";
  } else if (/Edge|Edg/i.test(ua)) {
    browser = "Edge";
  } else if (/OPR|Opera/i.test(ua)) {
    browser = "Opera";
  }

  return { os, browser };
}

export const ActiveUsersTicker: React.FC = () => {
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const mySessionId = useMemo(() => getSessionId(), []);

  // 1. Keep-alive loop to notify Firestore database that this session is still online
  useEffect(() => {
    const { os, browser } = getDeviceDetails();
    const docRef = doc(db, "presences", mySessionId);

    const updatePresence = async () => {
      try {
        await setDoc(docRef, {
          id: mySessionId,
          os,
          browser,
          lastActive: Date.now()
        });
      } catch (e) {
        console.warn("Failed to register presence update:", e);
      }
    };

    updatePresence();
    const interval = setInterval(updatePresence, 15000);

    const handleCleanup = async () => {
      clearInterval(interval);
      try {
        await deleteDoc(docRef);
      } catch (e) {
        console.warn("Failed to cleanly release presence session:", e);
      }
    };

    window.addEventListener("beforeunload", handleCleanup);
    window.addEventListener("unload", handleCleanup);

    return () => {
      window.removeEventListener("beforeunload", handleCleanup);
      window.removeEventListener("unload", handleCleanup);
      handleCleanup();
    };
  }, [mySessionId]);

  // 2. Real-time listener for current active presence list
  useEffect(() => {
    const colRef = collection(db, "presences");
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const activeList: OnlineUser[] = [];
      const threshold = Date.now() - 45000; // 45 seconds expiration

      snapshot.forEach((snapshotDoc) => {
        const data = snapshotDoc.data() as OnlineUser;
        if (data.lastActive && data.lastActive > threshold) {
          activeList.push(data);
        }
      });
      setOnlineUsers(activeList);
    }, (error) => {
      console.warn("Presence synchronized snapshot failure:", error);
    });

    return () => unsubscribe();
  }, []);

  // 3. Compile ticker marquee message
  const marqueeText = useMemo(() => {
    if (onlineUsers.length === 0) return "Mendeteksi pengguna aktif...";

    const formattedList = onlineUsers.map((user) => {
      const isMe = user.id === mySessionId;
      const deviceStr = `Browser ${user.browser} di ${user.os}`;
      if (isMe) {
        return `Anda (${deviceStr})`;
      } else {
        return `Seseorang (${deviceStr})`;
      }
    });

    const singleStr = formattedList.join("  •  ");
    // Repeating 3 times for CSS loop translation alignment (-33.33%)
    return `${singleStr}  •  ${singleStr}  •  ${singleStr}`;
  }, [onlineUsers, mySessionId]);

  return (
    <div id="active-users-ticker" className="fixed bottom-5 left-5 z-40 max-w-[calc(100vw-40px)] sm:max-w-md bg-white/90 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-pink-100 shadow-lg flex items-center gap-2.5 overflow-hidden text-xs text-slate-700 transition-all duration-300">
      {/* Active Pulse Indicator */}
      <div className="flex items-center gap-1.5 shrink-0 z-10 pr-2 border-r border-pink-50 mr-1">
        <Users size={14} className="text-pink-400 animate-pulse shrink-0" />
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="font-extrabold text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-lg tracking-wide shrink-0">
          {onlineUsers.length} ONLINE
        </span>
      </div>

      {/* Scrolling Text Element */}
      <div className="overflow-hidden whitespace-nowrap relative flex-1 min-w-[70px] sm:min-w-[120px]">
        <div className="inline-block animate-marquee pl-1 shrink-0 text-slate-600 font-bold tracking-tight text-[11px] sm:text-xs">
          {marqueeText}
        </div>
      </div>
    </div>
  );
};
