"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  BookOpen,
  CalendarCheck,
  Layers3,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import AdminGuard from "../../../components/AdminGuard";
import styles from "./AdminTimetable.module.css";

import {
  createTimetableSlot,
  deleteTimetableSlot,
  fetchCourses,
  fetchTimetableSlots,
  updateTimetableSlot,
  type CourseRow,
  type TimetableSlotInput,
  type TimetableSlotRow,
} from "../../../lib/classDb";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

type SlotFormState = {
  day: string;
  time_slot: string;
  course_code: string;
  title: string;
  venue: string;
  sort_order: string;
};

function makeEmptyForm(nextOrder = 1, defaultDay = "Monday"): SlotFormState {
  return {
    day: defaultDay,
    time_slot: "",
    course_code: "",
    title: "",
    venue: "",
    sort_order: String(nextOrder),
  };
}

function rowToForm(row: TimetableSlotRow): SlotFormState {
  return {
    day: row.day ?? "Monday",
    time_slot: row.time_slot ?? "",
    course_code: row.course_code ?? "",
    title: row.title ?? "",
    venue: row.venue ?? "",
    sort_order: String(row.sort_order ?? 1),
  };
}

export default function AdminTimetablePage() {
  const [slots, setSlots] = useState<TimetableSlotRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [selectedCourseCode, setSelectedCourseCode] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedDayFilter, setSelectedDayFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SlotFormState>(() => makeEmptyForm(1));
  const [saving, setSaving] = useState(false);

  const [pendingDeleteRow, setPendingDeleteRow] =
    useState<TimetableSlotRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [slotRows, courseRes] = await Promise.all([
          fetchTimetableSlots(),
          fetchCourses(),
        ]);

        const courseList = Array.isArray(courseRes)
          ? courseRes
          : courseRes?.data ?? [];

        setSlots(slotRows);
        setCourses(courseList);
        setForm(makeEmptyForm(slotRows.length + 1));
      } catch (err) {
        console.error("[AdminTimetablePage] Load error:", err);
        setFeedback({
          type: "error",
          text: "We could not load the timetable right now. Please refresh and try again.",
        });
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const activeDaysCount = useMemo(() => {
    const days = new Set(slots.map((s) => s.day.trim().toLowerCase()));
    return days.size;
  }, [slots]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return slots.filter((slot) => {
      const matchesDay =
        selectedDayFilter === "All" ||
        slot.day.trim().toLowerCase() === selectedDayFilter.toLowerCase();

      if (!matchesDay) return false;
      if (!q) return true;

      return (
        slot.course_code.toLowerCase().includes(q) ||
        slot.title.toLowerCase().includes(q) ||
        slot.venue.toLowerCase().includes(q) ||
        slot.time_slot.toLowerCase().includes(q) ||
        slot.day.toLowerCase().includes(q)
      );
    });
  }, [slots, selectedDayFilter, searchQuery]);

  const groupedByDay = useMemo(() => {
    const map: Record<string, TimetableSlotRow[]> = {};

    for (const day of DAYS_OF_WEEK) map[day] = [];

    for (const slot of filteredSlots) {
      const matchedDay =
        DAYS_OF_WEEK.find(
          (d) => d.toLowerCase() === slot.day.trim().toLowerCase()
        ) ?? slot.day;

      if (!map[matchedDay]) map[matchedDay] = [];
      map[matchedDay].push(slot);
    }

    return Object.entries(map).filter(([, items]) => items.length > 0);
  }, [filteredSlots]);

  const handleCourseQuickSelect = (selectedCode: string) => {
    setSelectedCourseCode(selectedCode);
    if (!selectedCode) return;

    const found = courses.find((c) => c.code === selectedCode);
    setForm((prev) => ({
      ...prev,
      course_code: selectedCode,
      title: found ? found.name : prev.title,
    }));
  };

  const startEditing = (row: TimetableSlotRow) => {
    setEditingId(row.id);
    setPendingDeleteRow(null);

    const matchingCourse = courses.find(
      (c) => c.code.toLowerCase() === row.course_code.trim().toLowerCase()
    );

    setSelectedCourseCode(matchingCourse ? matchingCourse.code : "");
    setForm(rowToForm(row));
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setEditingId(null);
    setSelectedCourseCode("");
    setForm(makeEmptyForm(slots.length + 1));
    setFeedback(null);
  };

  const buildPayload = (): TimetableSlotInput | null => {
    const cleanDay = form.day.trim();
    const cleanTime = form.time_slot.trim();
    const cleanCode = form.course_code.trim().toUpperCase();
    const cleanTitle = form.title.trim();
    const cleanVenue = form.venue.trim();
    const parsedOrder = Number(form.sort_order);

    if (!cleanDay || !cleanTime || !cleanCode || !cleanTitle) {
      setFeedback({
        type: "error",
        text: "Please enter the day, time, course code, and class title.",
      });
      return null;
    }

    return {
      day: cleanDay,
      time_slot: cleanTime,
      course_code: cleanCode,
      title: cleanTitle,
      venue: cleanVenue || "Venue to be announced",
      sort_order: Number.isFinite(parsedOrder) ? parsedOrder : slots.length + 1,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setFeedback(null);
    const payload = buildPayload();
    if (!payload) return;

    setSaving(true);

    if (editingId) {
      const { data, error } = await updateTimetableSlot(editingId, payload);
      setSaving(false);

      if (error || !data) {
        setFeedback({
          type: "error",
          text:
            error ||
            "We could not save your changes to this class time. Please try again.",
        });
        return;
      }

      setSlots((prev) =>
        prev
          .map((item) => (item.id === editingId ? data : item))
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      );

      setEditingId(null);
      setSelectedCourseCode("");
      setForm(makeEmptyForm(slots.length + 1));
      setFeedback({
        type: "success",
        text: `Updated ${data.course_code} on ${data.day} (${data.time_slot}).`,
      });
      return;
    }

    const { data, error } = await createTimetableSlot(payload);
    setSaving(false);

    if (error || !data) {
      setFeedback({
        type: "error",
        text:
          error ||
          "We could not add this class time right now. Please try again.",
      });
      return;
    }

    setSlots((prev) =>
      [...prev, data].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    );

    setSelectedCourseCode("");
    setForm(makeEmptyForm(slots.length + 2, payload.day));
    setFeedback({
      type: "success",
      text: `Added ${data.course_code} on ${data.day} (${data.time_slot}).`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRow?.id || deletingId) return;

    const target = pendingDeleteRow;
    setDeletingId(target.id);
    setFeedback(null);

    const { error } = await deleteTimetableSlot(target.id);
    setDeletingId(null);
    setPendingDeleteRow(null);

    if (error) {
      setFeedback({
        type: "error",
        text:
          error ||
          `We could not remove ${target.course_code} right now. Please try again.`,
      });
      return;
    }

    setSlots((prev) => prev.filter((item) => item.id !== target.id));

    if (editingId === target.id) resetForm();

    setFeedback({
      type: "success",
      text: `Removed ${target.course_code} (${target.day} · ${target.time_slot}) from the timetable.`,
    });
  };

  const totalUnits = filteredSlots.length;
  const venuesCount = new Set(
    slots.map((s) => s.venue.trim()).filter(Boolean)
  ).size;

  return (
    <main className={styles.page}>
      <Navbar />

      <AdminGuard
        title="Weekly Timetable"
        subtitle="Set up class days, lecture times, and halls for 100-level students."
        backHref="/admin"
        backLabel="Back to Admin Desk"
      >
        <div className={styles.container}>
          {/* HERO */}
          <section className={styles.hero}>
            <div className={styles.heroPattern} />

            <div className={styles.heroContent}>
              <div className={styles.heroEyebrow}>
                <CalendarDays size={14} />
                <span>ACADEMIC SCHEDULING</span>
              </div>

              <h1>
                Weekly
                <br />
                <span>Timetable.</span>
              </h1>

              <p>
                Organize lectures, manage class locations, and keep the
                100-level schedule up to date.
              </p>

              <div className={styles.heroBottom}>
                <span className={styles.heroStatus}>
                  <span className={styles.statusDot} />
                  Schedule management
                </span>
                <span className={styles.heroMeta}>
                  {loading ? "Syncing..." : `${slots.length} scheduled classes`}
                </span>
              </div>
            </div>

            <div className={styles.heroGraphic}>
              <div className={styles.graphicCircle}>
                <CalendarDays size={42} strokeWidth={1.4} />
              </div>
              <div className={styles.graphicMiniCard}>
                <Clock size={14} />
                <span>Class planning</span>
              </div>
              <div className={styles.graphicAccent} />
            </div>
          </section>

          {/* OVERVIEW */}
          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <CalendarCheck size={18} />
              </div>
              <span className={styles.statLabel}>Total classes</span>
              <strong>{loading ? "—" : slots.length}</strong>
              <span className={styles.statFoot}>Scheduled sessions</span>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.oliveIcon}`}>
                <CalendarDays size={18} />
              </div>
              <span className={styles.statLabel}>Active days</span>
              <strong>{loading ? "—" : activeDaysCount}</strong>
              <span className={styles.statFoot}>Days with lectures</span>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.creamIcon}`}>
                <Layers3 size={18} />
              </div>
              <span className={styles.statLabel}>Filtered classes</span>
              <strong>{loading ? "—" : filteredSlots.length}</strong>
              <span className={styles.statFoot}>Currently visible</span>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.venueIcon}`}>
                <MapPin size={18} />
              </div>
              <span className={styles.statLabel}>Lecture venues</span>
              <strong>{loading ? "—" : venuesCount}</strong>
              <span className={styles.statFoot}>Locations in use</span>
            </div>
          </section>

          {/* FEEDBACK */}
          {feedback && (
            <div
              className={`${styles.feedback} ${
                feedback.type === "error" ? styles.feedbackError : styles.feedbackSuccess
              }`}
              role="status"
            >
              {feedback.type === "error" ? (
                <AlertCircle size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss message"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* EDITOR */}
          <section className={styles.editorCard}>
            <div className={styles.editorHeader}>
              <div className={styles.editorHeading}>
                <div className={styles.editorIcon}>
                  {editingId ? <Pencil size={18} /> : <Plus size={18} />}
                </div>
                <div>
                  <span className={styles.sectionEyebrow}>
                    {editingId ? "UPDATE SESSION" : "SCHEDULE BUILDER"}
                  </span>
                  <h2>{editingId ? "Edit class details" : "Add a class"}</h2>
                  <p>
                    {editingId
                      ? "Update the selected lecture information."
                      : "Create a new lecture slot for your weekly schedule."}
                  </p>
                </div>
              </div>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className={styles.cancelEdit}
                >
                  <X size={15} />
                  Cancel edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {courses.length > 0 && (
                <div className={styles.courseSelectWrap}>
                  <label className={styles.label}>
                    Select from course catalogue
                  </label>
                  <select
                    value={selectedCourseCode}
                    onChange={(e) => handleCourseQuickSelect(e.target.value)}
                    className={styles.input}
                  >
                    <option value="">Choose a course to auto-fill…</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.code}>
                        {course.code} — {course.name}
                      </option>
                    ))}
                  </select>
                  <span className={styles.fieldHint}>
                    Selecting a course automatically fills its code and name.
                  </span>
                </div>
              )}

              <div className={styles.formGridFour}>
                <div className={styles.field}>
                  <label className={styles.label}>Day *</label>
                  <select
                    value={form.day}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, day: e.target.value }))
                    }
                    className={styles.input}
                    required
                  >
                    {DAYS_OF_WEEK.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Time slot *</label>
                  <input
                    type="text"
                    placeholder="8:00 AM - 10:00 AM"
                    value={form.time_slot}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, time_slot: e.target.value }))
                    }
                    className={styles.input}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Course code *</label>
                  <input
                    type="text"
                    placeholder="CSC 101"
                    value={form.course_code}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, course_code: e.target.value }))
                    }
                    className={styles.input}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Display order</label>
                  <input
                    type="number"
                    min="1"
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sort_order: e.target.value }))
                    }
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formGridTwo}>
                <div className={styles.field}>
                  <label className={styles.label}>Class title *</label>
                  <input
                    type="text"
                    placeholder="Introduction to Computer Science"
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    className={styles.input}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Venue / lecture hall</label>
                  <input
                    type="text"
                    placeholder="New LT, ETF Hall, CS Lab 1..."
                    value={form.venue}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, venue: e.target.value }))
                    }
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formFooter}>
                <span className={styles.requiredHint}>
                  * Required fields
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className={styles.submitButton}
                >
                  {saving ? (
                    <>
                      <span className={styles.spinner} />
                      Saving...
                    </>
                  ) : editingId ? (
                    <>
                      <Pencil size={16} />
                      Save changes
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Add to timetable
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* TIMETABLE */}
          <section className={styles.scheduleSection}>
            <div className={styles.scheduleHeader}>
              <div>
                <span className={styles.sectionEyebrow}>WEEKLY OVERVIEW</span>
                <h2>Class schedule</h2>
                <p>Browse and manage scheduled lecture sessions.</p>
              </div>
              <div className={styles.scheduleCount}>
                <BookOpen size={15} />
                {filteredSlots.length} sessions
              </div>
            </div>

            {/* FILTER */}
                      <div className={styles.filters}>
              <div className={styles.dayFilters}>
                {["All", ...DAYS_OF_WEEK].map((day) => {
                  const active = selectedDayFilter === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDayFilter(day)}
                      className={`${styles.dayPill} ${active ? styles.dayPillActive : ""}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className={styles.searchWrap}>
                <Search size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search courses, halls or time..."
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* GROUPED LIST */}
            {loading ? (
              <div className={styles.loadingState}>
                <span className={styles.spinnerDark} />
                <p>Loading weekly timetable...</p>
              </div>
            ) : groupedByDay.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <CalendarDays size={25} />
                </div>
                <h3>No classes found</h3>
                <p>
                  {searchQuery || selectedDayFilter !== "All"
                          ? "No classes match your current filters. Try another day or clear your search."
                    : "Your timetable is empty. Add your first class using the schedule builder above."}
                </p>
                {(searchQuery || selectedDayFilter !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedDayFilter("All");
                    }}
                    className={styles.resetFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className={styles.dayGroups}>
                {groupedByDay.map(([day, daySlots]) => (
                  <section key={day} className={styles.dayGroup}>
                    <div className={styles.dayHeading}>
                      <div className={styles.dayHeadingIcon}>
                        <CalendarDays size={17} />
                      </div>
                      <h3>{day}</h3>
                      <span className={styles.dayClassCount}>
                        {daySlots.length}{" "}
                        {daySlots.length === 1 ? "class" : "classes"}
                      </span>
                    </div>

                    <div className={styles.classList}>
                      {daySlots.map((slot, index) => {
                        const isAskingConfirm = pendingDeleteRow?.id === slot.id;
                        const isDeletingThis = deletingId === slot.id;

                        return (
                          <article key={slot.id} className={styles.classCard}>
                            <div className={styles.classTime}>
                              <span>{String(index + 1).padStart(2, "0")}</span>
                              <strong>{slot.time_slot}</strong>
                            </div>

                            <div className={styles.classInfo}>
                              <div className={styles.classCode}>
                                {slot.course_code}
                              </div>
                              <h4>{slot.title}</h4>
                              <div className={styles.classMeta}>
                                       <span>
                                  <MapPin size={13} />
                                  {slot.venue || "Venue not set"}
                                </span>
                                <span>
                                  <Clock size={13} />
                                  {slot.time_slot}
                                </span>
                              </div>

                              {isAskingConfirm && (
                                <div className={styles.deleteConfirm}>
                                  <div className={styles.deleteConfirmText}>
                                    <strong>
                                      Remove this class from the timetable?
                                    </strong>
                                    <p>
                                      {slot.course_code} · {slot.day} · {slot.time_slot}
                                    </p>
                                  </div>
                                  <div className={styles.deleteConfirmActions}>
                                    <button
                                      type="button"
                                      disabled={isDeletingThis}
                                      onClick={handleConfirmDelete}
                                      className={styles.confirmDeleteButton}
                                    >
                                      {isDeletingThis
                                        ? "Removing..."
                                        : "Yes, remove"}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isDeletingThis}
                                      onClick={() => setPendingDeleteRow(null)}
                                      className={styles.keepButton}
                                    >
                                      Keep
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                                  <div className={styles.classActions}>
                              <button
                                type="button"
                                onClick={() => startEditing(slot)}
                                className={styles.editButton}
                              >
                                <Pencil size={14} />
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={() =>
                                  setPendingDeleteRow(
                                    isAskingConfirm ? null : slot
                                  )
                                }
                                className={styles.deleteButton}
                              >
                                <Trash2 size={14} />
                                {isDeletingThis ? "Removing..." : "Delete"}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </section>

          <footer className={styles.footerNote}>
            <div>
              <CalendarCheck size={16} />
              <span>100 Level · Computer Science</span>
            </div>
            <span>Timetable administration</span>
            <ArrowUpRight size={15} />
          </footer>
        </div>
      </AdminGuard>
    </main>
  );
}