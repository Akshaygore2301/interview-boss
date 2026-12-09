export type Lesson = {
  slug: string;
  title: string;
  summary: string;
};

export type Part = {
  title: string;
  lessons: Lesson[];
};

export const parts: Part[] = [
  {
    title: "Foundations",
    lessons: [
      {
        slug: "how-the-internet-works",
        title: "How the internet works",
        summary: "What really happens between typing a URL and seeing a page.",
      },
      {
        slug: "http-and-protocols",
        title: "HTTP and network protocols",
        summary:
          "The rules computers follow so they can understand each other.",
      },
    ],
  },
  {
    title: "Building an API",
    lessons: [
      {
        slug: "rest-api-design",
        title: "REST API design",
        summary: "How to shape an API so anyone can guess how to use it.",
      },
      {
        slug: "routing-and-controllers",
        title: "Routing and controllers",
        summary: "How a server decides which code answers which request.",
      },
      {
        slug: "middleware",
        title: "Middleware",
        summary: "The checkpoints every request passes through on its way in.",
      },
      {
        slug: "authentication-and-authorization",
        title: "Authentication and authorization",
        summary:
          "Proving who you are, and deciding what you are allowed to do.",
      },
    ],
  },
  {
    title: "Data",
    lessons: [
      {
        slug: "databases",
        title: "Databases",
        summary:
          "Why we don't just save everything to a file, and which database to pick.",
      },
      {
        slug: "replication",
        title: "Replication",
        summary:
          "Keeping copies of your data so one broken machine loses nothing.",
      },
      {
        slug: "clustering-and-sharding",
        title: "Clustering and sharding",
        summary: "What to do when your data no longer fits on one machine.",
      },
      {
        slug: "caching",
        title: "Caching",
        summary:
          "Remembering answers so you don't do the same slow work twice.",
      },
    ],
  },
  {
    title: "Work outside the request",
    lessons: [
      {
        slug: "task-queues-and-background-jobs",
        title: "Task queues and background jobs",
        summary: "Doing slow work later, so users don't have to wait for it.",
      },
      {
        slug: "webhooks",
        title: "Webhooks",
        summary: "Letting other systems tell you when something happens.",
      },
    ],
  },
  {
    title: "Real-time",
    lessons: [
      {
        slug: "real-time-communication",
        title: "Polling vs SSE vs WebSockets",
        summary: "How a server can talk to you without you asking first.",
      },
    ],
  },
  {
    title: "Running in production",
    lessons: [
      {
        slug: "logging-and-monitoring",
        title: "Logging and monitoring",
        summary:
          "Seeing what your system is doing, so you can fix it before users notice.",
      },
      {
        slug: "backend-security",
        title: "Backend security",
        summary:
          "The common ways servers get attacked, and how to close each door.",
      },
      {
        slug: "scaling",
        title: "Scaling",
        summary:
          "Serving a million users when one machine can only handle a thousand.",
      },
      {
        slug: "concurrency-and-parallelism",
        title: "Concurrency vs parallelism",
        summary: "Juggling many tasks versus doing many tasks at once.",
      },
      {
        slug: "object-storage",
        title: "Object storage",
        summary:
          "Where photos, videos and other files should live, and why not on your server.",
      },
    ],
  },
];

export type LessonEntry = Lesson & {
  number: number;
  part: string;
};

export const lessons: LessonEntry[] = parts
  .flatMap((part) =>
    part.lessons.map((lesson) => ({ ...lesson, part: part.title })),
  )
  .map((lesson, i) => ({ ...lesson, number: i + 1 }));

export function getLesson(slug: string) {
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  if (index === -1) return undefined;
  return {
    lesson: lessons[index],
    previous: lessons[index - 1],
    next: lessons[index + 1],
  };
}
