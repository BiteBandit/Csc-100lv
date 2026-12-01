"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FileText,
  FolderOpen,
  RotateCcw,
  Search,
  BookOpen,
  GraduationCap,
  X,
  Sparkles,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import {
  fetchCourses,
  fetchCourseMaterials,
  type CourseMaterialRow,
  type CourseRow,
} from "../../lib/classDb";
import styles from "./MaterialsPage.module.css";

export default function MaterialsPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [materials, setMaterials] = useState<CourseMaterialRow[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadMaterialsPage() {
      setLoading(true);

      const [courseRes, materialRows] = await Promise.all([
        fetchCourses(),
        fetchCourseMaterials(),
      ]);

      const courseList = Array.isArray(courseRes)
        ? courseRes
        : courseRes?.data ?? [];

      setCourses(courseList);
      setMaterials(materialRows);
      setLoading(false);
    }

    loadMaterialsPage();
  }, []);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDropdownOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const countByCourse = useMemo(() => {
    const map: Record<string, number> = {};

    materials.forEach((m) => {
      const code = m.course_code.toUpperCase();
      map[code] = (map[code] || 0) + 1;
    });

    return map;
  }, [materials]);

  const selectedCourse = useMemo(() => {
    if (filter === "ALL") return null;

    return (
      courses.find(
        (c) => c.code.toUpperCase() === filter.toUpperCase()
      ) ?? null
    );
  }, [courses, filter]);

  const visibleMaterials = useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase();

    return materials.filter((m) => {
      const matchesCourse =
        filter === "ALL" ||
        m.course_code.toUpperCase() === filter.toUpperCase();

      const matchesQuery =
        !trimmedQuery ||
        m.title.toLowerCase().includes(trimmedQuery) ||
        m.material_type.toLowerCase().includes(trimmedQuery) ||
        m.course_code.toLowerCase().includes(trimmedQuery);

      return matchesCourse && matchesQuery;
    });
  }, [materials, filter, query]);

  const hasActiveFilters = filter !== "ALL" || query.trim() !== "";

  const resetFilters = () => {
    setFilter("ALL");
    setQuery("");
  };

  const handleSelectCourse = (code: string) => {
    setFilter(code);
    setDropdownOpen(false);
  };

  const triggerLabel =
    filter === "ALL"
      ? `All Courses (${materials.length})`
      : `${filter}${selectedCourse ? ` · ${selectedCourse.name}` : ""}`;

  return (
    <main className={styles.materialsPage}>
      <Navbar />

      <div className={styles.materialsContainer}>
        {/* BACK LINK */}
        <Link href="/" className={styles.backLink}>
          <ArrowLeft size={15} />
          <span>Back to home</span>
        </Link>

        {/* HERO */}
        <section className={styles.materialsHero}>
          <div className={styles.heroContent}>
            <div className={styles.heroLabel}>
              <Sparkles size={13} />
              <span>YOUR ACADEMIC RESOURCE CENTER</span>
            </div>

            <h1>
              Learn better.
              <br />
              <span>Study smarter.</span>
            </h1>

            <p className={styles.heroDescription}>
              Your lecture notes, study materials and past questions.
              Everything you need for your courses, in one place.
            </p>

            <div className={styles.heroBottom}>
              <div className={styles.heroStat}>
                <div className={styles.heroStatIcon}>
                  <BookOpen size={17} />
                </div>
                <div>
                  <strong>{materials.length}</strong>
                  <span>Study resources</span>
                </div>
              </div>

              <div className={styles.heroStatDivider} />

              <div className={styles.heroStat}>
                <div className={styles.heroStatIcon}>
                  <GraduationCap size={18} />
                </div>
                <div>
                  <strong>{courses.length}</strong>
                  <span>Courses available</span>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.heroDecoration}>
            <div className={`${styles.heroCircle} ${styles.circleOne}`} />
            <div className={`${styles.heroCircle} ${styles.circleTwo}`} />

            <div className={styles.heroCard}>
              <div className={styles.heroCardTop}>
                <div className={styles.heroCardIcon}>
                  <FileText size={21} />
                </div>
                <span className={styles.heroCardTag}>PDF RESOURCE</span>
              </div>

              <div className={styles.heroCardLines}>
                <span />
                <span />
                <span />
                <span />
              </div>

              <div className={styles.heroCardBottom}>
                <div className={styles.heroCardDot} />
                <span>Ready for learning</span>
              </div>
            </div>

            <div className={styles.floatingNote}>
              <Check size={14} />
              <span>Resources available</span>
            </div>
          </div>
        </section>

        {/* LIBRARY SECTION */}
        <section className={styles.librarySection}>
          <div className={styles.libraryHeader}>
            <div>
              <div className={styles.libraryEyebrow}>EXPLORE RESOURCES</div>
              <h2>Study library</h2>
              <p>Find the right materials for your next study session.</p>
            </div>

            <div className={styles.libraryCount}>
              <span className={styles.countNumber}>{visibleMaterials.length}</span>
              <span className={styles.countLabel}>RESOURCES</span>
            </div>
          </div>

          {/* FILTERS */}
          <div className={styles.filterToolbar}>
            <div className={styles.customDropdown} ref={dropdownRef}>
              <button
                type="button"
                className={`${styles.dropdownTrigger} ${
                  dropdownOpen ? styles.active : ""
                }`}
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((prev) => !prev)}
              >
                <div className={styles.dropdownTriggerIcon}>
                  <BookOpen size={16} />
                </div>

                <span className={styles.dropdownLabel}>{triggerLabel}</span>

                <ChevronDown
                  size={16}
                  className={`${styles.dropdownChevron} ${
                    dropdownOpen ? styles.rotated : ""
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className={styles.dropdownMenu} role="listbox">
                  <button
                    type="button"
                    role="option"
                    aria-selected={filter === "ALL"}
                    className={`${styles.dropdownOption} ${
                      filter === "ALL" ? styles.selected : ""
                    }`}
                    onClick={() => handleSelectCourse("ALL")}
                  >
                    <span>All courses</span>
                    <span className={styles.optionCount}>{materials.length}</span>
                    {filter === "ALL" && <Check size={15} />}
                  </button>

                  {courses.map((c) => {
                    const codeUpper = c.code.toUpperCase();
                    const isSelected = filter.toUpperCase() === codeUpper;
                    const itemCount = countByCourse[codeUpper] || 0;

                    return (
                      <button
                        key={c.code}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`${styles.dropdownOption} ${
                          isSelected ? styles.selected : ""
                        }`}
                        onClick={() => handleSelectCourse(c.code)}
                      >
                        <span className={styles.courseOptionName}>
                          <strong>{c.code}</strong>
                          <small>{c.name}</small>
                        </span>

                        <span className={styles.optionRight}>
                          <span className={styles.optionCount}>{itemCount}</span>
                          {isSelected && <Check size={15} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SEARCH */}
            <div className={styles.searchBox}>
              <Search size={16} className={styles.searchIcon} />

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, topics or past questions..."
                aria-label="Search study materials"
              />

              {query && (
                <button
                  type="button"
                  className={styles.clearSearch}
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className={styles.resetBtn}
                onClick={resetFilters}
              >
                <RotateCcw size={14} />
                Reset
              </button>
            )}
          </div>

          {/* RESULT INFO */}
          <div className={styles.resultsInfo}>
            <span>
              {hasActiveFilters ? (
                <>
                  <strong>{visibleMaterials.length}</strong> matching resources
                </>
              ) : (
                <>All available study resources</>
              )}
            </span>

            {filter !== "ALL" && (
              <span className={styles.activeCourseBadge}>
                {filter}
                {selectedCourse ? ` — ${selectedCourse.name}` : ""}
              </span>
            )}
          </div>

          {/* LOADING */}
          {loading && (
            <div className={styles.materialsLoading}>
              {[1, 2, 3, 4].map((n) => (
                <div className={styles.loadingRow} key={n}>
                  <div className={styles.loadingIcon} />
                  <div className={styles.loadingText}>
                    <span />
                    <span />
                  </div>
                  <div className={styles.loadingButton} />
                </div>
              ))}
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && visibleMaterials.length === 0 && (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <FolderOpen size={26} />
              </div>

              <h3>
                {hasActiveFilters
                  ? "No matching materials"
                  : "Your library is waiting"}
              </h3>

              <p>
                {filter !== "ALL" && query.trim()
                  ? `No PDFs matched "${query.trim()}" under ${filter}.`
                  : filter !== "ALL"
                    ? `No study materials have been uploaded for ${filter} yet.`
                    : query.trim()
                      ? `No PDFs matched "${query.trim()}". Try another keyword.`
                      : "Lecture notes, past questions and other study resources will appear here once uploaded."}
              </p>

              {hasActiveFilters && (
                <button
                  className={styles.emptyResetBtn}
                  onClick={resetFilters}
                >
                  <RotateCcw size={14} />
                  View all materials
                </button>
              )}
            </div>
          )}

          {/* MATERIAL LIST */}
          {!loading && visibleMaterials.length > 0 && (
            <div className={styles.materialsList}>
              {visibleMaterials.map((item, index) => (
                <article
                  className={styles.materialCard}
                  key={item.id}
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <div className={styles.materialFileIcon}>
                    <FileText size={21} />
                    <span>PDF</span>
                  </div>

                  <div className={styles.materialContent}>
                    <div className={styles.materialMeta}>
                      <span className={styles.materialCourse}>
                        {item.course_code}
                      </span>
                      <span className={styles.metaDot} />
                      <span className={styles.materialType}>
                        {item.material_type}
                      </span>

                      {item.file_size_label && (
                        <>
                          <span className={styles.metaDot} />
                          <span className={styles.fileSize}>
                            {item.file_size_label}
                          </span>
                        </>
                      )}
                    </div>

                    <h3>{item.title}</h3>
                  </div>

                  <a
                    href={item.file_url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.downloadBtn}
                  >
                    <span className={styles.downloadBtnText}>Download</span>
                    <Download size={16} />
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className={styles.materialsFooter}>
          <div className={styles.footerIcon}>
            <GraduationCap size={16} />
          </div>
          <p>Made for students. Keep learning, keep growing.</p>
        </footer>
      </div>
    </main>
  );
}

