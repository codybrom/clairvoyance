// "Which skill do I need?", as questions whose answers lead to another question
// or to a skill. The quiz on /skills asks them, and llms.txt and the Markdown
// pages list them, so this can't import anything that only runs at build time.

export type Answer = { label: string } & (
  | { next: QuestionId }
  /** The skill to start with, and maybe one to run after it. */
  | { result: string; also?: string }
);

interface Question {
  question: string;
  options: Answer[];
}

export type QuestionId = "start" | "vague" | "structure" | "spread" | "interface" | "clarity" | "process";

export const QUESTIONS: Record<QuestionId, Question> = {
  start: {
    question: "What’s bothering you?",
    options: [
      { label: "Something smells but I can’t pinpoint it", next: "vague" },
      { label: "Every change turns into a scavenger hunt", next: "structure" },
      { label: "This API is painful to use", next: "interface" },
      { label: "The code is hard to read or understand", next: "clarity" },
      { label: "I’m starting fresh or need a second opinion", next: "process" },
    ],
  },
  vague: {
    question: "What does “off” feel like?",
    options: [
      { label: "It works, but I’d hate to maintain it", result: "complexity-recognition", also: "red-flags" },
      { label: "Every small change breaks something unexpected", next: "structure" },
    ],
  },
  structure: {
    question: "What happens when you make a change?",
    options: [
      { label: "I end up editing five files for one feature", next: "spread" },
      { label: "There are layers that just pass data through", result: "abstraction-quality", also: "deep-modules" },
      { label: "I can’t tell which module owns what", result: "module-boundaries" },
    ],
  },
  spread: {
    question: "Why are so many files involved?",
    options: [
      { label: "The same internal details are hardcoded everywhere", result: "information-hiding" },
      { label: "I keep copying the same logic around", result: "code-evolution" },
      { label: "Things that belong together live in different places", result: "module-boundaries" },
    ],
  },
  interface: {
    question: "What makes it painful?",
    options: [
      { label: "Callers need too much boilerplate to use it", result: "pull-complexity-down" },
      { label: "It only works for one specific use case", result: "general-vs-special" },
      { label: "The abstraction isn’t saving me any work", result: "deep-modules" },
    ],
  },
  clarity: {
    question: "What’s confusing?",
    options: [
      { label: "I can’t come up with a good name for this", result: "naming-obviousness", also: "design-it-twice" },
      { label: "The comments are useless or nonexistent", result: "comments-docs" },
      { label: "There are try/catch blocks and error paths everywhere", result: "error-design" },
    ],
  },
  process: {
    question: "What are you trying to do?",
    options: [
      { label: "I don’t know where to begin", result: "diagnose" },
      { label: "I’m designing something from scratch", result: "design-it-twice", also: "comments-docs" },
      { label: "This was hacked together and it shows", result: "strategic-mindset", also: "code-evolution" },
      { label: "I need to review this before it ships", result: "design-review" },
    ],
  },
};
