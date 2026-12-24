import { notFound } from "next/navigation";
import { LocalTutorWindow } from "@/components/local-tutor-link";

export default function LocalTutorPage() {
  if (process.env.NODE_ENV !== "development" || process.platform !== "win32" ||
      process.env.VERCEL || process.env.VERCEL_ENV || process.env.DATABASE_URL) notFound();
  return <LocalTutorWindow />;
}
