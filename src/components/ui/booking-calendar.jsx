import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Video,
} from "lucide-react";
import { WheelPicker } from "./wheel-picker";

function cn(...inputs) {
  return inputs.filter(Boolean).join(" ");
}

const EASE = [0.22, 1, 0.36, 1];
const DEFAULT_WEEKDAYS = [1, 2, 3, 4, 5];

function pad(value) {
  return value.toString().padStart(2, "0");
}

function dateKey(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function parseKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return {
    year: year ?? new Date().getFullYear(),
    month: (month ?? 1) - 1,
    day: day ?? 1,
  };
}

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function addDays(date, delta) {
  const next = new Date(date.year, date.month, date.day + delta);
  return {
    year: next.getFullYear(),
    month: next.getMonth(),
    day: next.getDate(),
  };
}

function unavailableDate(date, minDate, weekdays) {
  const key = dateKey(date.year, date.month, date.day);
  if (key < minDate) return true;
  return !weekdays.includes(new Date(date.year, date.month, date.day).getDay());
}

export function formatTimeObj(t) {
  return `${t.hour}:${pad(t.minute)} ${t.period}`;
}

export function to24Hour(t) {
  let h = t.hour % 12;
  if (t.period === "PM") h += 12;
  return { hours: h, minutes: t.minute };
}

export const DEFAULT_HOST_EMAIL = "5aled.starsvg@gmail.com";

