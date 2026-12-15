import React, { useState } from "react";
import { useAppStore } from "../store/Appstore";
import { BookingCalendar, formatTimeObj } from "../components/ui/booking-calendar";

// macOS Traffic Lights
const TrafficLights = ({ windowId }) => {
  const close = useAppStore((s) => s.closeApp);
  const minimize = useAppStore((s) => s.minimizeApp);
  const toggleMaximize = useAppStore((s) => s.toggleMaximize);
  const windows = useAppStore((s) => s.windows);
  const win = windows.find((w) => w.id === windowId);
  const maximized = win ? win.maximized : false;

  return (
    <div className="flex items-center gap-2 group shrink-0">
      <div
        className="w-3 h-3 bg-[#ff5f57] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#ff4136] transition-all duration-150 shadow-sm"
        onClick={() => windowId && close(windowId)}
        title="Close"
      >
        <svg
          className="w-1.5 h-1.5 text-[#820005] opacity-0 group-hover:opacity-100 transition-opacity"
          viewBox="0 0 10 10"
        >
          <path
            d="M1 1L9 9M9 1L1 9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div
        className="w-3 h-3 bg-[#febc2e] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#ff9500] transition-all duration-150 shadow-sm"
        onClick={() => windowId && minimize(windowId)}
        title="Minimize"
      >
        <svg
          className="w-1.5 h-1.5 text-[#9a6400] opacity-0 group-hover:opacity-100 transition-opacity"
          viewBox="0 0 10 10"
        >
          <path
            d="M1 5H9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div
        className="w-3 h-3 bg-[#28c840] rounded-full cursor-pointer flex items-center justify-center hover:bg-[#1aab29] transition-all duration-150 shadow-sm"
        onClick={() => windowId && toggleMaximize(windowId)}
        title={maximized ? "Restore" : "Maximize"}
      >
        <svg
          className="w-1.5 h-1.5 text-[#006500] opacity-0 group-hover:opacity-100 transition-opacity"
          viewBox="0 0 10 10"
        >
          {maximized ? (
            <>
              <rect
                x="1.5"
                y="3.5"
                width="5"
                height="5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M3.5 3.5V1.5H8.5V6.5H6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </>
          ) : (
            <>
              <path
                d="M1 1L4 4M1 1V3.5M1 1H3.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M9 9L6 6M9 9V6.5M9 9H6.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
      </div>
    </div>
  );
};

export default function CalendarApp({ windowId }) {
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const [bookings, setBookings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("os_calendar_bookings_v1") || "[]");
    } catch {
      return [];
    }
  });

  const handleConfirmBooking = (dateStr, timeObj, guest = {}) => {
    const entry = {
      id: Date.now(),
      date: dateStr,
      time: formatTimeObj(timeObj),
      service: "Google Meet",
      duration: 30,
      guestName: guest.name || "",
      guestEmail: guest.email || "",
      guestPhone: guest.phone || "",
      guestLinkedin: guest.linkedin || "",
      note: guest.note || "",
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...bookings].slice(0, 20);
    setBookings(next);
    try {
      localStorage.setItem("os_calendar_bookings_v1", JSON.stringify(next));
    } catch {}
  };

  return (
    <div
      className={`flex flex-col h-full w-full select-none font-sans overflow-hidden transition-colors ${
        isDarkMode
          ? "bg-[#141416] text-[#F5F5F7]"
          : "bg-white text-[#141416]"
      }`}
    >
      {/* Integrated macOS Window Manager Bar right on top of the Booking surface */}
      <header
        className={`window-drag-handle relative h-9 px-3.5 flex items-center shrink-0 border-b cursor-grab active:cursor-grabbing ${
          isDarkMode
            ? "border-white/[0.07] bg-[#141416]"
            : "border-black/[0.06] bg-white"
        }`}
      >
        <TrafficLights windowId={windowId} />
        <span
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 text-[12px] font-medium tracking-tight ${
            isDarkMode ? "text-white/55" : "text-black/55"
          }`}
        >
          Booking
        </span>
      </header>

      {/* Edge-to-edge Booking tables (no outer beige wrapper or double card) */}
      <div
        className="flex-1 overflow-y-auto notes-no-scrollbar flex flex-col"
        style={{ scrollbarWidth: "none" }}
      >
        <BookingCalendar
          title="Book a Google Meet call"
          description="Pick a day and spin the wheel to request a 30-minute call with Khaled."
          service="Google Meet"
          duration={30}
          defaultTime={{ hour: 10, minute: 30, period: "AM" }}
          timezoneNote="Times shown in your local time."
          hostEmail="5aled.starsvg@gmail.com"
          isDarkMode={isDarkMode}
          onConfirm={handleConfirmBooking}
          className="w-full max-w-none flex-1 rounded-none border-0 shadow-none bg-transparent p-4 gap-3.5"
        />
      </div>
    </div>
  );
}
