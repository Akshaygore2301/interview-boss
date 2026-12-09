import type { MDXComponents } from "mdx/types";
import { CodeFile } from "@/components/lesson/CodeFile";
import { GoDeeper, Resource } from "@/components/lesson/GoDeeper";
import {
  InterviewCorner,
  InThirtySeconds,
  Question,
} from "@/components/lesson/InterviewCorner";
import { Wide } from "@/components/shell/Wide";

const components: MDXComponents = {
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
