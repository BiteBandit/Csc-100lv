"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookCheck,
  BookOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  GraduationCap,
  Layers3,
} from "lucide-react";

import Navbar from "../../../components/Navbar";
import AdminGuard from "../../../components/AdminGuard";

import {
  createCourse,
  deleteCourse,
  fetchCourses,
  updateCourse,
  type CourseInput,
  type CourseRow,
} from "../../../lib/classDb";

import styles from "./AdminCourses.module.css";

type CourseFormState = {
  code: string;
  name: string;
  units: string;
  lecturer: string;
  topics: string;
  sort_order: string;
  textbook_available: boolean;
  textbook_title: string;
  textbook_price: string;
  bank_name: string;
  account_number: string;
  account_name: string;
  whatsapp_number: string;
};

function makeEmptyForm(nextOrder = 1): CourseFormState {
  return {
    code: "",
    name: "",
    units: "3",
    lecturer: "",
    topics: "",
    sort_order: String(nextOrder),
    textbook_available: false,
    textbook_title: "",
    textbook_price: "",
    bank_name: "",
    account_number: "",
    account_name: "",
    whatsapp_number: "",
  };
}

function rowToForm(row: CourseRow): CourseFormState {
  return {
    code: row.code ?? "",
    name: row.name ?? "",
    units: String(row.units ?? 3),
    lecturer: row.lecturer ?? "",
    topics: row.topics ?? "",
    sort_order: String(row.sort_order ?? 1),
    textbook_available: Boolean(row.textbook_available),
    textbook_title: row.textbook_title ?? "",
    textbook_price: row.textbook_price ?? "",
    bank_name: row.bank_name ?? "",
    account_number: row.account_number ?? "",
    account_name: row.account_name ?? "",
    whatsapp_number: row.whatsapp_number ?? "",
  };
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CourseFormState>(() => makeEmptyForm(1));
  const [saving, setSaving] = useState(false);
  const [pendingDeleteRow, setPendingDeleteRow] = useState<CourseRow | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function loadCourses() {
    setLoading(true);
    try {
      const res = await fetchCourses();
      const list = Array.isArray(res) ? res : res?.data ?? [];
      setCourses(list);
      setForm(makeEmptyForm(list.length + 1));
    } catch (error) {
      console.error("Failed to load courses:", error);
      setFeedback({
        type: "error",
        text: "We could not load your courses right now. Please refresh the page and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courses;

    return courses.filter(
      (c) =>
        (c.code ?? "").toLowerCase().includes(q) ||
        (c.name ?? "").toLowerCase().includes(q) ||
        (c.lecturer ?? "").toLowerCase().includes(q) ||
        (c.textbook_title ?? "").toLowerCase().includes(q)
    );
  }, [courses, searchQuery]);

  const textbookCount = courses.filter((c) => c.textbook_available).length;
  const totalUnits = courses.reduce((sum, c) => sum + Number(c.units || 0), 0);

  const startEditing = (row: CourseRow) => {
    setEditingId(row.id);
    setPendingDeleteRow(null);
    setForm(rowToForm(row));
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(makeEmptyForm(courses.length + 1));
    setFeedback(null);
  };

  const buildPayload = (): CourseInput | null => {
    const cleanCode = form.code.trim().toUpperCase();
    const cleanName = form.name.trim();
    const cleanLecturer = form.lecturer.trim();
    const cleanTopics = form.topics.trim();
    const parsedUnits = Number(form.units);
    const parsedOrder = Number(form.sort_order);

    if (!cleanCode || !cleanName) {
      setFeedback({
        type: "error",
        text: "Please enter both the course code and the course name.",
      });
      return null;
    }

    if (!Number.isFinite(parsedUnits) || parsedUnits < 1 || parsedUnits > 10) {
      setFeedback({
        type: "error",
        text: "Credit units must be a number from 1 to 10.",
      });
      return null;
    }

    return {
      code: cleanCode,
      name: cleanName,
      units: parsedUnits,
      lecturer: cleanLecturer || "To be announced",
      topics: cleanTopics || "Main class topics will be added soon",
      sort_order: Number.isFinite(parsedOrder)
        ? parsedOrder
        : courses.length + 1,
      textbook_available: form.textbook_available,
      textbook_title: form.textbook_title.trim() || null,
      textbook_price: form.textbook_price.trim() || null,
      bank_name: form.bank_name.trim() || null,
      account_number: form.account_number.trim() || null,
      account_name: form.account_name.trim() || null,
      whatsapp_number: form.whatsapp_number.trim() || null,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setFeedback(null);
    const payload = buildPayload();
    if (!payload) return;

    setSaving(true);

    if (editingId) {
      const { data, error } = await updateCourse(editingId, payload);
      setSaving(false);

      if (error || !data) {
        setFeedback({
          type: "error",
          text:
            error ||
            "We could not save your changes to this course. Please try again.",
        });
        return;
      }

      setCourses((prev) =>
        prev
          .map((item) => (item.id === editingId ? data : item))
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      );

      setEditingId(null);
      setForm(makeEmptyForm(courses.length + 1));
      setFeedback({
        type: "success",
        text: `Changes to ${data.code} have been saved.`,
      });
      return;
    }

    const { data, error } = await createCourse(payload);
    setSaving(false);

    if (error || !data) {
      setFeedback({
        type: "error",
        text:
          error || "We could not add this course right now. Please try again.",
      });
      return;
    }

    setCourses((prev) =>
      [...prev, data].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    );

    setForm(makeEmptyForm(courses.length + 2));
    setFeedback({
      type: "success",
      text: `${data.code} has been added to your course list.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRow?.id || deletingId) return;

    const target = pendingDeleteRow;
    setDeletingId(target.id);
    setFeedback(null);

    const { error } = await deleteCourse(target.id);
    setDeletingId(null);
    setPendingDeleteRow(null);

    if (error) {
      setFeedback({
        type: "error",
        text:
          error ||
          `We could not remove ${target.code} right now. Please try again.`,
      });
      return;
    }

    setCourses((prev) => prev.filter((item) => item.id !== target.id));

    if (editingId === target.id) {
      resetForm();
    }

    setFeedback({
      type: "success",
      text: `${target.code} has been removed from your course list.`,
    });
  };

  const updateField = <K extends keyof CourseFormState>(
    key: K,
    value: CourseFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <main className={styles.page}>
      <Navbar />

      <AdminGuard
        title="Courses & Textbooks"
        subtitle="Add, change, or remove courses, teachers, and textbook payment details."
        backHref="/admin"
        backLabel="Back to Admin Desk"
      >
        <div className={styles.dashboard}>
          {/* Hero */}
          <section className={styles.hero}>
            <div className={styles.heroContent}>
              <div className={styles.heroLabel}>
                <GraduationCap size={15} />
                CLASS & TEXTBOOK SETUP
              </div>

              <h1>
                Courses &amp;
                <br />
                <span>textbooks.</span>
              </h1>

              <p>
                Add new classes, update who teaches each course, and set up
                textbook prices and payment details in one place.
              </p>

              <div className={styles.heroBottom}>
                <span className={styles.heroStatus}>
                  <span className={styles.statusDot} />
                  LIVE COURSE LIST
                </span>
                <span className={styles.heroVersion}>ADMIN / 02</span>
              </div>
            </div>

            <div className={styles.heroArtwork}>
              <div className={styles.artCircle}>
                <BookOpen size={58} strokeWidth={1.2} />
              </div>
              <span className={styles.artText}>CLASSES</span>
              <span className={styles.artNumber}>100 LEVEL</span>
              <span className={styles.artDecor}>C / S</span>
            </div>
          </section>

          {/* Statistics */}
          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statHeader}>
                <span>Total courses</span>
                <div className={`${styles.statIcon} ${styles.iconMaroon}`}>
                  <BookOpen size={18} />
                </div>
              </div>
              <h2>{loading ? "—" : courses.length}</h2>
              <span className={styles.statCaption}>
                Classes currently listed
              </span>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statHeader}>
                <span>Total credit units</span>
                <div className={`${styles.statIcon} ${styles.iconCream}`}>
                  <Layers3 size={18} />
                </div>
              </div>
              <h2>{loading ? "—" : totalUnits}</h2>
              <span className={styles.statCaption}>
                Combined units across all classes
              </span>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statHeader}>
                <span>Courses with textbooks</span>
                <div className={`${styles.statIcon} ${styles.iconGreen}`}>
                  <BookCheck size={18} />
                </div>
              </div>
              <h2>{loading ? "—" : textbookCount}</h2>
              <span className={styles.statCaption}>
                Classes selling textbooks
              </span>
            </div>
          </section>

          {/* Form */}
          <section className={styles.formSection}>
            <div className={styles.formHeading}>
              <div>
                <span className={styles.eyebrow}>
                  {editingId ? "EDIT COURSE" : "NEW COURSE"}
                </span>
                <h2>{editingId ? "Change course details" : "Add a new course"}</h2>
                <p>
                  {editingId
                    ? "Update the details below and click save."
                    : "Fill in the details below to add a course for students."}
                </p>
              </div>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className={styles.cancelEdit}
                >
                  <X size={15} /> Stop editing
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.formSubheading}>
                <span className={styles.subheadingNumber}>01</span>
                <div>
                  <h3>Basic course details</h3>
                  <p>Code, title, units, and who teaches the class</p>
                </div>
              </div>

              <div className={styles.fieldsGrid}>
                <div className={styles.field}>
                  <label>Course code *</label>
                  <input
                    value={form.code}
                    onChange={(e) => updateField("code", e.target.value)}
                    placeholder="e.g. CSC 101"
                    required
                  />
                </div>

                <div className={`${styles.field} ${styles.fieldWide}`}>
                  <label>Course name *</label>
                  <input
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Introduction to Computer Science"
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label>Credit units</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={form.units}
                    onChange={(e) => updateField("units", e.target.value)}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label>List position</label>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => updateField("sort_order", e.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <label>Lecturer / Teacher</label>
                  <input
                    value={form.lecturer}
                    onChange={(e) => updateField("lecturer", e.target.value)}
                    placeholder="Lecturer name or To be announced"
                  />
                </div>

                <div className={`${styles.field} ${styles.fieldWide}`}>
                  <label>What this course covers</label>
                  <textarea
                    value={form.topics}
                    onChange={(e) => updateField("topics", e.target.value)}
                    placeholder="Write a short summary of what students will learn..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Textbook toggle */}
              <div className={styles.textbookToggle}>
                <div className={styles.toggleIcon}>
                  <BookCheck size={20} />
                </div>
                <div className={styles.toggleText}>
                  <strong>Textbook for this course</strong>
                  <span>
                    Turn this on if students can buy a textbook for this class
                  </span>
                </div>

                <label className={styles.switch}>
                  <input
                    type="checkbox"
                    checked={form.textbook_available}
                    onChange={(e) =>
                      updateField("textbook_available", e.target.checked)
                    }
                  />
                  <span className={styles.switchTrack} />
                </label>
              </div>

              {form.textbook_available && (
                <div className={styles.textbookPanel}>
                  <div className={styles.formSubheading}>
                    <span className={styles.subheadingNumber}>02</span>
                    <div>
                      <h3>Textbook price &amp; payment details</h3>
                      <p>
                        Students see these details when they want to buy the
                        book
                      </p>
                    </div>
                  </div>

                  <div className={styles.fieldsGrid}>
                    <div className={`${styles.field} ${styles.fieldWide}`}>
                      <label>Textbook name</label>
                      <input
                        value={form.textbook_title}
                        onChange={(e) =>
                          updateField("textbook_title", e.target.value)
                        }
                        placeholder="Enter the title of the textbook"
                      />
                    </div>

                    <div className={styles.field}>
                      <label>Price</label>
                      <input
                        value={form.textbook_price}
                        onChange={(e) =>
                          updateField("textbook_price", e.target.value)
                        }
                        placeholder="e.g. ₦3,500"
                      />
                    </div>

                    <div className={styles.field}>
                      <label>Bank name</label>
                      <input
                        value={form.bank_name}
                        onChange={(e) => updateField("bank_name", e.target.value)}
                        placeholder="e.g. OPay, Moniepoint, GTBank"
                      />
                    </div>

                    <div className={styles.field}>
                      <label>Account number</label>
                      <input
                        value={form.account_number}
                        onChange={(e) =>
                          updateField("account_number", e.target.value)
                        }
                        placeholder="10-digit account number"
                      />
                    </div>

                    <div className={styles.field}>
                      <label>Account name</label>
                      <input
                        value={form.account_name}
                        onChange={(e) =>
                          updateField("account_name", e.target.value)
                        }
                        placeholder="Name on the bank account"
                      />
                    </div>

                    <div className={`${styles.field} ${styles.fieldWide}`}>
                      <label>WhatsApp number for payment proof</label>
                      <input
                        value={form.whatsapp_number}
                        onChange={(e) =>
                          updateField("whatsapp_number", e.target.value)
                        }
                        placeholder="e.g. 2348012345678"
                      />
                    </div>
                  </div>
                </div>
              )}

              {feedback && (
                <div
                  className={`${styles.feedback} ${
                    feedback.type === "error"
                      ? styles.feedbackError
                      : styles.feedbackSuccess
                  }`}
                >
                  <span className={styles.feedbackDot} />
                  {feedback.text}
                </div>
              )}

              <div className={styles.formActions}>
                <button
                  type="submit"
                  disabled={saving}
                  className={styles.submitButton}
                >
                  {editingId ? <Pencil size={16} /> : <Plus size={16} />}
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Add course"}
                </button>

                {!editingId && (
                  <span className={styles.formNote}>
                    * means you must fill this field
                  </span>
                )}
              </div>
            </form>
          </section>

          {/* Course Directory */}
               <section className={styles.directorySection}>
            <div className={styles.directoryHeader}>
              <div>
                <span className={styles.eyebrow}>ALL COURSES</span>
                <h2>Course list</h2>
                <p>Search, edit, or remove any course below.</p>
              </div>

              <div className={styles.courseCount}>
                <span>{filteredCourses.length}</span>
                <small>showing</small>
              </div>
            </div>

            <div className={styles.searchBar}>
              <Search size={17} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by course code, name, lecturer, or textbook..."
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {loading ? (
              <div className={styles.stateBox}>
                <div className={styles.loader} />
                <p>Loading courses...</p>
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className={styles.stateBox}>
                <div className={styles.emptyIcon}>
                  <BookOpen size={24} />
                </div>
                <h3>No courses match that</h3>
                <p>
                  {searchQuery
                    ? "Try a different word or clear your search."
                    : "Use the form above to add your first course."}
                </p>
              </div>
            ) : (
              <div className={styles.courseList}>
                {filteredCourses.map((course, index) => {
                  const isAskingConfirm = pendingDeleteRow?.id === course.id;
                  const isDeletingThis = deletingId === course.id;

                  return (
                    <article className={styles.courseCard} key={course.id}>
                      <div className={styles.courseAccent} />

                      <div className={styles.courseIdentity}>
                        <div className={styles.courseCode}>
                          <span>{course.code}</span>
                          <span className={styles.courseOrdinal}>
                            #{String(index + 1).padStart(2, "0")}
                          </span>
                        </div>

                        <h3>{course.name}</h3>

                        <div className={styles.courseMeta}>
                          <span>
                            <Layers3 size={13} />
                            {course.units}{" "}
                            {course.units === 1 ? "credit unit" : "credit units"}
                          </span>
                          <span>
                            <GraduationCap size={13} />
                            {course.lecturer || "Lecturer not set yet"}
                          </span>
                        </div>

                        {course.textbook_available && (
                          <div className={styles.bookTag}>
                            <BookCheck size={13} />
                            Textbook available
                          </div>
                        )}

                        {course.textbook_available && course.textbook_title && (
                          <div className={styles.textbookInfo}>
                            <BookOpen size={14} />
                            <span>{course.textbook_title}</span>
                            {course.textbook_price && (
                              <strong>{course.textbook_price}</strong>
                            )}
                          </div>
                        )}

                        {isAskingConfirm && (
                          <div
                            role="alert"
                            style={{
                              marginTop: "12px",
                              padding: "12px 14px",
                              borderRadius: "10px",
                              background: "#FEF2F2",
                              border: "1px solid #FECACA",
                              color: "#7F1D1D",
                              fontSize: "13px",
                            }}
                          >
                            <strong>
                              Remove {course.code} ({course.name})?
                            </strong>
                            <p style={{ margin: "4px 0 10px" }}>
                              This will permanently delete this course. You
                              cannot undo it.
                            </p>
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                flexWrap: "wrap",
                              }}
                            >
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={handleConfirmDelete}
                                className={styles.deleteButton}
                                style={{
                                  background: "#991B1B",
                                  color: "#FFFFFF",
                                  borderColor: "#991B1B",
                                }}
                              >
                                <Trash2 size={14} />
                                {isDeletingThis
                                  ? "Removing..."
                                  : "Yes, remove course"}
                              </button>
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={() => setPendingDeleteRow(null)}
                                className={styles.editButton}
                              >
                                Keep course
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className={styles.courseActions}>
                        <button
                          type="button"
                          onClick={() => startEditing(course)}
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
                              isAskingConfirm ? null : course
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
            )}
          </section>

          <footer className={styles.footer}>
            <div className={styles.footerBrand}>
              <div className={styles.footerLogo}>A.</div>
              <span>Class Administration</span>
            </div>
            <span className={styles.footerMeta}>
              COURSE SETUP <i /> CS100 DEGREE 
            </span>
          </footer>
        </div>
      </AdminGuard>
    </main>
  );
}