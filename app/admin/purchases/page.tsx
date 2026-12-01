"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookCheck,
  BookOpen,
  CheckCircle2,
  Clock3,
  Search,
  ShieldCheck,
  RefreshCw,
  PackageCheck,
  GraduationCap,
  Trash2,
  X,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import AdminGuard from "../../../components/AdminGuard";
import styles from "./AdminPurchases.module.css";
import {
  deletePurchase,
  fetchCourses,
  fetchPurchases,
  updatePurchaseCollected,
  updatePurchaseStatus,
  type CourseRow,
  type PurchaseRow,
} from "../../../lib/classDb";

type StatusFilter = "ALL" | "pending" | "verified";

export default function AdminPurchasesPage() {
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updatingCollectedId, setUpdatingCollectedId] =
    useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeleteRow, setPendingDeleteRow] =
    useState<PurchaseRow | null>(null);

  const loadData = async () => {
    setLoading(true);

    try {
      const [rows, courseRes] = await Promise.all([
        fetchPurchases(),
        fetchCourses(),
      ]);

      setPurchases(rows);

      const list = Array.isArray(courseRes)
        ? courseRes
        : courseRes?.data ?? [];

      setCourses(list);
    } catch (error) {
      console.error("Failed to load purchase data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const courseLookup = useMemo(() => {
    const map = new Map<string, CourseRow>();

    for (const course of courses) {
      map.set(course.code.trim().toUpperCase(), course);
    }

    return map;
  }, [courses]);

  const getTextbookLabel = (courseCode: string) => {
    const course = courseLookup.get(courseCode.trim().toUpperCase());

    if (course?.textbook_title) {
      return course.textbook_price
        ? `${course.textbook_title} · ${course.textbook_price}`
        : course.textbook_title;
    }

    if (course?.name) return `${course.name} Textbook`;

    return `${courseCode} Textbook`;
  };

  const verifiedCount = purchases.filter(
    (p) => p.status === "verified"
  ).length;

  const pendingCount = purchases.filter(
    (p) => p.status !== "verified"
  ).length;

  const collectedCount = purchases.filter(
    (p) => p.status === "verified" && Boolean(p.collected)
  ).length;

  const awaitingHandoverCount = purchases.filter(
    (p) => p.status === "verified" && !Boolean(p.collected)
  ).length;

  const visiblePurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return purchases.filter((p) => {
      const matchesStatus =
        statusFilter === "ALL" || p.status === statusFilter;

      const matchesCourse =
        courseFilter === "ALL" ||
        p.course_code.trim().toUpperCase() ===
          courseFilter.trim().toUpperCase();

      const textbookLabel = getTextbookLabel(p.course_code);

      const matchesQuery =
        !q ||
        p.student_name?.toLowerCase().includes(q) ||
        p.matric_no?.toLowerCase().includes(q) ||
        p.course_code?.toLowerCase().includes(q) ||
        textbookLabel.toLowerCase().includes(q);

      return matchesStatus && matchesCourse && matchesQuery;
    });
  }, [purchases, statusFilter, courseFilter, searchQuery, courseLookup]);

  const handleMarkVerified = async (row: PurchaseRow) => {
    if (!row.id || row.status === "verified" || updatingId) return;

    setUpdatingId(row.id);

    try {
      const { error } = await updatePurchaseStatus(row.id, "verified");

      if (error) {
        console.error("Verification failed:", error);
        return;
      }

      setPurchases((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? { ...item, status: "verified" }
            : item
        )
      );
    } catch (error) {
      console.error("Verification error:", error);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkTextbookGiven = async (row: PurchaseRow) => {
    if (
      !row.id ||
      row.status !== "verified" ||
      Boolean(row.collected) ||
      updatingCollectedId
    )
      return;

    setUpdatingCollectedId(row.id);

    try {
      const { error } = await updatePurchaseCollected(row.id, true);

      if (error) {
        console.error("Handover update failed:", error);
        return;
      }

      setPurchases((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? { ...item, collected: true }
            : item
        )
      );
    } catch (error) {
      console.error("Handover error:", error);
    } finally {
      setUpdatingCollectedId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRow?.id || deletingId) return;

    const targetId = pendingDeleteRow.id;
    setDeletingId(targetId);

    try {
      const { error } = await deletePurchase(targetId);

      if (error) {
        console.error("Failed to delete purchase:", error);
        return;
      }

      setPurchases((prev) => prev.filter((item) => item.id !== targetId));
      setPendingDeleteRow(null);
    } catch (error) {
      console.error("Delete error:", error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className={styles.purchaseAdmin}>
      <Navbar />

      <AdminGuard
        title="Textbook Purchase Verification"
        subtitle="Search by student name or matric number, verify payments, and record textbook handover."
        backHref="/admin"
        backLabel="Back to Admin Desk"
      >
        <div className={styles.dashboard}>
          {/* HEADER */}
          <header className={styles.header}>
            <div className={styles.headerText}>
              <div className={styles.eyebrow}>
                <ShieldCheck size={14} />
                <span>ACADEMIC ADMINISTRATION</span>
              </div>

              <h1>Textbook Management</h1>

              <p>
                Manage student payments, verify purchases and track textbook
                distribution.
              </p>
            </div>

            <button
              type="button"
              className={styles.refreshButton}
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? styles.spinning : ""}
              />
              <span>{loading ? "Refreshing..." : "Refresh data"}</span>
            </button>
          </header>

          {/* OVERVIEW */}
          <section className={styles.statsGrid}>
            <article className={`${styles.statCard} ${styles.totalCard}`}>
              <div className={styles.statTop}>
                <span>Total purchases</span>
                <div className={`${styles.statIcon} ${styles.iconMaroon}`}>
                  <BookOpen size={19} />
                </div>
              </div>

              <strong>{purchases.length}</strong>
              <span className={styles.statDescription}>
                Student purchase records
              </span>
              <div className={styles.statBottom}>
                <span>All submissions</span>
                <GraduationCap size={14} />
              </div>
            </article>

            <article className={`${styles.statCard} ${styles.pendingCard}`}>
              <div className={styles.statTop}>
                <span>Awaiting payment</span>
                <div className={`${styles.statIcon} ${styles.iconAmber}`}>
                  <Clock3 size={19} />
                </div>
              </div>

              <strong>{pendingCount}</strong>
              <span className={styles.statDescription}>
                Not yet verified
              </span>
              <div className={styles.statBottom}>
                <span>Needs review</span>
                <Clock3 size={14} />
              </div>
            </article>

            <article className={`${styles.statCard} ${styles.verifiedCard}`}>
              <div className={styles.statTop}>
                <span>Payment verified</span>
                <div className={`${styles.statIcon} ${styles.iconOlive}`}>
                  <CheckCircle2 size={19} />
                </div>
              </div>

              <strong>{verifiedCount}</strong>
              <span className={styles.statDescription}>
                Confirmed purchases
              </span>
              <div className={styles.statBottom}>
                <span>Payments confirmed</span>
                <ShieldCheck size={14} />
              </div>
            </article>

            <article className={`${styles.statCard} ${styles.collectedCard}`}>
              <div className={styles.statTop}>
                <span>Books collected</span>
                <div className={`${styles.statIcon} ${styles.iconDark}`}>
                  <PackageCheck size={19} />
                </div>
              </div>

              <strong>{collectedCount}</strong>
              <span className={styles.statDescription}>
                Successfully handed over
              </span>
              <div className={styles.statBottom}>
                <span>Distribution completed</span>
                <BookCheck size={14} />
              </div>
            </article>
          </section>

          {/* PROGRESS */}
          <section className={styles.progressSection}>
            <div className={styles.progressHeader}>
              <div>
                <h2>Distribution overview</h2>
                <p>Payment confirmation and textbook collection progress</p>
              </div>

              <span className={styles.progressPercentage}>
                {verifiedCount > 0
                  ? Math.round((collectedCount / verifiedCount) * 100)
                  : 0}
                % collected
              </span>
            </div>

            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{
                  width: `${
                    verifiedCount > 0
                      ? (collectedCount / verifiedCount) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className={styles.progressLegend}>
              <span>
                <i className={styles.legendCollected} />
                {collectedCount} collected
              </span>
              <span>
                <i className={styles.legendAwaiting} />
                {awaitingHandoverCount} awaiting collection
              </span>
            </div>
          </section>

          {/* RECORDS */}
          <section className={styles.recordsSection}>
            <div className={styles.recordsHeading}>
              <div>
                <div className={styles.sectionEyebrow}>
                  PURCHASE MANAGEMENT
                </div>
                <h2>Student records</h2>
                <p>Search, filter and manage each textbook purchase.</p>
              </div>

              <div className={styles.recordCount}>
                <span>{visiblePurchases.length}</span>
                <span>records</span>
              </div>
            </div>

            {/* SEARCH + COURSE */}
            <div className={styles.toolbar}>
              <div className={styles.searchBox}>
                <Search size={17} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, matric number or textbook..."
                  aria-label="Search textbook purchase records"
                />

                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className={styles.clearSearch}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className={styles.courseSelectWrap}>
                <BookOpen size={16} />
                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  aria-label="Filter by course"
                >
                  <option value="ALL">All textbooks</option>
                  {courses.map((course) => (
                    <option key={course.code} value={course.code}>
                      {course.code} — {course.textbook_title || course.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* STATUS TABS */}
            <div className={styles.filterTabs}>
              {[
                { key: "ALL", label: "All records", count: purchases.length },
                { key: "pending", label: "Pending", count: pendingCount },
                { key: "verified", label: "Verified", count: verifiedCount },
              ].map((tab) => (
                <button
                  type="button"
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key as StatusFilter)}
                  className={`${styles.filterTab} ${
                    statusFilter === tab.key ? styles.filterActive : ""
                  }`}
                >
                  {tab.label}
                  <span>{tab.count}</span>
                </button>
              ))}
            </div>

                      {/* STUDENT LIST */}
                <div className={styles.purchaseList}>
                  {loading ? (
                    <div className={styles.stateBox}>
                      <RefreshCw size={22} className={styles.spinning} />
                      <h3>Loading purchase records</h3>
                      <p>Fetching the latest textbook submissions...</p>
                    </div>
                  ) : visiblePurchases.length === 0 ? (
                    <div className={styles.stateBox}>
                      <div className={styles.emptyIcon}>
                        <Search size={22} />
                      </div>
                      <h3>No purchase records found</h3>
                      <p>
                        Try changing your search or selecting another filter.
                      </p>
                      {(searchQuery ||
                        courseFilter !== "ALL" ||
                        statusFilter !== "ALL") && (
                        <button
                          type="button"
                          className={styles.resetFilters}
                          onClick={() => {
                            setSearchQuery("");
                            setCourseFilter("ALL");
                            setStatusFilter("ALL");
                          }}
                        >
                          Clear all filters
                        </button>
                      )}
                    </div>
                  ) : (
                    visiblePurchases.map((row) => {
                      const isVerified = row.status === "verified";
                      const isCollected = Boolean(row.collected);
                      const isBusyStatus = updatingId === row.id;
                      const isBusyCollected = updatingCollectedId === row.id;
                      const isBusyDelete = deletingId === row.id;
                      const textbookLabel = getTextbookLabel(row.course_code);

                      return (
                        <article
                          className={styles.purchaseRow}
                          key={row.id ?? `${row.matric_no}-${row.course_code}`}
                        >
                          <div className={styles.cardTopBar}>
                            <div className={styles.studentBlock}>
                              <div className={styles.courseBadge}>
                                <BookOpen size={15} />
                                <span>{row.course_code}</span>
                              </div>

                              <div className={styles.studentInfo}>
                                <div className={styles.textbookName}>
                                  {textbookLabel}
                                </div>

                                <h3>{row.student_name}</h3>

                                <div className={styles.studentMeta}>
                                  <span className={styles.matricNumber}>
                                    {row.matric_no}
                                  </span>
                                  <span className={styles.metaDivider} />
                                  <span>{row.purchase_date}</span>
                                </div>
                              </div>
                            </div>

                            {row.id && (
                              <button
                                type="button"
                                disabled={deletingId !== null}
                                onClick={() => setPendingDeleteRow(row)}
                                className={styles.deleteButton}
                                aria-label={`Delete purchase for ${row.student_name}`}
                                title={
                                  isBusyDelete
                                    ? "Deleting..."
                                    : `Delete purchase for ${row.student_name}`
                                }
                              >
                                <Trash2
                                  size={16}
                                  className={
                                    isBusyDelete ? styles.spinning : ""
                                  }
                                />
                              </button>
                            )}
                          </div>

                          <div className={styles.rowRight}>
                            <div className={styles.statusStack}>
                              <span
                                className={`${styles.statusBadge} ${
                                  isVerified
                                    ? styles.verifiedBadge
                                    : styles.pendingBadge
                                }`}
                              >
                                <span className={styles.statusDot} />
                                {isVerified
                                  ? "Payment verified"
                                  : "Pending payment"}
                              </span>

                              {isVerified && (
                                <span
                                  className={`${styles.handoverBadge} ${
                                    isCollected
                                      ? styles.collectedBadge
                                      : styles.awaitingBadge
                                  }`}
                                >
                                  {isCollected ? (
                                    <>
                                      <BookCheck size={13} />
                                      Collected
                                    </>
                                  ) : (
                                    <>
                                      <PackageCheck size={13} />
                                      Awaiting handover
                                    </>
                                  )}
                                </span>
                              )}
                            </div>

                            <div className={styles.rowActions}>
                              {!isVerified ? (
                                <button
                                  type="button"
                                  disabled={
                                    isBusyStatus || updatingId !== null
                                  }
                                  onClick={() => handleMarkVerified(row)}
                                  className={styles.verifyButton}
                                >
                                  <CheckCircle2 size={15} />
                                  {isBusyStatus
                                    ? "Verifying..."
                                    : "Verify payment"}
                                </button>
                              ) : !isCollected ? (
                                <button
                                  type="button"
                                  disabled={
                                    isBusyCollected ||
                                    updatingCollectedId !== null
                                  }
                                  onClick={() => handleMarkTextbookGiven(row)}
                                  className={styles.handoverButton}
                                >
                                  <BookCheck size={15} />
                                  {isBusyCollected
                                    ? "Saving..."
                                    : "Mark as collected"}
                                </button>
                              ) : (
                                <div className={styles.completedAction}>
                                  <CheckCircle2 size={15} />
                                  Completed
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
            

            <footer className={styles.recordsFooter}>
              <ShieldCheck size={14} />
              <span>Secure administrative records · Authorized staff only</span>
            </footer>
          </section>
        </div>

        {/* CUSTOM DELETE CONFIRMATION MODAL */}
        {pendingDeleteRow && (
          <div
            className={styles.modalBackdrop}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            onClick={() => {
              if (!deletingId) setPendingDeleteRow(null);
            }}
          >
            <div
              className={styles.modalCard}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <div className={styles.modalIcon}>
                  <Trash2 size={18} />
                </div>

                <button
                  type="button"
                  className={styles.modalClose}
                  aria-label="Close confirmation dialog"
                  disabled={Boolean(deletingId)}
                  onClick={() => setPendingDeleteRow(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <h3 id="delete-modal-title" className={styles.modalTitle}>
                Delete student record?
              </h3>

              <p className={styles.modalText}>
                This permanently removes{" "}
                <strong>{pendingDeleteRow.student_name}</strong> (
                {pendingDeleteRow.matric_no} · {pendingDeleteRow.course_code})
                from the textbook purchase list.
              </p>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  disabled={Boolean(deletingId)}
                  onClick={() => setPendingDeleteRow(null)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className={styles.confirmDeleteButton}
                  disabled={Boolean(deletingId)}
                  onClick={handleConfirmDelete}
                >
                  <Trash2 size={15} />
                  <span>
                    {deletingId ? "Deleting..." : "Yes, delete"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminGuard>
    </main>
  );
}