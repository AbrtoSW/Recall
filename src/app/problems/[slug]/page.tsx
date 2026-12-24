import { notFound } from "next/navigation";
import { ProblemView } from "@/components/problem";
import { tutorSimulation } from "@/lib/tutor-return";
import { session } from "@/lib/session";
import { catalog, dueQueue } from "@/lib/catalog";
import { cppExample } from "@/lib/cpp";
import { metadata } from "@/lib/request";
import { detail } from "@/db";

export default async function ProblemPage({ params, searchParams }: PageProps<"/problems/[slug]">) {
  const { data } = await session();
  if (!data) return null;
  const { slug } = await params;
  const query = await searchParams;
  const existing = catalog.find(p => p.slug === slug) ?? data.problems.find(p => p.slug === slug);
  const problem = metadata.safeParse(existing ?? {
    slug, title: query.title, topic: query.topic || "Other", difficulty: query.difficulty,
  });
  if (!problem.success) notFound();
  const review = query.review === "1";
  const next = dueQueue(data).find(p => p.slug !== slug);
  return <ProblemView key={`${slug}-${review}`} today={data.today} problem={await detail(problem.data)}
    simulation={tutorSimulation(process.env)}
    localTutor={process.env.NODE_ENV === "development" && process.platform === "win32"
      && !process.env.VERCEL && !process.env.VERCEL_ENV && !process.env.DATABASE_URL}
    nextSlug={next?.slug ?? null} review={review} example={cppExample(slug)} />;
}
