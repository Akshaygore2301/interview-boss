import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonFrame } from "@/components/shell/LessonFrame";
import { getLesson, lessons } from "@/curriculum";

export const dynamicParams = false;

export function generateStaticParams() {
  return lessons.map((lesson) => ({ slug: lesson.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/lessons/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const found = getLesson(slug);
  if (!found) return {};
  return {
    title: `${found.lesson.title} · Interview Boss`,
    description: found.lesson.summary,
  };
}

export default async function LessonPage({
  params,
}: PageProps<"/lessons/[slug]">) {
  const { slug } = await params;
  const found = getLesson(slug);
  if (!found) notFound();

  const { default: Content } = await import(`@/content/lessons/${slug}.mdx`);
  return (
    <LessonFrame {...found}>
      <Content />
    </LessonFrame>
  );
}
