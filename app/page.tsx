"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock3,
  FileText,
  GraduationCap,
  MessageCircle,
  Sparkles,
  Users,
  ChevronRight,
  Code2,
  UserCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";
import {
  fetchAnnouncements,
  fetchCourses,
  fetchDepartmentInfo,
  type AnnouncementRow,
  type CourseRow,
  type DepartmentInfoRow,
} from "../lib/classDb";

const quickLinks = [
  {
    title: "Courses",
    subtitle: "Explore your courses",
    number: "01",
    href: "/courses",
    color: "pink",
    icon: BookOpen,
  },
  {
    title: "Timetable",
    subtitle: "Know where to be",
    number: "02",
    href: "/timetable",
    color: "green",
    icon: CalendarDays,
  },
  {
    title: "Materials",
    subtitle: "Notes & resources",
    number: "03",
    href: "/materials",
    color: "cream",
    icon: FileText,
  },
  {
    title: "Assignments",
    subtitle: "Keep up with tasks",
    number: "04",
    href: "#announcements",
    color: "pink",
    icon: Clock3,
  },
];

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="section-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

export default function Home() {
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [deptInfo, setDeptInfo] = useState<DepartmentInfoRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHomeData() {
      console.log("[HomePage] Loading announcements, courses, and department info...");
      setLoading(true);
      const [annRows, courseRes, deptRow] = await Promise.all([
        fetchAnnouncements(),
        fetchCourses(),
        fetchDepartmentInfo(),
      ]);

      const courseList = Array.isArray(courseRes)
        ? courseRes
        : courseRes?.data ?? [];

      setAnnouncements(annRows);
      setCourses(courseList);
      setDeptInfo(deptRow);
      setLoading(false);
    }

    loadHomeData();
  }, []);

  return (
    <main>
      <Navbar />

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-content">
          <div className="hero-label">
            <span className="live-dot" />
            THE DIGITAL HOME OF CS100
          </div>

          <h1>
            Your class.
            <br />
            Your space.
            <br />
            <span>Your future.</span>
          </h1>

          <p className="hero-description">
            Everything you need to navigate your 100 level Computer
            Science journey. One class, one community, one place.
          </p>

          <div className="hero-actions">
            <Link href="/courses" className="button-primary">
              Explore your class <ArrowRight size={18} />
            </Link>
            <a href="#announcements" className="button-secondary">
              Latest updates
            </a>
          </div>

          <div className="hero-bottom">
            <div className="hero-mini">
              <GraduationCap size={20} />
              <span>{deptInfo?.level_label || "100 LEVEL"}</span>
            </div>
            <div className="hero-mini">
              <Users size={20} />
              <span>{(deptInfo?.department_name || "COMPUTER SCIENCE").toUpperCase()}</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-wrap">
            <div className="hero-image-overlay" />
            <div className="hero-image-text">
              <span>THINK · BUILD · BECOME</span>
              <h2>
                Building the
                <br />
                future, one line
                <br />
                at a time.
              </h2>
            </div>
            <div className="hero-image-tag">
              <Code2 size={16} />
              <span>010101&nbsp; / &nbsp;CS100</span>
            </div>
          </div>

          <div className="floating-note">
            <div className="floating-icon">
              <Sparkles size={19} />
            </div>
            <div>
              <strong>Your journey starts here.</strong>
              <span>Make this year count.</span>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS */}
      <section className="quick-section" id="portal">
        <div className="quick-top">
          <div>
            <span className="eyebrow">YOUR SPACE</span>
            <h2>Where do you want to go?</h2>
          </div>
          <p>Everything for your academic life, just a click away.</p>
        </div>

        <div className="quick-grid">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.number}
                href={item.href}
                className={`quick-card ${item.color}`}
              >
                <div className="quick-card-top">
                  <span>{item.number}</span>
                  <ArrowUpRight size={19} />
                </div>
                <Icon size={25} strokeWidth={1.7} />
                <div className="quick-card-info">
                  <h3>{item.title}</h3>
                  <p>{item.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ANNOUNCEMENTS */}
      <section className="announcement-section" id="announcements">
        <div className="announcement-header">
          <SectionHeading
            eyebrow="NOTICE BOARD"
            title="Things worth knowing."
            description="Updates, announcements and things happening around your class."
          />
          <a href="#announcements" className="text-link">
            All announcements <ArrowRight size={16} />
          </a>
        </div>

        {loading && (
          <p className="empty-buyers">Loading announcements from database...</p>
        )}

        <div className="announcement-grid">
          {/* COMPULSORY CLASS DUES CARD */}
          <article className="announcement-card featured">
            <div className="announcement-meta">
              <span className="announcement-tag">COMPULSORY · CLASS DUES</span>
              <span>₦500</span>
            </div>
            <h3>100 Level Class Dues — ₦500</h3>
            <p>
              Payment of class dues is compulsory for all 100-level Computer
              Science students. Tap below to message me on WhatsApp and complete
              your payment.
            </p>
            <a
              href={`https://wa.me/2348169668409?text=${encodeURIComponent(
                "Good day sir, I want to pay my compulsory 100-level class dues of ₦500."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="announcement-read"
            >
              <MessageCircle size={16} /> Pay ₦500 on WhatsApp{" "}
              <ArrowUpRight size={16} />
            </a>
          </article>

          {announcements.map((item) => (
            <article
              key={item.id}
              className={`announcement-card ${item.featured ? "featured" : ""}`}
            >
              <div className="announcement-meta">
                <span className="announcement-tag">{item.tag}</span>
                <span>{item.published_date}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <a href="#announcements" className="announcement-read">
                Read more <ArrowUpRight size={16} />
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* COURSES + HOD */}
      <section className="courses-section" id="courses">
        <div className="courses-header">
          <SectionHeading
            eyebrow="YOUR ACADEMICS"
            title="The courses we're building on."
            description="Your first step into the world of Computer Science. Explore and stay organized."
          />
          <div className="course-count">
            <span>100</span>
            <small>LEVEL</small>
          </div>
        </div>

        {deptInfo?.hod_name && (
          <div className="lecturer-reveal" style={{ marginBottom: "20px" }}>
            <div className="lecturer-info">
              <UserCheck size={16} />
              <span>
                <small>{deptInfo.hod_title.toUpperCase()}</small>
                <strong>{deptInfo.hod_name}</strong>
              </span>
            </div>
          </div>
        )}

        {loading && (
          <p className="empty-buyers" style={{ marginBottom: "16px" }}>
            Loading courses from database...
          </p>
        )}

        {!loading && courses.length === 0 && (
          <p className="empty-buyers" style={{ marginBottom: "16px" }}>
            No courses found in database yet.
          </p>
        )}

        <div className="course-list">
          {courses.map((course, index) => (
            <Link
              href={`/courses#${course.code.toLowerCase().replace(/\s+/g, "-")}`}
              className="course-row"
              key={course.code}
            >
              <span className="course-index">0{index + 1}</span>
              <div className="course-main">
                <span>
                  {course.code} · {course.units} UNITS
                </span>
                <h3>{course.name}</h3>
              </div>
              <ChevronRight size={20} />
            </Link>
          ))}
        </div>

        <Link href="/courses" className="button-dark">
          Explore course directory <ArrowRight size={17} />
        </Link>
      </section>

      {/* TIMETABLE / MATERIALS CTA */}
      <section className="bottom-section">
        <div className="bottom-card timetable-card" id="timetable">
          <div className="bottom-card-icon">
            <CalendarDays size={22} />
          </div>
          <span className="eyebrow">STAY ON SCHEDULE</span>
          <h2>
            Your week.
            <br />
            Under control.
          </h2>
          <p>
            Keep your lectures, venues and daily schedule in view. No more guessing.
          </p>
          <Link href="/timetable" className="bottom-link">
            View timetable <ArrowRight size={17} />
          </Link>
          <div className="timetable-decoration">
            08:00
            <br />
            10:00
            <br />
            16:00
          </div>
        </div>

        <div className="bottom-card materials-card" id="materials">
          <div className="bottom-card-icon olive-icon">
            <FileText size={22} />
          </div>
          <span className="eyebrow">LEARNING NEVER STOPS</span>
          <h2>
            Notes. Past questions.
            <br />
            Everything you need.
          </h2>
          <p>
            Find your learning resources, lecture notes and past questions without digging through chats.
          </p>
          <Link href="/materials" className="bottom-link">
            Browse materials <ArrowRight size={17} />
          </Link>
          <div className="material-decoration">
            <FileText size={65} strokeWidth={0.8} />
          </div>
        </div>
      </section>

      {/* FOOTER CTA */}
      <section className="footer-cta">
        <div className="footer-cta-content">
          <span className="eyebrow">THIS IS OUR SPACE</span>
          <h2>
            One class.
            <br />
            <span>One community.</span>
          </h2>
          <p>Let&apos;s make our 100 level experience one to remember.</p>
        </div>
        <div className="footer-cta-symbol">
          CS<span>100</span>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <Link href="/" className="brand footer-brand">
          <span className="brand-mark">
            <Code2 size={19} />
          </span>
          <span>
            CS100 <b>HUB</b>
            <small>COMPUTER SCIENCE · 100 LEVEL</small>
          </span>
        </Link>
        <p>Your class. Your space. Your future.</p>
        <span className="copyright">
          © 2026 CS100 HUB. Built for the class, by the class.
        </span>
      </footer>
    </main>
  );
}

