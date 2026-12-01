"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CalendarOff,
  Clock3,
  Hourglass,
  MapPin,
  BookOpen,
  Sparkles,
  Timer,
  ChevronRight,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import {
  fetchTimetableSlots,
  type TimetableSlotRow,
} from "../../lib/classDb";
import styles from "./TimetablePage.module.css";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

type CountdownState = {
  phase: "upcoming" | "in-progress" | "ended" | "no-class";
  label: string;
  countdown: string | null;
};

function parseTimeToMinutes(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, " ");

  const ampmMatch = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3].toUpperCase();

    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  const h24Match = cleaned.match(/^(\d{1,2}):(\d{2})$/);

  if (h24Match) {
    const hours = parseInt(h24Match[1], 10);
    const minutes = parseInt(h24Match[2], 10);

    if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
      return hours * 60 + minutes;
    }
  }

  return null;
}

function parseSlotRange(timeSlot: string): {
  startMin: number | null;
  endMin: number | null;
} {
  const parts = timeSlot.split(/\s*[-–—]\s*/);

  if (parts.length < 2) {
    return {
      startMin: parseTimeToMinutes(timeSlot),
      endMin: null,
    };
  }

  return {
    startMin: parseTimeToMinutes(parts[0]),
    endMin: parseTimeToMinutes(parts[1]),
  };
}

function formatDuration(diffMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  return hours > 0 ? `${hours}h ${mm}m ${ss}s` : `${mm}m ${ss}s`;
}

function getTodayDayName(now: Date): string {
  const dayIndex = now.getDay();

  const map: Record<number, string> = {
    1: "Monday",
    2: "Tuesday",
    3: "Wednesday",
    4: "Thursday",
    5: "Friday",
  };

  return map[dayIndex] ?? "";
}

function getSlotCountdown(
  slot: TimetableSlotRow,
  selectedDay: string,
  now: Date | null
): CountdownState {
  if (!now) {
    return {
      phase: "no-class",
      label: "Syncing clock...",
      countdown: null,
    };
  }

  const { startMin, endMin } = parseSlotRange(slot.time_slot);

  if (startMin === null) {
    return {
      phase: "no-class",
      label: "No class timer",
      countdown: null,
    };
  }

  const todayName = getTodayDayName(now);

  const nowSecOfDay =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const startSecOfDay = startMin * 60;
  const endSecOfDay = endMin !== null ? endMin * 60 : startSecOfDay + 3600;

  if (selectedDay === todayName) {
    if (nowSecOfDay < startSecOfDay) {
      return {
        phase: "upcoming",
        label: "Starts in",
        countdown: formatDuration((startSecOfDay - nowSecOfDay) * 1000),
      };
    }

    if (nowSecOfDay >= startSecOfDay && nowSecOfDay < endSecOfDay) {
      return {
        phase: "in-progress",
        label: "Class ends in",
        countdown: formatDuration((endSecOfDay - nowSecOfDay) * 1000),
      };
    }

    return {
      phase: "ended",
      label: "Class ended",
      countdown: null,
    };
  }

  const dayOrder = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  const currentIdx = now.getDay();
  const targetIdx = dayOrder.indexOf(selectedDay);

  if (targetIdx === -1) {
    return {
      phase: "no-class",
      label: "No class",
      countdown: null,
    };
  }

  let dayDiff = (targetIdx - currentIdx + 7) % 7;
  if (dayDiff === 0) dayDiff = 7;

  const targetDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + dayDiff,
    Math.floor(startMin / 60),
    startMin % 60,
    0
  );

  const diffMs = targetDate.getTime() - now.getTime();

  return {
    phase: "upcoming",
    label: "Starts in",
    countdown: formatDuration(diffMs),
  };
}

function getDayShort(day: string) {
  return day.slice(0, 3).toUpperCase();
}

