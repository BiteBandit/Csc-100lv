import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CSC100lv Class Portal",
    template: "%s | CS 100 Class Portal",
  },
  description:
    "CS 100 Class Portal — your digital home for course materials, announcements, timetable, and your Computer Science class community.",
  applicationName: "CS 100 Class Portal",
  icons: {
    icon: "/cs100-icon.png",
    apple: "/cs100-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#3D1219",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}