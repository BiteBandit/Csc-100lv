"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Code2, Menu, X } from "lucide-react";

const navItems = [
  { label: "Home", href: "/" },
  { label: "Courses", href: "/courses" },
  { label: "Materials", href: "/materials" },
  { label: "Timetable", href: "/timetable" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="nav-wrapper">
      <nav className="navbar">
        <Link href="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <Code2 size={21} />
          </span>
          <span>
            CS100LV <b>DEGREE</b>
            <small>COMPUTER SCIENCE · 100 LEVEL</small>
          </span>
        </Link>

        <div className="nav-links">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "nav-active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <Link href="/courses" className="nav-cta">
          Student portal <ArrowUpRight size={16} />
        </Link>

        <button
          type="button"
          className="mobile-menu"
          aria-label="Toggle Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </nav>

      {menuOpen && (
        <div className="mobile-drawer">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "nav-active" : ""}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/courses"
            className="button-primary"
            onClick={() => setMenuOpen(false)}
          >
            Student portal <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
    </header>
  );
}

