import type { Metadata } from "next";
import "./globals.css";
import { TimezoneSync } from "@/components/TimezoneSync";

export const metadata: Metadata = {
  title: "SprintGains",
  description: "Two-week training sprints, logged honestly, improved every retro.",
};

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
