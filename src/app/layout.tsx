import type { Metadata } from "next";
import "@fontsource-variable/inter/latin.css";
import "./globals.css";
import "./workspace.css";

export const metadata: Metadata = {
  title: "Recall · LeetCode tracker",
  description: "Practice coding problems with daily spaced repetition.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
