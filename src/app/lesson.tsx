import { Outlet, useMatches } from "react-router";
import { LessonFrame } from "@/components/shell/LessonFrame";
import type { Outline } from "@/components/shell/LessonOutline";
import { getLesson } from "@/curriculum";

/** The `handle` each Lesson's MDX exports, built by remark-lesson-outline. */
type LessonHandle = { outline: Outline };

/** Wraps the matched Lesson route, whose id is the Lesson's slug. */
export default function LessonLayout() {
  const match = useMatches().at(-1);
  const found = match && getLesson(match.id);
  if (!found) throw new Error(`No Lesson for route ${match?.id}`);
  const { outline } = match.handle as LessonHandle;

  return (
    <>
      <title>{`${found.lesson.title} · Interview Boss`}</title>
      <meta name="description" content={found.lesson.summary} />
      <LessonFrame {...found} outline={outline}>
        <Outlet />
      </LessonFrame>
    </>
  );
}
