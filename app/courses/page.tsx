"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookCheck,
  BookOpen,
  BookX,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ShoppingBag,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import {
  fetchCourses,
  fetchPurchases,
  type CourseRow,
  type PurchaseRow,
} from "../../lib/classDb";
import { supabase } from "../../lib/supabase";

const COOLDOWN_MS = 45_000;

function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [purchasesByCourse, setPurchasesByCourse] = useState<
    Record<string, PurchaseRow[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [revealedLecturer, setRevealedLecturer] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeCourse, setActiveCourse] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"menu" | "list" | "buy">("menu");

  const [studentName, setStudentName] = useState("");
  const [matricNo, setMatricNo] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [lastSubmitAt, setLastSubmitAt] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      console.log("[CoursesPage] Starting loadData...");
      setLoading(true);
      setDbError(null);

      try {
        const [courseResult, purchaseRows] = await Promise.all([
          fetchCourses(),
          fetchPurchases(),
        ]);

        const courseList = Array.isArray(courseResult)
          ? courseResult
          : courseResult?.data ?? [];
        const errorMsg = Array.isArray(courseResult)
          ? null
          : courseResult?.error ?? null;

        console.log("[CoursesPage] Loaded courses:", courseList.length, {
          errorMsg,
        });

        setCourses(courseList);
        setDbError(errorMsg);

        // Keep only verified purchases on the public list; pending rows stay in DB until verified
        const grouped: Record<string, PurchaseRow[]> = {};
        purchaseRows
          .filter((row) => row.status === "verified")
          .forEach((row) => {
            if (!grouped[row.course_code]) grouped[row.course_code] = [];
            grouped[row.course_code].push(row);
          });
        setPurchasesByCourse(grouped);
      } catch (err) {
        console.error("[CoursesPage] Unexpected error loading data:", err);
        setDbError(
          err instanceof Error ? err.message : "Unexpected error loading data"
        );
      } finally {
        setLoading(false);
        console.log("[CoursesPage] loadData finished.");
      }
    }

    loadData();
  }, []);

  const startLongPress = (code: string) => {
    clearLongPress();
    timerRef.current = setTimeout(() => {
      setRevealedLecturer(code);
    }, 500);
  };

  const clearLongPress = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const toggleTextbookPanel = (code: string) => {
    if (activeCourse === code) {
      console.log("[CoursesPage] Closing textbook panel for:", code);
      setActiveCourse(null);
    } else {
      console.log("[CoursesPage] Opening textbook panel for:", code);
      setActiveCourse(code);
      setActiveView("menu");
      setStudentName("");
      setMatricNo("");
      setHoneypot("");
      setFormError(null);
    }
  };

  const handleCopyAccount = (accountNumber: string) => {
    navigator.clipboard?.writeText(accountNumber);
    setCopiedAccount(accountNumber);
    setTimeout(() => setCopiedAccount(null), 2000);
  };

  const handlePurchaseAndRedirect = async (
    e: React.FormEvent,
    course: CourseRow
  ) => {
    e.preventDefault();
    setFormError(null);

    // Silent bot trap
    if (honeypot.trim().length > 0) {
      return;
    }

    const cleanName = studentName.trim().replace(/\s+/g, " ");
    const cleanMatric = matricNo.trim().toUpperCase().replace(/\s+/g, "");

    if (submitting) return;

    // 1. Name validation: at least 3 chars, letters/spaces/hyphens/apostrophes, and at least two name parts
    const nameParts = cleanName.split(/\s+/).filter(Boolean);
    if (
      cleanName.length < 3 ||
      nameParts.length < 2 ||
      !/^[A-Za-z][A-Za-z\s'.-]*$/.test(cleanName)
    ) {
      setFormError("Please enter your full name (first and last name).");
      return;
    }

    // 2. Matric / Reg number validation
    if (cleanMatric.length < 5 || !/^[A-Z0-9/-]+$/.test(cleanMatric)) {
      setFormError("Please enter a valid Matric / Reg number (e.g. CSC/26/045).");
      return;
    }

    // 3. Anti-spam cooldown
    const now = Date.now();
    if (now - lastSubmitAt < COOLDOWN_MS) {
      const secondsLeft = Math.ceil((COOLDOWN_MS - (now - lastSubmitAt)) / 1000);
      setFormError(
        `Please wait ${secondsLeft}s before submitting another purchase request.`
      );
      return;
    }

    setSubmitting(true);

    try {
      // 4. Check DB for existing purchase with same course_code + normalized student_name
      const { data: existingRows, error: checkError } = await supabase
        .from("textbook_purchases")
        .select("id, student_name")
        .eq("course_code", course.code);

      if (checkError) {
        console.error("[CoursesPage] Duplicate check failed:", checkError);
        setFormError("Could not verify existing requests. Please try again.");
        setSubmitting(false);
        return;
      }

      const targetName = normalizeName(cleanName);
      const duplicateByName = (existingRows ?? []).some(
        (r) => normalizeName(r.student_name ?? "") === targetName
      );

      if (duplicateByName) {
        setFormError(
          `A purchase request under "${cleanName}" for ${course.code} already exists.`
        );
        setSubmitting(false);
        return;
      }

      const formattedDate = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      const newRecord: PurchaseRow = {
        course_code: course.code,
        student_name: cleanName,
        matric_no: cleanMatric,
        purchase_date: formattedDate,
        status: "pending",
        collected: false,
      };

      console.log("[CoursesPage] Inserting pending purchase:", newRecord);
      const { error } = await supabase
        .from("textbook_purchases")
        .insert(newRecord);

      if (error) {
        if (error.code === "23505") {
          setFormError(
            `A purchase request under "${cleanName}" for ${course.code} has already been submitted.`
          );
        } else {
          console.error("[CoursesPage] Purchase insert failed:", error);
          setFormError("Could not save purchase right now. Please try again.");
        }
        setSubmitting(false);
        return;
      }

      setLastSubmitAt(Date.now());
      setSubmitting(false);

      console.log(
        "[CoursesPage] Purchase saved as pending (hidden from public list until verified)."
      );

      const cleanPhone = (course.whatsapp_number || "").replace(/\D/g, "");
      const priceLabel = course.textbook_price || "";
      const bookLabel = course.textbook_title || course.name;
      const message = [
        "Hello CS100 Textbook Desk,",
        `I want to confirm my textbook purchase for *${course.code}* (${bookLabel})${priceLabel ? ` - ${priceLabel}` : ""}.`,
        `Name: ${cleanName}`,
        `Matric No: ${cleanMatric}`,
      ].join("\n");

      const encoded = encodeURIComponent(message);
      const whatsappUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`;

      setStudentName("");
      setMatricNo("");
      setFormError(null);
      setActiveView("list");

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("[CoursesPage] Unexpected purchase error:", err);
      setFormError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <main>
      <Navbar />
      <section className="courses-section">
        <Link href="/" className="text-link" style={{ marginBottom: "24px" }}>
          <ArrowLeft size={16} /> Back to home
        </Link>

        <div className="courses-header">
          <div className="section-heading">
            <span className="eyebrow">100 LEVEL CURRICULUM</span>
            <h2>Course Directory</h2>
            <p>
              Tap <strong>Textbook Available</strong> to view buyers or purchase.{" "}
              <strong>Long-press any card to reveal the lecturer.</strong>
            </p>
          </div>
          <div className="course-count">
            <span>{courses.reduce((sum, c) => sum + c.units, 0)}</span>
            <small>TOTAL UNITS</small>
          </div>
        </div>

        {loading && (
          <p className="empty-buyers" style={{ marginBottom: "16px" }}>
            Loading courses from database...
          </p>
        )}

        {!loading && dbError && (
          <p className="empty-buyers" style={{ marginBottom: "16px" }}>
            Supabase error: {dbError}
          </p>
        )}

        {!loading && !dbError && courses.length === 0 && (
          <div className="buyers-box" style={{ marginBottom: "16px" }}>
            <p className="empty-buyers">
              No courses found in the database yet. Seed the{" "}
              <strong>courses</strong> table in Supabase to display courses here.
            </p>
          </div>
        )}

        <div className="announcement-grid">
          {courses.map((course) => {
            const isLecturerShown = revealedLecturer === course.code;
            const isPanelOpen = activeCourse === course.code;
            const buyers = purchasesByCourse[course.code] ?? [];
            const hasAccount = Boolean(
              course.bank_name || course.account_number || course.account_name
            );

            return (
              <article
                key={course.code}
                id={course.code.toLowerCase().replace(/\s+/g, "-")}
                className="announcement-card course-press-card"
                onPointerDown={() => startLongPress(course.code)}
                onPointerUp={clearLongPress}
                onPointerLeave={clearLongPress}
                onPointerCancel={clearLongPress}
                onContextMenu={(e) => e.preventDefault()}
              >
                <div className="announcement-meta">
                  <span className="announcement-tag">{course.code}</span>
                  <span>{course.units} CREDIT UNITS</span>
                </div>

                <h3>{course.name}</h3>
                <p>{course.topics}</p>

                {course.textbook_available ? (
                  <button
                    type="button"
                    className="textbook-status available clickable"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => toggleTextbookPanel(course.code)}
                  >
                    <BookCheck size={15} />
                    <span>
                      <strong>Textbook Available</strong>
                      {course.textbook_price && ` · ${course.textbook_price}`}
                    </span>
                    <ChevronDown
                      size={15}
                      style={{
                        marginLeft: "auto",
                        transform: isPanelOpen
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                        transition: "transform 0.2s",
                      }}
                    />
                  </button>
                ) : (
                  <div className="textbook-status unavailable">
                    <BookX size={15} />
                    <span>
                      <strong>No Textbook Yet</strong> · Check back later
                    </span>
                  </div>
                )}

                {course.textbook_available && isPanelOpen && (
                  <div
                    className="textbook-panel"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    {course.textbook_title && (
                      <p className="textbook-book-title">
                        {course.textbook_title}
                        {course.textbook_price && (
                          <>
                            {" "}
                            — <span>{course.textbook_price}</span>
                          </>
                        )}
                      </p>
                    )}

                    <div className="textbook-options">
                      <button
                        type="button"
                        className={`tb-option-btn ${
                          activeView === "list" ? "active" : ""
                        }`}
                        onClick={() => {
                          setFormError(null);
                          setActiveView("list");
                        }}
                      >
                        <Users size={15} />
                        View purchased ({buyers.length})
                      </button>

                      <button
                        type="button"
                        className={`tb-option-btn primary ${
                          activeView === "buy" ? "active" : ""
                        }`}
                        onClick={() => {
                          setFormError(null);
                          setActiveView("buy");
                        }}
                      >
                        <ShoppingBag size={15} />
                        Purchase textbook
                      </button>
                    </div>

                    {activeView === "list" && (
                      <div className="buyers-box">
                        <div className="buyers-header">
                          <span>STUDENTS WHO HAVE PURCHASED</span>
                          <span>{buyers.length} STUDENTS</span>
                        </div>
                        {buyers.length === 0 ? (
                          <p className="empty-buyers">
                            No verified purchases to display yet.
                          </p>
                        ) : (
                          <ul className="buyers-list">
                            {buyers.map((student, i) => {
                              const isCollected = Boolean(student.collected);

                              return (
                                <li key={student.id ?? `${student.matric_no}-${i}`}>
                                  <div>
                                    <strong>{student.student_name}</strong>
                                    <small>{student.matric_no}</small>
                                  </div>
                                  <span
                                    className="paid-pill"
                                    style={
                                      isCollected
                                        ? {
                                            background: "#DCFCE7",
                                            color: "#166534",
                                            borderColor: "#86EFAC",
                                          }
                                        : undefined
                                    }
                                  >
                                    {isCollected ? (
                                      <BookCheck size={13} />
                                    ) : (
                                      <CheckCircle2 size={13} />
                                    )}{" "}
                                    {isCollected
                                      ? `Collected · ${student.purchase_date}`
                                      : student.purchase_date}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}

                    {activeView === "buy" && (
                      <div className="purchase-box">
                        {hasAccount && (
                          <div className="account-card">
                            <div className="account-top">
                              <span>PAYMENT ACCOUNT DETAILS</span>
                              {course.account_number && (
                                <button
                                  type="button"
                                  className="copy-btn"
                                  onClick={() =>
                                    handleCopyAccount(course.account_number!)
                                  }
                                >
                                  {copiedAccount === course.account_number ? (
                                    <>
                                      <Check size={12} /> Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy size={12} /> Copy Acct
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            <div className="account-rows">
                              <div>
                                <small>Bank</small>
                                <strong>{course.bank_name || "—"}</strong>
                              </div>
                              <div>
                                <small>Account Number</small>
                                <strong className="acct-num">
                                  {course.account_number || "—"}
                                </strong>
                              </div>
                              <div>
                                <small>Account Name</small>
                                <strong>{course.account_name || "—"}</strong>
                              </div>
                              <div>
                                <small>Amount</small>
                                <strong>{course.textbook_price || "—"}</strong>
                              </div>
                            </div>
                          </div>
                        )}

                        <form
                          className="purchase-form"
                          onSubmit={(e) => handlePurchaseAndRedirect(e, course)}
                        >
                             {/* Hidden honeypot field to block automated bots */}
                          <input
                            type="text"
                            name="website"
                            tabIndex={-1}
                            autoComplete="off"
                            value={honeypot}
                            onChange={(e) => setHoneypot(e.target.value)}
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              left: "-9999px",
                              width: "1px",
                              height: "1px",
                              opacity: 0,
                              pointerEvents: "none",
                            }}
                          />

                          <input
                            type="text"
                            placeholder="Your Full Name"
                            value={studentName}
                            onChange={(e) => {
                              setStudentName(e.target.value);
                              if (formError) setFormError(null);
                            }}
                            required
                          />
                          <input
                            type="text"
                            placeholder="Matric / Reg No. (e.g. CSC/26/045)"
                            value={matricNo}
                            onChange={(e) => {
                              setMatricNo(e.target.value);
                              if (formError) setFormError(null);
                            }}
                            required
                          />

                          {formError && (
                            <p
                              className="empty-buyers"
                              style={{
                                color: "#991B1B",
                                fontWeight: 600,
                                margin: 0,
                              }}
                            >
                              {formError}
                            </p>
                          )}

                          <button
                            type="submit"
                            className="single-confirm-btn"
                            disabled={submitting}
                          >
                            {submitting ? "Saving..." : "Purchase"}
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                )}

                {isLecturerShown ? (
                  <div className="lecturer-reveal">
                    <div className="lecturer-info">
                      <UserCheck size={16} />
                      <span>
                        <small>COURSE LECTURER</small>
                        <strong>{course.lecturer}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="lecturer-close"
                      aria-label="Hide lecturer"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => setRevealedLecturer(null)}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <span className="press-hint">Hold card to view lecturer</span>
                )}

                {course.textbook_available ? (
                  <Link
                    href="/materials"
                    className="announcement-read"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <BookOpen size={15} /> View course materials
                  </Link>
                ) : (
                  <span className="announcement-read disabled-link">
                    <BookOpen size={15} /> Materials pending
                  </span>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}