import type { Metadata, Viewport } from "next";
import "./globals.css";
import AmbientBackground from "@/components/ui/AmbientBackground";

export const metadata: Metadata = {
  title: "Dungeon Master — AI RPG",
  description:
    "A browser-based dark-fantasy RPG where an AI Dungeon Master generates rooms, quests, and dialogue while a deterministic rules engine owns every roll.",
  applicationName: "Dungeon Master RPG",
  keywords: ["RPG", "AI dungeon master", "d20", "canvas", "typescript"],
};

export const viewport: Viewport = {
  themeColor: "#07060c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AmbientBackground />
        {children}
      </body>
    </html>
  );
}