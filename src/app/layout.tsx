import type { Metadata, Viewport } from "next";
import "./globals.css";
import AmbientBackground from "@/components/ui/AmbientBackground";

export const metadata: Metadata = {
  title: "Dungeon Master — AI RPG",
  description:
    "A browser-based dark-fantasy RPG where an AI Dungeon Master generates rooms, quests, and dialogue while a deterministic rules engine owns every roll.",
  applicationName: "Dungeon Master RPG",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/icon.svg"],
  },
  appleWebApp: {
    capable: true,
    title: "Dungeon Master",
    statusBarStyle: "black-translucent",
  },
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