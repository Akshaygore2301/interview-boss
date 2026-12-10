import type { MDXContent } from "mdx/types";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonFrame } from "@/components/shell/LessonFrame";
import type { Outline } from "@/components/shell/LessonOutline";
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

  const {
    default: Content,
    outline,
  }: { default: MDXContent; outline: Outline } = await import(
    `@/content/lessons/${slug}.mdx`
  );
  return (
    <LessonFrame {...found} outline={outline}>
      <Content />
    </LessonFrame>
  );
}
