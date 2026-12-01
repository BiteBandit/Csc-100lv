"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  File,
  FileText,
  FolderOpen,
  Layers,
  Search,
  Trash2,
  X,
  UploadCloud,
  XCircle,
} from "lucide-react";

import Navbar from "../../../components/Navbar";
import AdminGuard from "../../../components/AdminGuard";

import {
  deleteCourseMaterial,
  fetchCourseMaterials,
  fetchCourses,
  uploadCourseMaterialPdf,
  type CourseMaterialRow,
  type CourseRow,
} from "../../../lib/classDb";

function formatFileSizePreview(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMaterialsPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [materials, setMaterials] = useState<CourseMaterialRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [courseCode, setCourseCode] = useState("COS 101");
  const [title, setTitle] = useState("");
  const [materialType, setMaterialType] = useState("PDF Note");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

    const [pendingDeleteItem, setPendingDeleteItem] =
    useState<CourseMaterialRow | null>(null);


  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [courseFilter, setCourseFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Load data
  useEffect(() => {
    async function loadData() {
      setLoading(true);

      try {
        const [courseRes, mats] = await Promise.all([
          fetchCourses(),
          fetchCourseMaterials(),
        ]);

        const list = Array.isArray(courseRes)
          ? courseRes
          : courseRes?.data ?? [];

        setCourses(list);
        setMaterials(mats ?? []);

        if (list.length > 0) {
          setCourseCode((prev) =>
            list.some((c) => c.code === prev) ? prev : list[0].code
          );
        }
      } catch (error) {
        console.error("Failed to load course materials:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Search + course filter
  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return materials.filter((item) => {
      const matchesCourse =
        courseFilter === "ALL" ||
        item.course_code.toUpperCase() === courseFilter.toUpperCase();

      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.course_code.toLowerCase().includes(q) ||
        item.material_type.toLowerCase().includes(q);

      return matchesCourse && matchesQuery;
    });
  }, [materials, courseFilter, searchQuery]);

  // Dashboard stats
  const stats = useMemo(() => {
    const uniqueCourses = new Set(materials.map((m) => m.course_code)).size;

    const pastQuestions = materials.filter((m) =>
      m.material_type.toLowerCase().includes("past question")
    ).length;

    const notes = materials.filter((m) =>
      m.material_type.toLowerCase().includes("note")
    ).length;

    return {
      total: materials.length,
      courses: uniqueCourses,
      pastQuestions,
      notes,
    };
  }, [materials]);

  // File validation
  const validateFile = (file: File) => {
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setStatusMsg({
        type: "err",
        text: "Only PDF files are allowed.",
      });
      return false;
    }

    setStatusMsg(null);
    setPdfFile(file);
    return true;
  };

  // Upload
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!pdfFile) {
      setStatusMsg({
        type: "err",
        text: "Please select a PDF file first.",
      });
      return;
    }

    if (!title.trim()) {
      setStatusMsg({
        type: "err",
        text: "Please enter a title for your material.",
      });
      return;
    }

    if (!courseCode) {
      setStatusMsg({
        type: "err",
        text: "Please select a course.",
      });
      return;
    }

    setUploading(true);

    try {
      const { data, error } = await uploadCourseMaterialPdf({
        file: pdfFile,
        courseCode,
        title: title.trim(),
        materialType,
      });

      if (error || !data) {
        setStatusMsg({
          type: "err",
          text: error || "Upload failed. Please try again.",
        });
        return;
      }

      setMaterials((prev) => [data, ...prev]);

      setTitle("");
      setPdfFile(null);
      setFileInputKey((k) => k + 1);

      setStatusMsg({
        type: "ok",
        text: `Successfully published "${data.title}".`,
      });
    } catch (error) {
      console.error(error);
      setStatusMsg({
        type: "err",
        text: "Something went wrong while uploading your PDF.",
      });
    } finally {
      setUploading(false);
    }
  };

  // Delete
    const handleConfirmDelete = async () => {
    if (!pendingDeleteItem || deletingId) return;

    const target = pendingDeleteItem;
    setDeletingId(target.id);
    setStatusMsg(null);

    try {
      const { error } = await deleteCourseMaterial(target);

      if (error) {
        setStatusMsg({
          type: "err",
          text: error || "Failed to delete material.",
        });
        return;
      }

      setMaterials((prev) => prev.filter((m) => m.id !== target.id));
      setPendingDeleteItem(null);
      setStatusMsg({
        type: "ok",
        text: `Removed "${target.title}" from the library.`,
      });
    } catch (error) {
      console.error(error);
      setStatusMsg({
        type: "err",
        text: "Could not delete this material.",
      });
    } finally {
      setDeletingId(null);
    }
  };



  return (
    <main className="materials-page">
      <Navbar />

              {/* CUSTOM DELETE CONFIRMATION MODAL */}
        {pendingDeleteItem && (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-material-modal-title"
            onClick={() => {
              if (!deletingId) setPendingDeleteItem(null);
            }}
          >
            <div
              className="modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div className="modal-icon">
                  <Trash2 size={18} />
                </div>

                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close confirmation dialog"
                  disabled={Boolean(deletingId)}
                  onClick={() => setPendingDeleteItem(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <h3 id="delete-material-modal-title" className="modal-title">
                Delete material?
              </h3>

              <p className="modal-text">
                This permanently removes{" "}
                <strong>{pendingDeleteItem.title}</strong> (
                {pendingDeleteItem.course_code} ·{" "}
                {pendingDeleteItem.material_type}) from your course library.
              </p>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  disabled={Boolean(deletingId)}
                  onClick={() => setPendingDeleteItem(null)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="confirm-delete-btn"
                  disabled={Boolean(deletingId)}
                  onClick={handleConfirmDelete}
                >
                  <Trash2 size={15} />
                  <span>{deletingId ? "Deleting..." : "Yes, delete"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      


      <AdminGuard
        title="PDF Study Materials"
        subtitle="Manage course resources, lecture notes, worksheets and past questions."
        backHref="/admin"
        backLabel="Back to Admin Desk"
      >
        <div className="materials-dashboard">

          {/* HEADER */}
          <section className="dashboard-heading">
            <div className="heading-left">
              <div className="heading-icon">
                <BookOpen size={22} />
              </div>

              <div>
                <div className="heading-eyebrow">ACADEMIC RESOURCES</div>
                <h1>Course Materials</h1>
                <p>
                  Your central library for notes, PDFs and course resources.
                </p>
              </div>
            </div>

            <div className="library-status">
              <span className="status-dot" />
              Library active
            </div>
          </section>

          {/* STATS */}
          <section className="stats-grid">
            <div className="stat-card stat-main">
              <div className="stat-top">
                <span>Total materials</span>
                <div className="stat-icon burgundy">
                  <FileText size={19} />
                </div>
              </div>
              <div className="stat-number">{stats.total}</div>
              <div className="stat-bottom">
                <span className="stat-highlight">Library collection</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Courses covered</span>
                <div className="stat-icon olive">
                  <Layers size={19} />
                </div>
              </div>
              <div className="stat-number">{stats.courses}</div>
              <div className="stat-bottom">With uploaded materials</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>PDF notes</span>
                <div className="stat-icon peach">
                  <BookOpen size={19} />
                </div>
              </div>
              <div className="stat-number">{stats.notes}</div>
              <div className="stat-bottom">Study resources</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Past questions</span>
                <div className="stat-icon soft">
                  <ClipboardList size={19} />
                </div>
              </div>
              <div className="stat-number">{stats.pastQuestions}</div>
              <div className="stat-bottom">Exam preparation</div>
            </div>
          </section>

          {/* UPLOAD SECTION */}
          <section className="upload-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">ADD TO LIBRARY</span>
                <h2>Publish new material</h2>
                <p>Upload a document and make it available in the course library.</p>
              </div>

              <div className="upload-count">
                <File size={15} />
                {materials.length} files
              </div>
            </div>

            <form onSubmit={handleUpload} className="upload-card">
              <div className="upload-form-grid">
                <div className="form-field">
                  <label htmlFor="material-course">Course</label>
                  <select
                    id="material-course"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    required
                  >
                    {courses.map((course) => (
                      <option key={course.code} value={course.code}>
                        {course.code} — {course.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="material-type">Material category</label>
                  <select
                    id="material-type"
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value)}
                  >
                    <option value="PDF Note">PDF Note</option>
                    <option value="Past Questions">Past Questions</option>
                    <option value="Worksheet">Worksheet</option>
                    <option value="Lab Manual">Lab Manual</option>
                  </select>
                </div>
              </div>

              <div className="form-field title-field">
                <label htmlFor="material-title">Document title</label>
                <input
                  id="material-title"
                  type="text"
                  placeholder="e.g. COS 101 — Introduction to Algorithms"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              {/* DROP ZONE */}
              <label
                htmlFor="material-pdf"
                className={`drop-zone ${dragging ? "dragging" : ""} ${
                  pdfFile ? "file-selected" : ""
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);

                  const file = e.dataTransfer.files?.[0];
                  if (file) validateFile(file);
                }}
              >
                <input
                  key={fileInputKey}
                  id="material-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) validateFile(file);
                  }}
                  hidden
                />

                <div className={`drop-icon ${pdfFile ? "selected" : ""}`}>
                  {pdfFile ? <FileText size={26} /> : <UploadCloud size={26} />}
                </div>

                {pdfFile ? (
                  <>
                    <div className="drop-title">{pdfFile.name}</div>
                    <div className="drop-subtitle">
                      {formatFileSizePreview(pdfFile.size)} · Ready to publish
                    </div>

                    <button
                      type="button"
                      className="remove-file"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setPdfFile(null);
                        setFileInputKey((k) => k + 1);
                      }}
                    >
                      <XCircle size={14} />
                      Remove file
                    </button>
                  </>
                ) : (
                  <>
                    <div className="drop-title">
                      Drop your PDF file here
                    </div>
                    <div className="drop-subtitle">
                      or <span className="browse-text">browse files</span> from your device
                    </div>
                    <div className="drop-hint">
                      PDF files only
                    </div>
                  </>
                )}
              </label>

              {statusMsg && (
                <div className={`status-message ${statusMsg.type}`}>
                  {statusMsg.type === "ok" ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    <XCircle size={17} />
                  )}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <div className="upload-footer">
                <div className="upload-security">
                  <span className="security-dot" />
                  Files are uploaded to your course library
                </div>

                <button
                  type="submit"
                  className="publish-button"
                  disabled={uploading || !pdfFile || !title.trim()}
                >
                  {uploading ? (
                    <>
                      <span className="spinner" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <UploadCloud size={17} />
                      Publish material
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

                    {/* LIBRARY SECTION */}
          <section className="library-section">
            <div className="library-heading">
              <div>
                <span className="section-kicker">CONTENT MANAGEMENT</span>
                <h2>Material library</h2>
                <p>Search, manage and organize your uploaded documents.</p>
              </div>
            </div>

            {/* SEARCH & FILTER */}
            <div className="library-toolbar">
              <div className="search-box">
                <Search size={17} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, course or category..."
                  aria-label="Search materials"
                />

                {searchQuery && (
                  <button
                    type="button"
                    className="clear-search"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                  >
                    <XCircle size={16} />
                  </button>
                )}
              </div>

              <div className="filter-select-wrap">
                <BookOpen size={15} />
                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  aria-label="Filter by course"
                >
                  <option value="ALL">All courses</option>
                  {courses.map((course) => (
                    <option key={course.code} value={course.code}>
                      {course.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* RESULTS INFO */}
            <div className="library-results-bar">
              <span>
                Showing <strong>{filteredMaterials.length}</strong> of{" "}
                <strong>{materials.length}</strong> materials
              </span>

              {(courseFilter !== "ALL" || searchQuery) && (
                <button
                  type="button"
                  className="reset-filter"
                  onClick={() => {
                    setCourseFilter("ALL");
                    setSearchQuery("");
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>

            {/* FILE LIST */}
            {loading ? (
              <div className="library-list">
                {[1, 2, 3].map((n) => (
                  <div className="material-skeleton" key={n}>
                    <div className="skeleton-icon" />
                    <div className="skeleton-content">
                      <div className="skeleton-line short" />
                      <div className="skeleton-line long" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="empty-library">
                <div className="empty-icon">
                  <FolderOpen size={26} />
                </div>

                <h3>
                  {materials.length === 0
                    ? "Your library is empty"
                    : "No materials found"}
                </h3>

                <p>
                  {materials.length === 0
                    ? "Upload your first course PDF to get started."
                    : "Try a different search term or course filter."}
                </p>

                {materials.length > 0 && (
                  <button
                    type="button"
                    className="reset-empty"
                    onClick={() => {
                      setSearchQuery("");
                      setCourseFilter("ALL");
                    }}
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="library-list">
                {filteredMaterials.map((item) => {
                  const isDeleting = deletingId === item.id;

                  return (
                    <article className="material-row" key={item.id}>
                      <div className="material-file-icon">
                        <FileText size={22} />
                        <span>PDF</span>
                      </div>

                      <div className="material-info">
                        <div className="material-meta">
                          <span className="course-badge">
                            {item.course_code}
                          </span>

                          <span className="material-category">
                            {item.material_type}
                          </span>

                          {item.file_size_label && (
                            <>
                              <span className="meta-divider">·</span>
                              <span>{item.file_size_label}</span>
                            </>
                          )}
                        </div>

                        <h3>{item.title}</h3>

                        <div className="material-mobile-course">
                          {item.course_code} · {item.material_type}
                        </div>
                      </div>

                      <div className="material-actions">
                        <a
                          href={item.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="open-file-button"
                        >
                          <Download size={15} />
                          <span>Open PDF</span>
                        </a>

                                                <button
                          type="button"
                          disabled={Boolean(deletingId)}
                          aria-label={`Delete ${item.title}`}
                          title="Delete material"
                          onClick={() => setPendingDeleteItem(item)}
                          className="delete-button"
                        >


                          {isDeleting ? (
                            <span className="spinner dark" />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* FOOTER NOTE */}
          <div className="dashboard-footer">
            <div className="footer-mark">
              <BookOpen size={15} />
            </div>

            <span>Course Materials Management</span>
            <span className="footer-separator">·</span>
            <span>Academic Resource Library</span>
          </div>
        </div>
      </AdminGuard>

      {/* STYLES */}
      <style jsx>{`
        .materials-page {
          min-height: 100vh;
          background: #f8f5f0;
          color: #27151a;
          padding-bottom: 50px;
        }

        .materials-dashboard {
          max-width: 1180px;
          width: calc(100% - 40px);
          margin: 0 auto;
          padding: 30px 0 20px;
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .dashboard-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
        }

        .heading-left {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .heading-icon {
          width: 54px;
          height: 54px;
          border-radius: 17px;
          background: #3d1219;
          color: #f7e0d7;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .heading-eyebrow,
        .section-kicker {
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
          color: #8c716f;
          margin-bottom: 6px;
        }

        .dashboard-heading h1 {
          font-size: clamp(24px, 4vw, 32px);
          letter-spacing: -1.1px;
          font-weight: 800;
          margin: 0;
          color: #3d1219;
        }

        .dashboard-heading p,
        .section-heading p,
        .library-heading p {
          color: #8a7774;
          font-size: 13px;
          margin: 7px 0 0;
          line-height: 1.6;
        }

        .library-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid #e6e5d7;
          background: #f2f3e9;
          color: #52652d;
          padding: 9px 13px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
        }

        .status-dot,
        .security-dot {
          height: 7px;
          width: 7px;
          border-radius: 50%;
          background: #698231;
        }

        /* STATS */

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
        }

        .stat-card {
          border: 1px solid #eae2da;
          background: #fffdfa;
          border-radius: 17px;
          padding: 19px;
          min-width: 0;
          box-shadow: 0 4px 15px rgba(61, 18, 25, 0.025);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(61, 18, 25, 0.05);
        }

        .stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          color: #887875;
          font-size: 12px;
          font-weight: 600;
        }

        .stat-icon {
          height: 36px;
          width: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
        }

        .stat-icon.burgundy {
          background: #f4e5e5;
          color: #3d1219;
        }

        .stat-icon.olive {
          background: #edf0e3;
          color: #698231;
        }

        .stat-icon.peach {
          background: #f7e7df;
          color: #885746;
        }

        .stat-icon.soft {
          background: #efede8;
          color: #6f635d;
        }

        .stat-number {
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -1px;
          margin: 13px 0 8px;
          color: #3d1219;
        }

        .stat-bottom {
          font-size: 11px;
          color: #a09490;
        }

        .stat-highlight {
          display: inline-flex;
          color: #698231;
          background: #f0f2e8;
          border-radius: 5px;
          padding: 4px 7px;
          font-weight: 700;
        }

        /* SECTIONS */

        .upload-section,
        .library-section {
          display: flex;
          flex-direction: column;
          gap: 17px;
        }

        .section-heading,
        .library-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .section-heading h2,
        .library-heading h2 {
          color: #3d1219;
          font-size: 20px;
          letter-spacing: -0.5px;
          font-weight: 800;
          margin: 0;
        }

        .upload-count {
          border: 1px solid #e8ddd6;
          color: #7b6864;
          border-radius: 9px;
          padding: 8px 11px;
          font-size: 11px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 7px;
          background: #fffdfa;
        }

        /* UPLOAD CARD */

        .upload-card {
          background: #fffdfa;
          border: 1px solid #e9dfd8;
          border-radius: 20px;
          padding: 23px;
          display: flex;
          flex-direction: column;
          gap: 19px;
          box-shadow: 0 5px 22px rgba(61, 18, 25, 0.035);
        }

        .upload-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }

        .form-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }

        .form-field label {
          font-size: 11px;
          color: #66504d;
          font-weight: 800;
        }

        .form-field input,
        .form-field select {
          width: 100%;
          min-width: 0;
          height: 45px;
          border: 1px solid #e7ddd7;
          background: #fff;
          border-radius: 10px;
          padding: 0 13px;
          color: #3d1219;
          outline: none;
          font-size: 13px;
          transition: border 0.2s, box-shadow 0.2s;
        }

        .form-field input::placeholder {
          color: #b1a39d;
        }

        .form-field input:focus,
        .form-field select:focus {
          border-color: #8b555e;
          box-shadow: 0 0 0 3px rgba(61, 18, 25, 0.07);
        }

        /* DROP ZONE */

        .drop-zone {
          position: relative;
          min-height: 180px;
          padding: 25px 15px;
          border: 1.5px dashed #d9c7c0;
          border-radius: 15px;
          background: #fbf8f4;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          gap: 9px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .drop-zone:hover,
        .drop-zone.dragging {
          border-color: #3d1219;
          background: #f8efeb;
        }

        .drop-zone.file-selected {
          border-color: #698231;
          background: #f3f5ed;
        }

        .drop-icon {
          height: 53px;
          width: 53px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 15px;
          background: #f2e5df;
          color: #3d1219;
          margin-bottom: 2px;
        }

        .drop-icon.selected {
          background: #e6ebdb;
          color: #698231;
        }

        .drop-title {
          color: #3d1219;
          font-size: 14px;
          font-weight: 800;
          max-width: 100%;
          overflow-wrap: anywhere;
        }

        .drop-subtitle {
          font-size: 12px;
          color: #8b7975;
        }

        .browse-text {
          color: #3d1219;
          font-weight: 800;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .drop-hint {
          font-size: 10px;
          color: #b09e98;
          margin-top: 3px;
        }

        .remove-file {
          margin-top: 5px;
          border: none;
          background: transparent;
          color: #9b3333;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        /* STATUS */

        .status-message {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          border-radius: 10px;
          padding: 12px 14px;
          font-size: 12px;
          font-weight: 600;
          line-height: 1.5;
        }

        .status-message.ok {
          color: #466428;
          background: #eff4e9;
          border: 1px solid #dfe9d3;
        }

        .status-message.err {
          color: #922f36;
          background: #fbefee;
          border: 1px solid #f0d8d5;
        }

        .upload-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
        }

        .upload-security {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #958681;
          font-size: 11px;
        }

        .publish-button {
          min-height: 44px;
          border: none;
          border-radius: 11px;
          background: #3d1219;
          color: #fff9f5;
          padding: 0 19px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: background 0.2s, transform 0.2s;
        }

        .publish-button:hover:not(:disabled) {
          background: #54212b;
          transform: translateY(-1px);
        }

        .publish-button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .spinner {
          height: 15px;
          width: 15px;
          border: 2px solid rgba(255, 255, 255, 0.35);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        .spinner.dark {
          border-color: #e6d7d0;
          border-top-color: #3d1219;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* LIBRARY */

        .library-toolbar {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .search-box {
          flex: 1;
          min-width: 0;
          height: 45px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 12px;
          border: 1px solid #e8ded8;
          background: #fffdfa;
          border-radius: 11px;
          color: #958580;
          transition: border 0.2s;
        }

        .search-box:focus-within {
          border-color: #8b555e;
        }

        .search-box input {
          flex: 1;
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          font-size: 12px;
          color: #3d1219;
        }

        .search-box input::placeholder {
          color: #b0a29c;
        }

        .clear-search {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 3px;
          border: none;
          background: transparent;
          color: #958580;
          cursor: pointer;
        }

        .filter-select-wrap {
          height: 45px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 12px;
          border: 1px solid #e8ded8;
          background: #fffdfa;
          border-radius: 11px;
          color: #806d69;
        }

        .filter-select-wrap select {
          border: none;
          outline: none;
          background: transparent;
          color: #3d1219;
          font-size: 12px;
          font-weight: 700;
          min-width: 100px;
          max-width: 160px;
          cursor: pointer;
        }

        .library-results-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          color: #938580;
          font-size: 11px;
          padding: 0 2px;
        }

        .library-results-bar strong {
          color: #5a4541;
        }

        .reset-filter {
          background: transparent;
          border: none;
          color: #698231;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .library-list {
          border: 1px solid #e9dfd9;
          border-radius: 17px;
          overflow: hidden;
          background: #fffdfa;
        }

        .material-row {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 17px 19px;
          border-bottom: 1px solid #f0e9e4;
          transition: background 0.15s;
        }

          .material-row:last-child {
          border-bottom: none;
        }

        .material-row:hover {
          background: #fdf9f5;
        }

        .material-file-icon {
          height: 48px;
          width: 46px;
          border-radius: 12px;
          background: #f5e8e3;
          color: #3d1219;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1px;
          flex-shrink: 0;
        }

        .material-file-icon span {
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 0.5px;
        }

        .material-info {
          flex: 1;
          min-width: 0;
        }

        .material-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 6px;
          font-size: 10px;
          color: #a1948e;
        }

        .course-badge {
          background: #f0f2e8;
          color: #627534;
          padding: 4px 7px;
          border-radius: 5px;
          font-size: 10px;
          font-weight: 800;
        }

        .material-category {
          font-weight: 700;
          color: #806d68;
        }

           .meta-divider {
          color: #d0c5bf;
        }

        .material-info h3 {
          font-size: 13px;
          font-weight: 800;
          color: #3d1219;
          margin: 0;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .material-mobile-course {
          display: none;
        }

        .material-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .open-file-button {
          min-height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          text-decoration: none;
          border: 1px solid #e8ded7;
          background: #fff;
          border-radius: 9px;
          color: #3d1219;
          font-size: 11px;
          font-weight: 800;
          padding: 0 11px;
          transition: all 0.15s;
        }

        .open-file-button:hover {
          background: #f5ebe6;
          border-color: #d9c6bf;
        }

        .delete-button {
          height: 36px;
          width: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #efddda;
          background: #fbf1ef;
          border-radius: 9px;
          color: #9c3939;
          cursor: pointer;
          transition: all 0.15s;
        }

             .delete-button:hover:not(:disabled) {
          background: #f6e2df;
          border-color: #e5c7c2;
        }

        .delete-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* EMPTY STATE */

        .empty-library {
          min-height: 250px;
          padding: 35px 20px;
          border: 1px solid #e9dfd9;
          border-radius: 17px;
          background: #fffdfa;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .empty-icon {
          height: 56px;
          width: 56px;
          border-radius: 16px;
          background: #f5e9e4;
          color: #3d1219;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 13px;
        }

        .empty-library h3 {
          font-size: 15px;
          font-weight: 800;
          color: #3d1219;
          margin: 0;
        }

        .empty-library p {
          font-size: 12px;
          color: #978781;
          margin: 8px 0 0;
          line-height: 1.6;
        }

        .reset-empty {
          margin-top: 15px;
          border: 1px solid #e7dbd5;
          background: #f9f4ef;
          color: #3d1219;
          border-radius: 9px;
          padding: 9px 13px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        /* LOADING SKELETON */

        .material-skeleton {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 19px;
          border-bottom: 1px solid #f0e9e4;
        }

        .skeleton-icon {
          height: 46px;
          width: 46px;
          border-radius: 12px;
          background: #f0eae5;
          flex-shrink: 0;
        }

        
        .skeleton-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .skeleton-line {
          height: 10px;
          border-radius: 5px;
          background: #f0eae5;
          animation: pulse 1.3s ease-in-out infinite;
        }

        .skeleton-line.short {
          width: 30%;
        }

        .skeleton-line.long {
          width: 65%;
        }

        @keyframes pulse {
          50% {
            opacity: 0.45;
          }
        }

        /* FOOTER */

        .dashboard-footer {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          color: #a2948e;
          font-size: 10px;
          padding: 6px 0;
        }

        .footer-mark {
          display: flex;
          align-items: center;
          color: #698231;
        }

        .footer-separator {
          color: #d0c3bc;
        }


        /* CUSTOM DELETE MODAL */

        .modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 60;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: rgba(39, 21, 26, 0.52);
          backdrop-filter: blur(2px);
        }

        .modal-card {
          width: 100%;
          max-width: 390px;
          background: #fffdfa;
          border: 1px solid #e9dfd8;
          border-radius: 18px;
          padding: 20px;
          box-shadow: 0 18px 42px rgba(61, 18, 25, 0.22);
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .modal-icon {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #fbf1ef;
          border: 1px solid #efddda;
          color: #9c3939;
        }

        .modal-close {
          width: 32px;
          height: 32px;
          border-radius: 9px;
          border: 1px solid #e7ddd7;
          background: #fbf8f4;
          color: #66504d;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .modal-title {
          margin: 0 0 8px;
          font-size: 16px;
          font-weight: 800;
          color: #3d1219;
        }

        .modal-text {
          margin: 0 0 18px;
          font-size: 13px;
          line-height: 1.55;
          color: #6f5b57;
        }

        .modal-actions {
          display: flex;
          gap: 10px;
        }

        .cancel-btn,
        .confirm-delete-btn {
          flex: 1;
          min-width: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 11px 14px;
          border-radius: 11px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .cancel-btn {
          border: 1px solid #e4d8d1;
          background: #f8f5f0;
          color: #3d1219;
        }

        .confirm-delete-btn {
          border: 1px solid #3d1219;
          background: #3d1219;
          color: #fff9f5;
        }

        .cancel-btn:disabled,
        .confirm-delete-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }


        /* RESPONSIVE */

        @media (max-width: 900px) {
          .stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .materials-dashboard {
            width: calc(100% - 26px);
            padding-top: 23px;
            gap: 25px;
          }

          .dashboard-heading {
            align-items: flex-start;
          }

          .heading-left {
            gap: 11px;
          }

          .heading-icon {
            height: 46px;
            width: 46px;
            border-radius: 14px;
          }

          .dashboard-heading h1 {
            font-size: 24px;
          }

          .dashboard-heading p {
            font-size: 11px;
            max-width: 260px;
          }

          .library-status {
            font-size: 10px;
            padding: 7px 10px;
          }

          .stats-grid {
            gap: 10px;
          }

          .stat-card {
            padding: 15px;
            border-radius: 14px;
          }

          .stat-top {
            font-size: 11px;
          }

          .stat-icon {
            height: 32px;
            width: 32px;
          }

          .stat-number {
            font-size: 26px;
            margin-top: 11px;
          }

          .section-heading h2,
          .library-heading h2 {
            font-size: 18px;
          }

          .section-heading p,
          .library-heading p {
            font-size: 11px;
          }

           .upload-card {
            padding: 16px;
            border-radius: 16px;
            gap: 16px;
          }

          .upload-form-grid {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .form-field input,
          .form-field select {
            height: 44px;
            font-size: 12px;
          }

          .drop-zone {
            min-height: 165px;
            padding: 18px 12px;
          }

          .upload-footer {
            flex-direction: column;
            align-items: stretch;
          }

          .upload-security {
            font-size: 10px;
          }

          .publish-button {
            width: 100%;
          }

          .library-toolbar {
            gap: 8px;
          }

          .search-box {
            height: 43px;
            gap: 7px;
            padding: 0 9px;
          }

          .search-box input {
            font-size: 11px;
          }

          .filter-select-wrap {
            height: 43px;
            padding: 0 8px;
            gap: 5px;
          }

          .filter-select-wrap select {
            min-width: 76px;
            max-width: 95px;
            font-size: 10px;
          }

          .material-row {
            gap: 11px;
            padding: 14px 12px;
          }

          .material-file-icon {
            height: 42px;
            width: 40px;
            border-radius: 10px;
          }

          
          .material-meta {
            gap: 6px;
            font-size: 9px;
          }

          .material-info h3 {
            font-size: 12px;
          }

          .open-file-button {
            height: 34px;
            min-height: 34px;
            width: 34px;
            padding: 0;
          }

          .open-file-button span {
            display: none;
          }

          .delete-button {
            height: 34px;
            width: 34px;
          }

          .dashboard-footer {
            font-size: 9px;
          }
        }

        @media (max-width: 380px) {
          .library-toolbar {
            flex-direction: column;
            align-items: stretch;
          }

          .filter-select-wrap {
            justify-content: flex-start;
          }

          .filter-select-wrap select {
            max-width: none;
            flex: 1;
          }

          .material-meta .material-category {
            display: none;
          }
        }
      `}</style>
    </main>
  );
}