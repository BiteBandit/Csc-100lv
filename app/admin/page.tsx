"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Megaphone,
  Receipt,
  Upload,
  ShieldCheck,
  LayoutDashboard,
  RefreshCw,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import AdminGuard from "../../components/AdminGuard";
import {
  fetchAnnouncements,
  fetchCourseMaterials,
  fetchCourses,
  fetchPurchases,
  fetchTimetableSlots,
} from "../../lib/classDb";

import styles from "./AdminHub.module.css";

export default function AdminHubPage() {
  const [counts, setCounts] = useState({
    materials: 0,
    announcements: 0,
    pendingPurchases: 0,
    courses: 0,
    timetableSlots: 0,
  });

  const [loading, setLoading] = useState(true);

  async function loadSummary() {
    try {
      const [mats, notices, buys, courseRes, slots] = await Promise.all([
        fetchCourseMaterials(),
        fetchAnnouncements(),
        fetchPurchases(),
        fetchCourses(),
        fetchTimetableSlots(),
      ]);

      const courseList = Array.isArray(courseRes)
        ? courseRes
        : courseRes?.data ?? [];

      setCounts({
        materials: mats.length,
        announcements: notices.length,
        pendingPurchases: buys.filter(
          (b) => b.status !== "verified"
        ).length,
        courses: courseList.length,
        timetableSlots: slots.length,
      });
    } catch (error) {
      console.error("Failed to load admin summary:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
  }, []);

  const modules = [
    {
      number: "01",
      title: "PDF Materials",
      description: "Upload lecture notes, handouts, PDFs and learning resources for students.",
      metric: `${counts.materials} files`,
      href: "/admin/materials",
      icon: Upload,
      color: "cream",
      label: "Learning resources",
    },
    {
      number: "02",
      title: "Announcements",
      description: "Publish important updates, notices and information for your class.",
      metric: `${counts.announcements} notices`,
      href: "/admin/announcements",
      icon: Megaphone,
      color: "pink",
      label: "Class communication",
    },
    {
      number: "03",
      title: "Purchases",
      description: "Review textbook payments, verify transactions and manage book collection.",
      metric: `${counts.pendingPurchases} pending`,
      href: "/admin/purchases",
      icon: Receipt,
      color: "green",
      label: "Payment management",
    },
    {
      number: "04",
      title: "Courses",
      description: "Manage course information, curriculum details and recommended textbooks.",
      metric: `${counts.courses} courses`,
      href: "/admin/courses",
      icon: BookOpen,
      color: "cream",
      label: "Academic records",
    },
    {
      number: "05",
      title: "Timetable",
      description: "Organize lecture schedules, course times, days and classroom venues.",
      metric: `${counts.timetableSlots} slots`,
      href: "/admin/timetable",
      icon: CalendarDays,
      color: "pink",
      label: "Class scheduling",
    },
  ];

  const totalItems =
    counts.materials +
    counts.announcements +
    counts.pendingPurchases +
    counts.courses +
    counts.timetableSlots;

  return (
    <main className={styles.page}>
      <Navbar />

      <AdminGuard
        title="Admin Desk"
        subtitle="Manage your academic workspace from one central location."
      >
        <div className={styles.dashboard}>
          {/* Welcome header */}
          <section className={styles.welcome}>
            <div className={styles.welcomeContent}>
              <div className={styles.welcomeTag}>
                <LayoutDashboard size={14} />
                ADMINISTRATIVE CENTER
              </div>

              <h1>
                Your class.
                <br />
                <span>Your control center.</span>
              </h1>

              <p>
                Everything you need to keep your academic community
                organized, updated and running smoothly.
              </p>

              <div className={styles.welcomeFooter}>
                <div className={styles.secureBadge}>
                  <ShieldCheck size={15} />
                  Restricted admin workspace
                </div>

                <button
                  className={styles.refreshButton}
                  onClick={loadSummary}
                  disabled={loading}
                >
                  <RefreshCw
                    size={15}
                    className={loading ? styles.spinning : ""}
                  />
                  {loading ? "Loading..." : "Refresh overview"}
                </button>
              </div>
            </div>

            <div className={styles.welcomeVisual}>
              <div className={styles.visualCircle}>
                <LayoutDashboard size={56} strokeWidth={1.2} />
              </div>
              <span className={styles.visualSmall}>ACADEMIC</span>
              <span className={styles.visualBig}>CONTROL</span>
              <span className={styles.visualBottom}>CENTER / 001</span>
            </div>
          </section>

          {/* Overview */}
          <section className={styles.overview}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>AT A GLANCE</span>
                <h2>Workspace overview</h2>
              </div>
              <span className={styles.overviewTotal}>
                {loading ? "..." : totalItems.toLocaleString()}{" "}
                <span>total records</span>
              </span>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={`${styles.statIcon} ${styles.statCream}`}>
                  <Upload size={19} />
                </div>
                <div className={styles.statLabel}>Study materials</div>
                <div className={styles.statValue}>
                  {loading ? "—" : counts.materials}
                </div>
                <div className={styles.statFoot}>Uploaded resources</div>
              </div>

              <div className={styles.statCard}>
                <div className={`${styles.statIcon} ${styles.statPink}`}>
                  <Megaphone size={19} />
                </div>
                <div className={styles.statLabel}>Announcements</div>
                <div className={styles.statValue}>
                  {loading ? "—" : counts.announcements}
                </div>
                <div className={styles.statFoot}>Published notices</div>
              </div>

              <div className={styles.statCard}>
                <div className={`${styles.statIcon} ${styles.statGreen}`}>
                  <Receipt size={19} />
                </div>
                <div className={styles.statLabel}>Pending purchases</div>
                <div className={styles.statValue}>
                  {loading ? "—" : counts.pendingPurchases}
                </div>
                <div className={styles.statFoot}>Awaiting verification</div>
              </div>

              <div className={styles.statCard}>
                <div className={`${styles.statIcon} ${styles.statMaroon}`}>
                  <BookOpen size={19} />
                </div>
                <div className={styles.statLabel}>Courses</div>
                <div className={styles.statValue}>
                  {loading ? "—" : counts.courses}
                </div>
                <div className={styles.statFoot}>Academic curriculum</div>
              </div>
            </div>
          </section>

          {/* Workspace modules */}
          <section className={styles.modulesSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>MANAGEMENT TOOLS</span>
                <h2>Choose your workspace</h2>
              </div>
              <p className={styles.sectionHint}>
                Select a module to get started
              </p>
            </div>

            <div className={styles.modulesGrid}>
              {modules.map((module) => {
                const Icon = module.icon;

                return (
                  <Link
                    key={module.href}
                    href={module.href}
                    className={`${styles.moduleCard} ${styles[module.color]}`}
                  >
                    <div className={styles.moduleTop}>
                      <span className={styles.moduleNumber}>
                        MODULE / {module.number}
                      </span>
                      <span className={styles.moduleArrow}>
                        <ArrowUpRight size={18} />
                      </span>
                    </div>

                    <div className={styles.moduleIcon}>
                      <Icon size={25} strokeWidth={1.7} />
                    </div>

                    <div className={styles.moduleInfo}>
                      <span className={styles.moduleLabel}>{module.label}</span>
                      <h3>{module.title}</h3>
                      <p>{module.description}</p>
                    </div>

                    <div className={styles.moduleBottom}>
                      <span className={styles.moduleMetric}>
                        {module.metric}
                      </span>
                      <span className={styles.moduleAction}>
                        Open workspace <ArrowUpRight size={15} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Footer */}
          <footer className={styles.dashboardFooter}>
            <div className={styles.footerLeft}>
              <div className={styles.footerMark}>A.</div>
              <span>Academic Administration</span>
            </div>
            <span className={styles.footerRight}>
              ADMIN PORTAL <span>·</span> MANAGEMENT SYSTEM
            </span>
          </footer>
        </div>
      </AdminGuard>
    </main>
  );
}

