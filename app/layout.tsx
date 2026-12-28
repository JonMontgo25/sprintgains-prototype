import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TimezoneSync } from "@/components/TimezoneSync";

export const metadata: Metadata = {
  title: "SprintGains",
  description: "Two-week training sprints, logged honestly, improved every retro.",
  appleWebApp: { title: "SprintGains" },
};

// Matches the top bar, so the phone's status bar blends into it.
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TimezoneSync />
        {children}
      </body>
    </html>
  );
}
