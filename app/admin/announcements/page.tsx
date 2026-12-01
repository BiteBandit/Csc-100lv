"use client";

import { useEffect, useState } from "react";
import {
  Trash2,
  Megaphone,
  Plus,
  Pin,
  CalendarDays,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  FileText,
  Bell,
  X,
} from "lucide-react";
import Navbar from "../../../components/Navbar";
import AdminGuard from "../../../components/AdminGuard";
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements,
  type AnnouncementRow,
} from "../../../lib/classDb";
import styles from "./AdminAnnouncements.module.css";

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [tag, setTag] = useState("CLASS UPDATE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeleteNotice, setPendingDeleteNotice] =
    useState<AnnouncementRow | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    async function loadNotices() {
      setLoading(true);
      const rows = await fetchAnnouncements();
      setAnnouncements(rows);
      setLoading(false);
    }

    loadNotices();
  }, []);

  const featuredCount = announcements.filter((a) => a.featured).length;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanTag = tag.trim().toUpperCase() || "CLASS UPDATE";

    if (!cleanTitle || !cleanDesc) {
      setStatusMsg({
        type: "err",
        text: "Title and description are required.",
      });
      return;
    }

    setSaving(true);

    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    const { data, error } = await createAnnouncement({
      tag: cleanTag,
      published_date: formattedDate,
      title: cleanTitle,
      description: cleanDesc,
      featured,
    });

    setSaving(false);

    if (error || !data) {
      setStatusMsg({
        type: "err",
        text: error || "Could not publish announcement.",
      });
      return;
    }

    setAnnouncements((prev) => [...prev, data]);
    setTitle("");
    setDescription("");
    setFeatured(false);

    setStatusMsg({
      type: "ok",
      text: `Published "${data.title}".`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteNotice?.id || deletingId) return;

    const targetId = pendingDeleteNotice.id;
    setDeletingId(targetId);
    setStatusMsg(null);

    const { error } = await deleteAnnouncement(targetId);

    setDeletingId(null);

    if (error) {
      setStatusMsg({
        type: "err",
        text: error || "Could not remove announcement.",
      });
      return;
    }

    setAnnouncements((prev) => prev.filter((a) => a.id !== targetId));
    setPendingDeleteNotice(null);
    setStatusMsg({
      type: "ok",
      text: "Announcement removed from the notice board.",
    });
  };

  return (
    <main className={styles.announcementsPage}>
      <Navbar />

      <AdminGuard
        title="Notice Board Announcements"
        subtitle="Publish updates to the home page notice board or remove outdated notices."
        backHref="/admin"
        backLabel="Back to Admin Desk"
      >
        <div className={styles.announcementDashboard}>
          {/* DASHBOARD INTRO */}
          <div className={styles.dashboardIntro}>
            <div className={styles.introText}>
              <div className={styles.introEyebrow}>
                <Sparkles size={13} />
                CONTENT MANAGEMENT
              </div>
              <h1>Announcements</h1>
              <p>
                Keep your students informed. Publish important updates,
                academic notices and class information.
              </p>
            </div>

            <div className={styles.introIconWrap}>
              <Megaphone size={30} />
              <div className={styles.introIconDecoration}>
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>

          {/* STATS */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.totalIcon}`}>
                <FileText size={18} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>TOTAL NOTICES</span>
                <strong>{announcements.length}</strong>
                <small>Published announcements</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.featuredIcon}`}>
                <Pin size={18} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>FEATURED</span>
                <strong>{featuredCount}</strong>
                <small>Pinned notices</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.updateIcon}`}>
                <Bell size={18} />
              </div>
              <div className={styles.statContent}>
                <span className={styles.statLabel}>NOTICE BOARD</span>
                <strong>Live</strong>
                <small>Student-facing updates</small>
              </div>
            </div>
          </div>

          {/* CREATE ANNOUNCEMENT */}
          <section className={styles.createSection}>
            <div className={styles.sectionHeading}>
              <div className={styles.sectionHeadingIcon}>
                <Plus size={17} />
              </div>
              <div>
                <h2>Create announcement</h2>
                <p>Compose and publish a new notice to your students.</p>
              </div>
            </div>

            <form onSubmit={handlePublish} className={styles.announcementForm}>
              <div className={styles.formTopLabel}>
                <span>ANNOUNCEMENT DETAILS</span>
                <span className={styles.requiredNote}>* Required fields</span>
              </div>

              {/* TAG */}
              <div className={styles.formGroup}>
                <label htmlFor="notice-tag">Announcement category</label>
                <input
                  id="notice-tag"
                  type="text"
                  placeholder="e.g. CLASS UPDATE, ACADEMIC, TIMETABLE"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  required
                />
                <span className={styles.fieldHint}>
                  This label will appear above the announcement.
                </span>
              </div>

              {/* TITLE */}
              <div className={styles.formGroup}>
                <label htmlFor="notice-title">Headline</label>
                <input
                  id="notice-title"
                  type="text"
                  placeholder="Enter a clear announcement headline"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={120}
                />
                <span className={styles.characterCount}>{title.length}/120</span>
              </div>

              {/* DESCRIPTION */}
              <div className={styles.formGroup}>
                <label htmlFor="notice-description">Announcement message</label>
                <textarea
                  id="notice-description"
                  placeholder="Write the details of your announcement here..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={5}
                  maxLength={2000}
                />
                <span className={styles.characterCount}>
                  {description.length}/2000
                </span>
              </div>

              {/* FEATURED OPTION */}
              <label
                className={`${styles.featuredToggle} ${
                  featured ? styles.featuredActive : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className={styles.hiddenCheckbox}
                />

                <div className={styles.toggleIcon}>
                  <Pin size={17} />
                </div>

                <div className={styles.toggleContent}>
                  <strong>Feature this announcement</strong>
                  <span>
                    Highlight this notice so it stands out on the notice board.
                  </span>
                </div>

                <div
                  className={`${styles.switchTrack} ${
                    featured ? styles.switchOn : ""
                  }`}
                >
                  <span className={styles.switchThumb} />
                </div>
              </label>

              {/* STATUS MESSAGE */}
              {statusMsg && (
                <div
                  className={`${styles.statusMessage} ${
                    statusMsg.type === "err"
                      ? styles.statusError
                      : styles.statusSuccess
                  }`}
                >
                  {statusMsg.type === "err" ? (
                    <AlertCircle size={17} />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              {/* SUBMIT */}
              <div className={styles.formActions}>
                <button
                  type="submit"
                  className={styles.publishBtn}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span className={styles.spinner} />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Publish announcement
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* PUBLISHED ANNOUNCEMENTS */}
          <section className={styles.publishedSection}>
            <div className={styles.publishedHeader}>
              <div>
                <div className={styles.sectionEyebrow}>CONTENT OVERVIEW</div>
                <h2>Published notices</h2>
                <p>Manage announcements currently in your notice board.</p>
              </div>

              <div className={styles.publishedCounter}>
                {announcements.length}{" "}
                {announcements.length === 1 ? "notice" : "notices"}
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <div className={styles.noticeSkeletons}>
                {[1, 2, 3].map((n) => (
                  <div className={styles.noticeSkeleton} key={n}>
                    <div className={styles.skeletonTop} />
                    <div className={styles.skeletonTitle} />
                    <div className={styles.skeletonLine} />
                    <div
                      className={`${styles.skeletonLine} ${styles.skeletonShort}`}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* EMPTY */}
            {!loading && announcements.length === 0 && (
              <div className={styles.emptyNotices}>
                <div className={styles.emptyNoticesIcon}>
                  <Megaphone size={24} />
                </div>
                <h3>No announcements yet</h3>
                <p>
                  Your notice board is empty. Publish your first announcement
                  using the form above.
                </p>
              </div>
            )}

            {/* NOTICE CARDS */}
            {!loading && announcements.length > 0 && (
              <div className={styles.noticesGrid}>
                {announcements.map((item) => (
                  <article
                    key={item.id}
                    className={`${styles.noticeCard} ${
                      item.featured ? styles.noticeFeatured : ""
                    }`}
                  >
                    {item.featured && (
                      <div className={styles.featuredRibbon}>
                        <Pin size={12} />
                        FEATURED
                      </div>
                    )}

                    <div className={styles.noticeCardTop}>
                      <span className={styles.noticeCategory}>{item.tag}</span>

                      <div className={styles.noticeDate}>
                        <CalendarDays size={12} />
                        {item.published_date}
                      </div>
                    </div>

                    <h3>{item.title}</h3>

                    <p className={styles.noticeDescription}>{item.description}</p>

                    <div className={styles.noticeCardFooter}>
                      <div className={styles.noticeStatus}>
                        <span className={styles.statusDot} />
                        Published
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(deletingId)}
                        onClick={() => setPendingDeleteNotice(item)}
                        className={styles.deleteNoticeBtn}
                        aria-label={`Delete announcement ${item.title}`}
                      >
                        <Trash2 size={14} />
                        <span>
                          {deletingId === item.id ? "Removing..." : "Remove"}
                        </span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* FOOTER */}
          <div className={styles.dashboardFooter}>
            <div className={styles.footerMark}>
              <Megaphone size={14} />
            </div>
            <span>Notice Board Management</span>
            <div className={styles.footerDivider} />
            <span>Keep your class updated</span>
          </div>
        </div>

        {/* CUSTOM DELETE CONFIRMATION MODAL */}
        {pendingDeleteNotice && (
          <div
            className={styles.modalBackdrop}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-notice-modal-title"
            onClick={() => {
              if (!deletingId) setPendingDeleteNotice(null);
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
                  onClick={() => setPendingDeleteNotice(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <h3 id="delete-notice-modal-title" className={styles.modalTitle}>
                Remove announcement?
              </h3>

              <p className={styles.modalText}>
                This permanently removes{" "}
                <strong>{pendingDeleteNotice.title}</strong> ({pendingDeleteNotice.tag})
                from the notice board.
              </p>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  disabled={Boolean(deletingId)}
                  onClick={() => setPendingDeleteNotice(null)}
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
                    {deletingId ? "Removing..." : "Yes, remove"}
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