export default function TimetablePage() {
  const [slots, setSlots] = useState<TimetableSlotRow[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>("Monday");
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    async function loadTimetable() {
      setLoading(true);

      try {
        const data = await fetchTimetableSlots();
        setSlots(data);
      } catch (error) {
        console.error("[TimetablePage] Failed to load:", error);
      } finally {
        setLoading(false);
      }
    }

    loadTimetable();
  }, []);

  useEffect(() => {
    const current = new Date();
    setNow(current);

    const today = getTodayDayName(current);
    if (today) {
      setSelectedDay(today);
    }

    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const classes = useMemo(() => {
    return slots
      .filter((slot) => slot.day === selectedDay)
      .sort((a, b) => {
        const aStart = parseSlotRange(a.time_slot).startMin ?? 0;
        const bStart = parseSlotRange(b.time_slot).startMin ?? 0;
        return aStart - bStart;
      });
  }, [slots, selectedDay]);

  const activeClassNow = useMemo(() => {
    if (!now) return null;

    const todayName = getTodayDayName(now);
    if (selectedDay !== todayName) return null;

    const nowSec =
      now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    return (
      classes.find((slot) => {
        const { startMin, endMin } = parseSlotRange(slot.time_slot);

        if (startMin === null) return false;

        const startSec = startMin * 60;
        const endSec = endMin !== null ? endMin * 60 : startSec + 3600;

        return nowSec >= startSec && nowSec < endSec;
      }) ?? null
    );
  }, [classes, selectedDay, now]);

  const featuredCountdown = activeClassNow
    ? getSlotCountdown(activeClassNow, selectedDay, now)
    : null;

  const formattedTime = now
    ? now.toLocaleTimeString("en-NG", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "--:--:--";

  const formattedDate = now
    ? now.toLocaleDateString("en-NG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Syncing date...";

  const todayName = now ? getTodayDayName(now) : "";
  const isToday = Boolean(now && selectedDay === todayName);

  const upcomingCount = classes.filter(
    (slot) => getSlotCountdown(slot, selectedDay, now).phase === "upcoming"
  ).length;

  return (
    <main className={styles.timetablePage}>
      <Navbar />

      <div className={styles.timetableContainer}>
        {/* BACK */}
        <Link href="/" className={styles.backLink}>
          <span className={styles.backIcon}>
            <ArrowLeft size={15} />
          </span>
          Back to homepage
        </Link>

        {/* HERO */}
        <section className={styles.timetableHero}>
          <div className={styles.heroContent}>
            <div className={styles.heroEyebrow}>
              <Sparkles size={13} />
              ACADEMIC PLANNER
            </div>

            <h1>
              Your week,
              <br />
              <span>organized.</span>
            </h1>

            <p>
              Your lecture schedule, venues, and class countdowns all in one
              place. Stay ahead of every lecture.
            </p>

            <div className={styles.heroMeta}>
              <div className={styles.heroMetaItem}>
                <CalendarDays size={14} />
                <span>Monday – Friday</span>
              </div>

              <div className={styles.heroMetaDivider} />

              <div className={styles.heroMetaItem}>
                <Clock3 size={14} />
                <span>Live timetable</span>
              </div>
            </div>
          </div>

          <div className={styles.heroClock}>
            <div className={styles.clockDecor}>
              <span />
              <span />
              <span />
            </div>

            <div className={styles.clockIcon}>
              <Clock3 size={18} />
            </div>

            <span className={styles.clockLabel}>LOCAL TIME</span>
            <strong>{formattedTime}</strong>
            <span className={styles.clockDate}>{formattedDate}</span>
          </div>

          <div className={`${styles.heroOrb} ${styles.orbOne}`} />
          <div className={`${styles.heroOrb} ${styles.orbTwo}`} />
        </section>

        {/* OVERVIEW */}
        <section className={styles.overviewGrid}>
          <div className={styles.overviewCard}>
            <div className={`${styles.overviewIcon} ${styles.scheduleIcon}`}>
              <BookOpen size={19} />
            </div>
            <div className={styles.overviewContent}>
              <span className={styles.overviewLabel}>TODAY&apos;S SCHEDULE</span>
              <strong>{isToday ? classes.length : "—"}</strong>
              <small>
                {isToday ? "Classes scheduled today" : "Select today to view"}
              </small>
            </div>
          </div>

          <div className={styles.overviewCard}>
            <div className={`${styles.overviewIcon} ${styles.ongoingIcon}`}>
              <Hourglass size={19} />
            </div>
            <div className={styles.overviewContent}>
              <span className={styles.overviewLabel}>LIVE SESSION</span>
              <strong>{activeClassNow ? "01" : "00"}</strong>
              <small>
                {activeClassNow
                  ? "Lecture currently ongoing"
                  : "No active lecture"}
              </small>
            </div>
          </div>

          <div className={styles.overviewCard}>
            <div className={`${styles.overviewIcon} ${styles.upcomingIcon}`}>
              <Timer size={19} />
            </div>
            <div className={styles.overviewContent}>
              <span className={styles.overviewLabel}>UPCOMING</span>
              <strong>{isToday ? upcomingCount : classes.length}</strong>
              <small>
                {isToday
                  ? "Remaining lectures today"
                  : "Lectures this day"}
              </small>
            </div>
          </div>
        </section>

        {/* WEEK SELECTOR */}
        <section className={styles.scheduleSection}>
          <div className={styles.scheduleHeader}>
            <div>
              <span className={styles.sectionEyebrow}>YOUR WEEK</span>
              <h2>Class timetable</h2>
              <p>Choose a day to explore your lectures.</p>
            </div>

            <div className={styles.dayCountBadge}>
              <span>{classes.length}</span>
              <small>LECTURES</small>
            </div>
          </div>

          <div className={styles.daySelector}>
            {DAYS.map((day) => {
              const isActive = selectedDay === day;
              const isCurrentDay = todayName === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`${styles.dayButton} ${
                    isActive ? styles.dayActive : ""
                  }`}
                >
                  <span className={styles.dayShort}>{getDayShort(day)}</span>
                  <span className={styles.dayFull}>{day}</span>
                  {isCurrentDay && (
                    <span className={styles.todayIndicator}>Today</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ACTIVE CLASS BANNER */}
          {!loading && activeClassNow && featuredCountdown && (
            <div className={styles.activeClassBanner}>
              <div className={styles.liveIndicator}>
                <span className={styles.liveDot} />
                LIVE NOW
              </div>

              <div className={styles.activeBannerMain}>
                <div className={styles.activeBannerIcon}>
                  <Hourglass size={20} />
                </div>

                <div className={styles.activeBannerInfo}>
                  <span className={styles.activeBannerLabel}>
                    YOU&apos;RE CURRENTLY IN
                  </span>
                  <strong>{activeClassNow.course_code}</strong>
                  <span>{activeClassNow.title}</span>
                </div>
              </div>

              <div className={styles.activeBannerCountdown}>
                <span>ENDS IN</span>
                <strong>{featuredCountdown.countdown}</strong>
              </div>
            </div>
          )}

          {/* NO CURRENT CLASS */}
          {!loading && isToday && !activeClassNow && (
            <div className={styles.dayStatusBanner}>
              <div className={styles.dayStatusIcon}>
                <CalendarOff size={17} />
              </div>

              <div>
                <strong>No lecture in session</strong>
                <p>
                  {upcomingCount > 0
                    ? `${upcomingCount} upcoming lecture${
                        upcomingCount > 1 ? "s" : ""
                      } remaining today.`
                    : "You've completed today's schedule."}
                </p>
              </div>
            </div>
          )}

          {/* LOADING */}
          {loading && (
            <div className={styles.loadingState}>
              <div className={styles.loadingSpinner} />
              <span>Loading your timetable...</span>
            </div>
          )}

          {/* EMPTY */}
          {!loading && classes.length === 0 && (
            <div className={styles.emptySchedule}>
              <div className={styles.emptyScheduleIcon}>
                <CalendarOff size={24} />
              </div>
              <h3>No lectures scheduled</h3>
              <p>
                There are currently no classes listed for {selectedDay}. Enjoy
                your free day!
              </p>
            </div>
          )}

          {/* CLASS LIST */}
          {!loading && classes.length > 0 && (
            <div className={styles.lectureList}>
              <div className={styles.lectureListHeading}>
                <span>{selectedDay.toUpperCase()}</span>
                <span>
                  {classes.length}{" "}
                  {classes.length === 1 ? "LECTURE" : "LECTURES"}
                </span>
              </div>

              {classes.map((slot, index) => {
                const timer = getSlotCountdown(slot, selectedDay, now);
                const isActive = timer.phase === "in-progress";
                const isUpcoming = timer.phase === "upcoming";
                const isEnded = timer.phase === "ended";

                return (
                  <article
                    className={`${styles.lectureCard} ${
                      isActive ? styles.lectureActive : ""
                    } ${isEnded ? styles.lectureEnded : ""}`}
                    key={slot.id}
                  >
                    <div className={styles.lectureTimeline}>
                      <span
                        className={`${styles.timelineDot} ${
                          isActive ? styles.timelineLive : ""
                        }`}
                      />
                      {index !== classes.length - 1 && (
                        <span className={styles.timelineLine} />
                      )}
                    </div>

                    <div className={styles.lectureTime}>
                      <Clock3 size={14} />
                      <span>{slot.time_slot}</span>
                    </div>

                    <div className={styles.lectureDetails}>
                      <div className={styles.lectureTopline}>
                        <span className={styles.courseCode}>
                          {slot.course_code}
                        </span>

                        {isActive && (
                          <span
                            className={`${styles.lectureStatus} ${styles.liveStatus}`}
                          >
                            <span className={styles.liveDot} />
                            IN PROGRESS
                          </span>
                        )}

                        {isUpcoming && (
                          <span
                            className={`${styles.lectureStatus} ${styles.upcomingStatus}`}
                          >
                            UPCOMING
                          </span>
                        )}

                        {isEnded && (
                          <span
                            className={`${styles.lectureStatus} ${styles.endedStatus}`}
                          >
                            COMPLETED
                          </span>
                        )}
                      </div>

                      <h3>{slot.title}</h3>

                      <div className={styles.lectureVenue}>
                        <MapPin size={13} />
                        <span>{slot.venue}</span>
                      </div>

                      <div className={styles.lectureTimer}>
                        {isActive && timer.countdown && (
                          <div className={styles.timerActive}>
                            <Hourglass size={13} />
                            <span>{timer.label}</span>
                            <strong>{timer.countdown}</strong>
                          </div>
                        )}

                        {isUpcoming && timer.countdown && (
                          <div className={styles.timerUpcoming}>
                            <Timer size={13} />
                            <span>{timer.label}</span>
                            <strong>{timer.countdown}</strong>
                          </div>
                        )}

                        {isEnded && (
                          <div className={styles.timerEnded}>
                            <CalendarOff size={13} />
                            <span>Lecture has ended</span>
                          </div>
                        )}

                        {timer.phase === "no-class" && (
                          <div className={styles.timerEnded}>
                            <CalendarOff size={13} />
                            <span>{timer.label}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={styles.lectureArrow}>
                      <ChevronRight size={16} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className={styles.timetableFooter}>
          <span className={styles.footerBrandDot} />
          <span>Academic timetable</span>
          <span className={styles.footerSeparator} />
          <span>Stay organized. Stay ahead.</span>
        </footer>
      </div>
    </main>
  );
}

