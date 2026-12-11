/**
 * Builds a Lesson's outline at build time and exports it from the MDX route
 * module as `handle.outline: { sections: { id, title }[], minutes }`, which
 * the Lesson layout reads with `useMatches`. It also gives each
 * top-level `##` heading its id, so the outline links always match.
 * `minutes` counts top-level prose only (paragraphs, lists and quotes), so it
 * leaves out code, Simulations and the Interview corner.
 */

// Sections that components render instead of a `##` heading in the MDX.
// The ids must match the headings in InterviewCorner and GoDeeper.
const componentSections = {
  InterviewCorner: { id: "interview-corner", title: "Interview corner" },
  GoDeeper: { id: "go-deeper", title: "Go deeper" },
};

const proseTypes = new Set(["paragraph", "list", "blockquote"]);
const wordsPerMinute = 200;

export default function remarkLessonOutline() {
  return (tree) => {
    const sections = [];
    const usedIds = new Set(
      Object.values(componentSections).map(({ id }) => id),
    );
    let words = 0;

    for (const node of tree.children) {
      if (node.type === "heading" && node.depth === 2) {
        const title = textOf(node);
        const id = uniqueId(slugify(title) || "section", usedIds);
        node.data = {
          ...node.data,
          hProperties: { ...node.data?.hProperties, id },
        };
        sections.push({ id, title });
      } else if (node.type === "mdxJsxFlowElement") {
        const section = componentSections[node.name];
        if (section) sections.push(section);
      } else if (proseTypes.has(node.type)) {
        words += textOf(node).match(/\S+/g)?.length ?? 0;
      }
    }

    const outline = {
      sections,
      minutes: Math.max(1, Math.ceil(words / wordsPerMinute)),
    };
    tree.children.unshift(exportConst("handle", { outline }));
  };
}

const blockContainers = new Set(["list", "listItem", "blockquote"]);

function textOf(node) {
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  if (node.type === "break") return " ";
  const separator = blockContainers.has(node.type) ? " " : "";
  return (node.children ?? []).map(textOf).join(separator);
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function uniqueId(base, usedIds) {
  let id = base;
  for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
  usedIds.add(id);
  return id;
}

/** An `export const name = value` MDX node for a JSON-like value. */
function exportConst(name, value) {
  return {
    type: "mdxjsEsm",
    value: "",
    data: {
      estree: {
        type: "Program",
        sourceType: "module",
        body: [
          {
            type: "ExportNamedDeclaration",
            specifiers: [],
            source: null,
            declaration: {
              type: "VariableDeclaration",
              kind: "const",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name },
                  init: toExpression(value),
                },
              ],
            },
          },
        ],
      },
    },
  };
}

function toExpression(value) {
  if (Array.isArray(value)) {
    return { type: "ArrayExpression", elements: value.map(toExpression) };
  }
  if (typeof value === "object" && value !== null) {
    return {
      type: "ObjectExpression",
      properties: Object.entries(value).map(([key, item]) => ({
        type: "Property",
        kind: "init",
        method: false,
        shorthand: false,
        computed: false,
        key: { type: "Literal", value: key },
        value: toExpression(item),
      })),
    };
  }
  return { type: "Literal", value };
}
