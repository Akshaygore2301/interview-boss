import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";
import { lessons } from "./curriculum";

export default [
  index("app/home.tsx"),
  // Each Lesson's MDX file is its own route, inside the Lesson frame.
  layout(
    "app/lesson.tsx",
    lessons.map((lesson) =>
      route(`lessons/${lesson.slug}`, `content/lessons/${lesson.slug}.mdx`, {
        id: lesson.slug,
      }),
    ),
  ),
  route("*", "app/not-found.tsx"),
] satisfies RouteConfig;
