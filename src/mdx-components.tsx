import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";
import { CodeFile } from "@/components/lesson/CodeFile";
import { GoDeeper, Resource } from "@/components/lesson/GoDeeper";
import {
  InterviewCorner,
  InThirtySeconds,
  Question,
} from "@/components/lesson/InterviewCorner";
import { Wide } from "@/components/shell/Wide";

function LessonHeading({ children, ...props }: ComponentProps<"h2">) {
  // The Lesson template uses plain text for its top-level section names.
  const id =
    typeof children === "string"
      ? children
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      : undefined;

  return (
    <h2 id={id} {...props}>
      {children}
    </h2>
  );
}

const components: MDXComponents = {
  h2: LessonHeading,
  CodeFile,
  GoDeeper,
  InterviewCorner,
  InThirtySeconds,
  Question,
  Resource,
  Wide,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