export function BookingCalendar({
  title = "Book a Google Meet call",
  description = "Pick a day and spin the wheel to set a time that works for you.",
  service = "Google Meet",
  duration = 30,
  defaultMonth,
  defaultYear,
  defaultDate,
  defaultTime = { hour: 10, minute: 30, period: "AM" },
  minDate,
  today,
  availableWeekdays = DEFAULT_WEEKDAYS,
  timezoneNote = "Times shown in your local time.",
  locale = "en-US",
  hostEmail = DEFAULT_HOST_EMAIL,
  isDarkMode = true,
  onDateChange,
  onTimeChange,
  onConfirm,
  className,
  ...props
}) {
  const reduce = useReducedMotion() ?? false;
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "");

  const now = new Date();
  const todayValue =
    today ?? dateKey(now.getFullYear(), now.getMonth(), now.getDate());
  const minValue = minDate ?? todayValue;

  const unavailable = (date) =>
    unavailableDate(date, minValue, availableWeekdays);

  const firstEnabledDate = (target) => {
    const total = daysInMonth(target.year, target.month);
    for (let day = 1; day <= total; day++) {
      const d = { year: target.year, month: target.month, day };
      if (!unavailable(d)) return d;
    }
    return { year: target.year, month: target.month, day: 1 };
  };

  const lastEnabledDate = (target) => {
    const total = daysInMonth(target.year, target.month);
    for (let day = total; day >= 1; day--) {
      const d = { year: target.year, month: target.month, day };
      if (!unavailable(d)) return d;
    }
    return { year: target.year, month: target.month, day: total };
  };

  // Find initial valid date (defaultDate, today, or next open weekday)
  const initialDateParts = useMemo(() => {
    if (defaultDate) {
      const parsed = parseKey(defaultDate);
      if (!unavailableDate(parsed, minValue, availableWeekdays)) return parsed;
    }
    let candidate = parseKey(minValue);
    for (let i = 0; i < 14; i++) {
      if (!unavailableDate(candidate, minValue, availableWeekdays)) {
        return candidate;
      }
      candidate = addDays(candidate, 1);
    }
    return parseKey(todayValue);
  }, [defaultDate, minValue, todayValue, availableWeekdays]);

  const initialView = {
    year: defaultYear ?? initialDateParts.year,
    month: defaultMonth ?? initialDateParts.month,
  };

  const [view, setView] = useState(initialView);
  const [selectedDate, setSelectedDate] = useState(() =>
    dateKey(initialDateParts.year, initialDateParts.month, initialDateParts.day)
  );
  const [selectedTime, setSelectedTime] = useState(defaultTime);
  const [focusedKey, setFocusedKey] = useState(() =>
    dateKey(initialDateParts.year, initialDateParts.month, initialDateParts.day)
  );
  const [direction, setDirection] = useState(1);
  const [step, setStep] = useState("selecting"); // "selecting" | "details" | "confirmed"
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestLinkedin, setGuestLinkedin] = useState("");
  const [guestNote, setGuestNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [announcement, setAnnouncement] = useState("");

  const dayRefs = useRef({});
  const pendingFocus = useRef(false);

  const monthFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
    [locale]
  );
  const longFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    [locale]
  );
  const weekdayLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) =>
        new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
          new Date(2024, 0, 7 + index)
        )
      ),
    [locale]
  );

  useEffect(() => {
    if (!pendingFocus.current) return;
    const node = dayRefs.current[focusedKey];
    if (node) node.focus({ preventScroll: true });
    pendingFocus.current = false;
  }, [focusedKey, view]);

  const formattedDate = (key) => {
    const parts = parseKey(key);
    return longFormatter.format(new Date(parts.year, parts.month, parts.day));
  };

  const focusDate = (date) => {
    if (date.year !== view.year || date.month !== view.month) {
      setDirection(
        date.year * 12 + date.month > view.year * 12 + view.month ? 1 : -1
      );
      setView({ year: date.year, month: date.month });
    }
    setFocusedKey(dateKey(date.year, date.month, date.day));
    pendingFocus.current = true;
  };

  const changeMonth = (delta, day) => {
    const target = new Date(view.year, view.month + delta, 1);
    const nextView = {
      year: target.getFullYear(),
      month: target.getMonth(),
    };
    setDirection(delta > 0 ? 1 : -1);
    setView(nextView);
    let nextDate;
    if (day !== undefined) {
      const clamped = Math.min(day, daysInMonth(nextView.year, nextView.month));
      nextDate = { year: nextView.year, month: nextView.month, day: clamped };
      if (unavailable(nextDate)) nextDate = firstEnabledDate(nextView);
      pendingFocus.current = true;
    } else {
      nextDate = firstEnabledDate(nextView);
      pendingFocus.current = false;
    }
    setFocusedKey(dateKey(nextDate.year, nextDate.month, nextDate.day));
  };

  const selectDate = (date) => {
    const key = dateKey(date.year, date.month, date.day);
    setSelectedDate(key);
    setFocusedKey(key);
    onDateChange?.(key);
    setAnnouncement(`Selected ${formattedDate(key)}.`);
  };

  const handleTimeChange = (nextTime) => {
    setSelectedTime(nextTime);
    onTimeChange?.(nextTime);
  };

  const handleDayKey = (event, date) => {
    const step =
      event.key === "ArrowLeft"
        ? -1
        : event.key === "ArrowRight"
          ? 1
          : event.key === "ArrowUp"
            ? -7
            : event.key === "ArrowDown"
              ? 7
              : null;

    if (step !== null) {
      event.preventDefault();
      let candidate = date;
      for (let attempt = 1; attempt <= 62; attempt++) {
        candidate = addDays(date, step * attempt);
        if (!unavailable(candidate)) break;
      }
      if (!unavailable(candidate)) focusDate(candidate);
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      focusDate(firstEnabledDate(view));
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusDate(lastEnabledDate(view));
      return;
    }
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      changeMonth(event.key === "PageUp" ? -1 : 1, date.day);
    }
  };

  const goToDetails = () => {
    if (!selectedDate || !selectedTime) return;
    setSubmitError("");
    setStep("details");
  };

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    if (!selectedDate || !selectedTime) return;
    const cleanName = guestName.trim();
    const cleanEmail = guestEmail.trim();
    const cleanPhone = guestPhone.trim();
    const cleanLinkedin = guestLinkedin.trim();
    const cleanNote = guestNote.trim();

    if (!cleanName || !cleanEmail || !cleanPhone) {
      setSubmitError("Please fill in your name, email, and phone / WhatsApp number.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    const dateReadable = formattedDate(selectedDate);
    const timeReadable = formatTimeObj(selectedTime);
    const tz =
      typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "Local time";

    try {
      const response = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(hostEmail)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            _subject: `New Google Meet Call Request: ${cleanName} (${dateReadable} · ${timeReadable})`,
            _replyto: cleanEmail,
            _template: "table",
            _captcha: "false",
            Name: cleanName,
            Email: cleanEmail,
            "Phone / WhatsApp": cleanPhone,
            LinkedIn: cleanLinkedin || "Not provided",
            Platform: `${service} (${duration} min)`,
            Date: dateReadable,
            Time: `${timeReadable} (${tz})`,
            Topic: cleanNote || "Not specified",
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Could not send request");
      }

      setStep("confirmed");
      onConfirm?.(selectedDate, selectedTime, {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        linkedin: cleanLinkedin,
        note: cleanNote,
      });
      setAnnouncement(
        `Google Meet call requested for ${dateReadable} at ${timeReadable}.`
      );
    } catch {
      setSubmitError(
        "Network issue sending request — please try again in a moment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const lead = new Date(view.year, view.month, 1).getDay();
  const total = daysInMonth(view.year, view.month);
  const cells = [];
  for (let index = 0; index < lead; index++) cells.push(null);
  for (let day = 1; day <= total; day++) {
    cells.push({ year: view.year, month: view.month, day });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const timeString = formatTimeObj(selectedTime);

  return (
    <div
      data-slot="booking-calendar"
      data-state={step}
      className={cn(
        "flex w-full max-w-[740px] flex-col gap-4 rounded-2xl border p-4 shadow-xl sm:p-5 transition-colors",
        isDarkMode
          ? "border-white/[0.09] bg-[#141416] text-[#F5F5F7]"
          : "border-black/[0.08] bg-white text-[#141416]",
        className
      )}
      {...props}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em]">
            {title}
          </h3>
          {description ? (
            <p
              className={cn(
                "text-[13px] leading-5",
                isDarkMode ? "text-white/55" : "text-black/55"
              )}
            >
              {description}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium",
              isDarkMode
                ? "border-white/10 bg-white/[0.04] text-white/70"
                : "border-black/10 bg-black/[0.03] text-black/65"
            )}
          >
            <Clock className="size-3.5" aria-hidden="true" />
            {duration} min
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium",
              isDarkMode
                ? "border-white/12 bg-white/[0.09] text-white"
                : "border-black/10 bg-black/[0.06] text-black"
            )}
          >
            <Video className="size-3.5" aria-hidden="true" />
            {service}
          </span>
        </div>
      </div>

      {/* Main Content: Select Date/Time -> Visitor Details -> Confirmed */}
      <AnimatePresence mode="wait" initial={false}>
        {step === "confirmed" && selectedDate ? (
          <motion.div
            key="confirmed"
            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", stiffness: 300, damping: 24 }
            }
            className={cn(
              "flex flex-col items-center gap-4 rounded-xl border px-4 py-6 text-center",
              isDarkMode
                ? "border-white/[0.08] bg-[#0D0D10]"
                : "border-black/[0.08] bg-[#F7F6F2]"
            )}
            aria-live="polite"
          >
            <motion.span
              initial={reduce ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 360, damping: 16, delay: 0.08 }
              }
              className={cn(
                "flex size-12 items-center justify-center rounded-full border",
                isDarkMode
                  ? "border-white/15 bg-white/10 text-white"
                  : "border-black/10 bg-black text-white"
              )}
            >
              <Check className="size-6" aria-hidden="true" />
            </motion.span>
            <div className="flex flex-col gap-1">
              <h4 className="text-[17px] font-semibold tracking-[-0.02em]">
                Call request sent
              </h4>
              <p
                className={cn(
                  "text-[13px] max-w-sm",
                  isDarkMode ? "text-white/55" : "text-black/55"
                )}
              >
                Khaled will send your Google Meet invite to{" "}
                <span className={isDarkMode ? "text-white/90 font-medium" : "text-black/85 font-medium"}>
                  {guestEmail}
                </span>{" "}
                shortly.
              </p>
            </div>
            <dl
              className={cn(
                "grid w-full max-w-sm gap-2 rounded-xl border p-3.5 text-left text-[13px]",
                isDarkMode
                  ? "border-white/[0.08] bg-[#141416]"
                  : "border-black/[0.08] bg-white"
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <dt className={isDarkMode ? "text-white/50" : "text-black/50"}>
                  Platform
                </dt>
                <dd className="font-medium">{service}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className={isDarkMode ? "text-white/50" : "text-black/50"}>
                  Date
                </dt>
                <dd className="font-medium">{formattedDate(selectedDate)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className={isDarkMode ? "text-white/50" : "text-black/50"}>
                  Time
                </dt>
                <dd className="font-medium tabular-nums">
                  {timeString} · {duration} min
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className={isDarkMode ? "text-white/50" : "text-black/50"}>
                  Guest
                </dt>
                <dd className="font-medium truncate">{guestName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className={isDarkMode ? "text-white/50" : "text-black/50"}>
                  Phone / WhatsApp
                </dt>
                <dd className="font-medium tabular-nums truncate">{guestPhone}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => {
                setStep("selecting");
                setGuestName("");
                setGuestEmail("");
                setGuestPhone("");
                setGuestLinkedin("");
                setGuestNote("");
                setSubmitError("");
                setAnnouncement("Ready for another booking.");
              }}
              className={cn(
                "rounded-lg border px-4 py-2 text-[13px] font-medium transition-colors cursor-pointer",
                isDarkMode
                  ? "border-white/12 bg-white/[0.04] text-white/85 hover:bg-white/[0.08]"
                  : "border-black/12 bg-white text-black/80 hover:bg-black/[0.04]"
              )}
            >
              Book another time
            </button>
          </motion.div>
        ) : step === "details" && selectedDate ? (
          <motion.form
            key="details"
            onSubmit={handleSubmitBooking}
            initial={reduce ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -16 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: EASE }}
            className="flex flex-1 flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-3.5">
              {/* Selected slot summary bar */}
              <div
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[12.5px]",
                  isDarkMode
                    ? "border-white/[0.08] bg-[#0E0E11]"
                    : "border-black/[0.08] bg-[#F7F6F2]"
                )}
              >
                <div className="flex items-center gap-2 font-medium tabular-nums">
                  <CalendarDays className="size-4 opacity-60 shrink-0" />
                  <span>
                    {formattedDate(selectedDate)} · {timeString}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("selecting")}
                  className={cn(
                    "inline-flex items-center gap-1 text-[12px] font-medium transition-colors cursor-pointer",
                    isDarkMode
                      ? "text-white/60 hover:text-white"
                      : "text-black/60 hover:text-black"
                  )}
                >
                  <ArrowLeft className="size-3.5" />
                  Change time
                </button>
              </div>

              {/* Visitor inputs */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-[12px] font-medium">
                  <span className={isDarkMode ? "text-white/75" : "text-black/75"}>
                    Your name *
                  </span>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Alex Carter"
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-[13px] outline-none transition-colors select-text",
                      isDarkMode
                        ? "border-white/12 bg-[#0E0E11] text-white placeholder:text-white/30 focus:border-white/40"
                        : "border-black/12 bg-white text-[#141416] placeholder:text-black/35 focus:border-black/40"
                    )}
                  />
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-medium">
                  <span className={isDarkMode ? "text-white/75" : "text-black/75"}>
                    Your email (for Google Meet) *
                  </span>
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-[13px] outline-none transition-colors select-text",
                      isDarkMode
                        ? "border-white/12 bg-[#0E0E11] text-white placeholder:text-white/30 focus:border-white/40"
                        : "border-black/12 bg-white text-[#141416] placeholder:text-black/35 focus:border-black/40"
                    )}
                  />
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-medium">
                  <span className={isDarkMode ? "text-white/75" : "text-black/75"}>
                    Phone / WhatsApp *
                  </span>
                  <input
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-[13px] outline-none transition-colors select-text",
                      isDarkMode
                        ? "border-white/12 bg-[#0E0E11] text-white placeholder:text-white/30 focus:border-white/40"
                        : "border-black/12 bg-white text-[#141416] placeholder:text-black/35 focus:border-black/40"
                    )}
                  />
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-medium">
                  <span className={isDarkMode ? "text-white/75" : "text-black/75"}>
                    LinkedIn (optional)
                  </span>
                  <input
                    type="text"
                    value={guestLinkedin}
                    onChange={(e) => setGuestLinkedin(e.target.value)}
                    placeholder="linkedin.com/in/yourprofile"
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-[13px] outline-none transition-colors select-text",
                      isDarkMode
                        ? "border-white/12 bg-[#0E0E11] text-white placeholder:text-white/30 focus:border-white/40"
                        : "border-black/12 bg-white text-[#141416] placeholder:text-black/35 focus:border-black/40"
                    )}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[12px] font-medium">
                <span className={isDarkMode ? "text-white/75" : "text-black/75"}>
                  What would you like to talk about? (optional)
                </span>
                <textarea
                  rows={2}
                  value={guestNote}
                  onChange={(e) => setGuestNote(e.target.value)}
                  placeholder="Project inquiry, website redesign, collaboration..."
                  className={cn(
                    "resize-none rounded-lg border px-3 py-1.5 text-[13px] outline-none transition-colors select-text",
                    isDarkMode
                      ? "border-white/12 bg-[#0E0E11] text-white placeholder:text-white/30 focus:border-white/40"
                      : "border-black/12 bg-white text-[#141416] placeholder:text-black/35 focus:border-black/40"
                  )}
                />
              </label>

              {submitError ? (
                <p className="text-[12px] font-medium text-[#F26A5B]">
                  {submitError}
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                "flex items-center justify-between gap-3 border-t pt-3.5",
                isDarkMode ? "border-white/[0.08]" : "border-black/[0.08]"
              )}
            >
              <span
                className={cn(
                  "text-[12px]",
                  isDarkMode ? "text-white/45" : "text-black/45"
                )}
              >
                You&apos;ll receive a Google Meet link by email.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-medium shadow-sm transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50",
                  isDarkMode
                    ? "bg-[#F5F5F7] text-[#111113] hover:bg-white"
                    : "bg-[#141416] text-white hover:bg-black"
                )}
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    Book Google Meet call
                    <Check className="size-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="selecting"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            className="grid gap-4 sm:grid-cols-[1.06fr_0.94fr]"
          >
            {/* Left: Month Calendar */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className={cn(
                    "rounded-md border p-1.5 transition-colors cursor-pointer",
                    isDarkMode
                      ? "border-white/10 text-white/60 hover:bg-white/[0.07] hover:text-white"
                      : "border-black/10 text-black/60 hover:bg-black/[0.05] hover:text-black"
                  )}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <h4 className="text-[13.5px] font-semibold" aria-live="polite">
                  {monthFormatter.format(new Date(view.year, view.month, 1))}
                </h4>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className={cn(
                    "rounded-md border p-1.5 transition-colors cursor-pointer",
                    isDarkMode
                      ? "border-white/10 text-white/60 hover:bg-white/[0.07] hover:text-white"
                      : "border-black/10 text-black/60 hover:bg-black/[0.05] hover:text-black"
                  )}
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div
                role="grid"
                aria-label={monthFormatter.format(
                  new Date(view.year, view.month, 1)
                )}
                className="flex flex-col gap-1"
              >
                <div role="row" className="grid grid-cols-7 gap-1">
                  {weekdayLabels.map((label) => (
                    <div
                      key={label}
                      role="columnheader"
                      className={cn(
                        "py-1 text-center text-[10px] font-medium uppercase tracking-wide",
                        isDarkMode ? "text-white/40" : "text-black/45"
                      )}
                    >
                      {label.slice(0, 2)}
                    </div>
                  ))}
                </div>

                <motion.div
                  key={`${view.year}-${view.month}`}
                  role="rowgroup"
                  initial={reduce ? false : { opacity: 0, x: direction * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
                  className="flex flex-col gap-1"
                >
                  {Array.from({ length: Math.ceil(cells.length / 7) }).map(
                    (_, weekIndex) => (
                      <div
                        role="row"
                        key={`week-${weekIndex}`}
                        className="grid grid-cols-7 gap-1"
                      >
                        {cells
                          .slice(weekIndex * 7, weekIndex * 7 + 7)
                          .map((date, cellIndex) => {
                            if (!date) {
                              return (
                                <span
                                  key={`blank-${weekIndex}-${cellIndex}`}
                                  role="gridcell"
                                  aria-hidden="true"
                                />
                              );
                            }
                            const key = dateKey(
                              date.year,
                              date.month,
                              date.day
                            );
                            const disabled = unavailable(date);
                            const selected = selectedDate === key;
                            const isToday = todayValue === key;

                            return (
                              <button
                                key={key}
                                ref={(node) => {
                                  dayRefs.current[key] = node;
                                }}
                                type="button"
                                role="gridcell"
                                disabled={disabled}
                                tabIndex={focusedKey === key ? 0 : -1}
                                aria-selected={selected}
                                aria-current={isToday ? "date" : undefined}
                                aria-label={formattedDate(key)}
                                onFocus={() => setFocusedKey(key)}
                                onClick={() => selectDate(date)}
                                onKeyDown={(event) => handleDayKey(event, date)}
                                className={cn(
                                  "relative flex h-9 items-center justify-center rounded-lg text-[13px] transition-colors",
                                  disabled
                                    ? isDarkMode
                                      ? "cursor-not-allowed text-white/20"
                                      : "cursor-not-allowed text-black/25"
                                    : "cursor-pointer",
                                  !disabled &&
                                    !selected &&
                                    (isDarkMode
                                      ? "text-white/90 hover:bg-white/[0.07]"
                                      : "text-black/85 hover:bg-black/[0.05]"),
                                  !selected &&
                                    isToday &&
                                    (isDarkMode
                                      ? "ring-1 ring-inset ring-white/35"
                                      : "ring-1 ring-inset ring-black/30")
                                )}
                              >
                                {selected ? (
                                  <motion.span
                                    layoutId={`booking-day-${uid}`}
                                    className={cn(
                                      "absolute inset-0 rounded-lg",
                                      isDarkMode ? "bg-[#F5F5F7]" : "bg-[#141416]"
                                    )}
                                    transition={
                                      reduce
                                        ? { duration: 0 }
                                        : {
                                            type: "spring",
                                            stiffness: 480,
                                            damping: 38,
                                          }
                                    }
                                  />
                                ) : null}
                                <span
                                  className={cn(
                                    "relative z-10 tabular-nums",
                                    selected &&
                                      (isDarkMode
                                        ? "font-semibold text-[#111113]"
                                        : "font-semibold text-white")
                                  )}
                                >
                                  {date.day}
                                </span>
                                {!disabled && !selected ? (
                                  <span
                                    className={cn(
                                      "absolute bottom-1 size-1 rounded-full",
                                      isDarkMode
                                        ? "bg-white/50"
                                        : "bg-black/40"
                                    )}
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </button>
                            );
                          })}
                      </div>
                    )
                  )}
                </motion.div>
              </div>

              <div
                className={cn(
                  "mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-1 text-[10.5px]",
                  isDarkMode ? "text-white/45" : "text-black/45"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isDarkMode ? "bg-white/60" : "bg-black/50"
                    )}
                    aria-hidden="true"
                  />
                  Open
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-2 rounded-[3px] ring-1 ring-inset",
                      isDarkMode ? "ring-white/40" : "ring-black/35"
                    )}
                    aria-hidden="true"
                  />
                  Today
                </span>
              </div>
            </div>

            {/* Right: 3D Cylindrical Wheel Picker (replaces "Available times" grid) */}
            <div
              className={cn(
                "flex flex-col gap-3 border-t pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0",
                isDarkMode ? "border-white/[0.08]" : "border-black/[0.08]"
              )}
            >
              <div className="flex flex-col gap-0.5">
                <h4 className="text-[13.5px] font-semibold">Pick a time</h4>
                <p
                  className={cn(
                    "text-[12px]",
                    isDarkMode ? "text-white/50" : "text-black/50"
                  )}
                >
                  {selectedDate
                    ? formattedDate(selectedDate)
                    : "Choose a date from the calendar."}
                </p>
              </div>

              {!selectedDate ? (
                <div
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-8 text-center",
                    isDarkMode ? "border-white/15 text-white/45" : "border-black/15 text-black/45"
                  )}
                >
                  <CalendarDays className="size-5" aria-hidden="true" />
                  <p className="text-xs">Pick a day from the calendar.</p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-center">
                  <WheelPicker
                    value={selectedTime}
                    onChange={handleTimeChange}
                    isDarkMode={isDarkMode}
                  />
                </div>
              )}

              <p
                className={cn(
                  "text-[11px]",
                  isDarkMode ? "text-white/40" : "text-black/45"
                )}
              >
                {timezoneNote}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Summary & Continue Button (Step 1 only) */}
      {step === "selecting" ? (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 border-t pt-4",
            isDarkMode ? "border-white/[0.08]" : "border-black/[0.08]"
          )}
        >
          <div className="flex min-w-0 flex-col gap-0.5 text-[13px]">
            <span
              className={cn(
                "text-[11px]",
                isDarkMode ? "text-white/45" : "text-black/45"
              )}
            >
              Selected
            </span>
            <span className="truncate font-medium tabular-nums">
              {selectedDate ? formattedDate(selectedDate) : "No date yet"}
              {selectedDate ? ` · ${timeString}` : ""}
            </span>
          </div>
          <button
            type="button"
            onClick={goToDetails}
            disabled={!selectedDate}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-medium shadow-sm transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-40",
              isDarkMode
                ? "bg-[#F5F5F7] text-[#111113] hover:bg-white"
                : "bg-[#141416] text-white hover:bg-black"
            )}
          >
            Continue
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

export default BookingCalendar;
