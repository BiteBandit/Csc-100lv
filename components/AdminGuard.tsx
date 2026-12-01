"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const ADMIN_UID = "0cdb2afa-5a3f-4212-9370-bd00ac337fe9";

export default function AdminGuard({
  title,
  subtitle,
  backHref = "/",
  backLabel = "Back to home",
  children,
}: {
  title: string;
  subtitle: string;
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}) {
  const [checked, setChecked] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Listen for Supabase authentication changes
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const isAdmin = session?.user?.id === ADMIN_UID;

      setUnlocked(isAdmin);
      setChecked(true);

      // Keep non-admin accounts locked out
      if (session && !isAdmin) {
        setError("This account is not authorized to access the admin panel.");
      }

      if (event === "SIGNED_OUT") {
        setError(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Admin login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setError(null);
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError("Invalid email or password.");
        return;
      }

      if (data.user?.id !== ADMIN_UID) {
        await supabase.auth.signOut();
        setError("This account is not authorized to access the admin panel.");
        return;
      }

      setEmail("");
      setPassword("");
      setUnlocked(true);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    setLoading(true);

    try {
      const { error: logoutError } = await supabase.auth.signOut();

      if (logoutError) {
        setError("Unable to sign out. Please try again.");
        return;
      }

      setUnlocked(false);
      setPassword("");
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  if (!checked) {
    return (
      <section className="courses-section">
        <p className="empty-buyers">Checking admin access...</p>
      </section>
    );
  }

  // Login screen
  if (!unlocked) {
    return (
      <section className="courses-section">
        <Link
          href={backHref}
          className="text-link"
          style={{ marginBottom: "24px" }}
        >
          <ArrowLeft size={16} /> {backLabel}
        </Link>

        <div className="courses-header">
          <div className="section-heading">
            <span className="eyebrow">RESTRICTED ACCESS</span>
            <h2>Admin Sign In</h2>
            <p>Sign in to access {title.toLowerCase()}.</p>
          </div>
        </div>

        <form
          onSubmit={handleLogin}
          className="buyers-box"
          style={{
            maxWidth: "440px",
            padding: "24px",
            background: "#FFFDF9",
            border: "1px solid rgba(61, 8, 20, 0.16)",
            borderRadius: "14px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "18px",
              fontWeight: 700,
              fontSize: "15px",
            }}
          >
            <Lock size={17} />
            <span>Administrator Authentication</span>
          </div>

          <div className="purchase-form">
            {/* Email */}
            <div style={{ position: "relative", width: "100%" }}>
              <Mail
                size={16}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#5A3A40",
                }}
              />

              <input
                type="email"
                placeholder="Admin email address"
                aria-label="Admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                disabled={loading}
                style={{
                  width: "100%",
                  paddingLeft: "38px",
                }}
              />
            </div>

            {/* Password */}
            <div style={{ position: "relative", width: "100%" }}>
              <Lock
                size={16}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#5A3A40",
                }}
              />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Admin password"
                aria-label="Admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={loading}
                style={{
                  width: "100%",
                  paddingLeft: "38px",
                  paddingRight: "42px",
                }}
              />

              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#5A3A40",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                {showPassword ? (
                  <EyeOff size={16} />
                ) : (
                  <Eye size={16} />
                )}
              </button>
            </div>

            {/* Error */}
            {error && (
              <p
                className="empty-buyers"
                style={{
                  color: "#991B1B",
                  fontWeight: 600,
                }}
              >
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="single-confirm-btn"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In to Admin"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  // Admin panel
  return (
    <section className="courses-section">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <Link href={backHref} className="text-link">
          <ArrowLeft size={16} /> {backLabel}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loading}
          className="button-secondary"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 14px",
            fontSize: "12px",
          }}
        >
          <Lock size={14} />
          {loading ? "Signing out..." : "Logout"}
        </button>
      </div>

      <div className="courses-header">
        <div className="section-heading">
          <span className="eyebrow">CS100 CONTROL PANEL</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      {children}
    </section>
  );
}

