/**
 * scripts/generate-curriculum.js
 *
 * usage (bash / zsh / Git Bash):
 *   GEMINI_API_KEY=xxx node scripts/generate-curriculum.js course.docx [--force]
 * usage (PowerShell):
 *   $env:GEMINI_API_KEY="xxx"
 *   node scripts/generate-curriculum.js course.docx [--force]
 *
 * install:
 *   npm i @google/genai zod mammoth
 *
 * flow:
 *   1. read the doc (.docx via mammoth, anything else as plain text)
 *   2. plan call  -> ask gemini where each unit starts, slice the text locally
 *   3. unit calls -> one call per unit, schema-constrained, validated with zod, retried with feedback
 *   4. finalize   -> strip the "type" envelope, assign ids, compute count, write unit_N.json
 *   5. rebuild curriculum.json (index) from whatever unit files exist
 *
 * needs ESM: "type": "module" in package.json (a vite project already has it),
 * or rename this file to .mjs
 */

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";

/** @typedef {import("../src/data/types/curriculum").Unit} Unit */
/** @typedef {import("../src/data/types/sectionsTypes").Section} Section */

/* ------------------------------ config ------------------------------ */

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite";
const DATA_DIR = path.resolve("src/data");
const UNITS_DIR = path.join(DATA_DIR, "units");
const INDEX_FILE = path.join(DATA_DIR, "curriculum.json");
const LEVEL = "A1-A2";
const LESSONS_PER_UNIT = 4; // the source table has 4 rows (lessons) per unit
const PROJECT_LESSON = 4; // 1-based: the lesson that holds the project section
const MIN_GAP_MS = 4500; // ~13 requests/min, under the 15 RPM cap
const MAX_TRIES = 15;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/* ------------------- generation schemas (what gemini fills) -------------------
 * Flat objects with a "type" discriminator, because your real types have none.
 * The discriminator is stripped in finalize(). Ids / count are NOT here on purpose:
 * the script owns anything derivable. Fields that are optional in your types are
 * required here, so the model always fills them.
 */

const grammar = z.object({
  type: z.literal("grammar"),
  title: z.string(),
  instruction: z.string().describe("One short sentence telling the learner what to do"),
  description: z.string().describe("Plain-English explanation of the rule, A1-A2 vocabulary, no markdown"),
  structure: z.string().describe("The main pattern, e.g. 'Subject + am/is/are + noun'"),
  examples: z.array(z.string()).min(2).describe("Example sentences for the main structure"),
  other_structure: z
    .array(
      z.object({
        structure: z.string(),
        examples: z.string().describe("Exactly ONE example sentence"),
      }),
    )
    .describe("Secondary patterns (negative, question...). Empty array if none."),
});

const vocabulary = z.object({
  type: z.literal("vocabulary"),
  title: z.string(),
  instruction: z.string(),
  description: z.string(),
  words: z
    .array(
      z.object({
        en: z.string(),
        vi: z.string().describe("Vietnamese translation of the word"),
        meaning_en: z.string().describe("Simple English definition, A1-A2 level"),
        meaning_vn: z.string().describe("Vietnamese explanation of the meaning"),
      }),
    )
    .min(1),
});

const reading = z.object({
  type: z.literal("reading"),
  title: z.string(),
  instruction: z.string(),
  author: z.string().describe("Author if the source gives one, otherwise 'Original'. Never invent a real author."),
  paragraphs: z.array(z.string()).min(1),
});

const listening = z.object({
  type: z.literal("listening"),
  title: z.string(),
  instruction: z.string(),
  passage: z.string().describe(
    "Short, spoken-style A1-A2 script. Prefer narration over dialogue. If a brief conversation is necessary, put each speaker turn on a separate line and insert a standalone pause marker between turns, such as [1 second pause]. Use markers from [0.5 second pause] to [3 second pause]. These markers control audio timing and must not be spoken.",
  ),
  speed: z.number().min(0.3).max(0.6).describe("Playback speed, 1 = normal. Use 0.3-0.6 for A1-A2."),
  gender: z.enum(["male", "female"]),
});

const mcq = z.object({
  questionType: z.literal("mcq"),
  question: z.string(),
  vn: z.string().describe("Vietnamese translation of the question"),
  choices: z.array(z.string()).length(4),
});

const shortAnswer = z.object({
  questionType: z.literal("short-answer"),
  question: z.string(),
  vn: z.string().describe("Vietnamese translation of the question"),
});

const paragraph = z.object({
  questionType: z.literal("paragraph"),
  question: z.string(),
  vn: z.string().describe("Vietnamese translation of the question"),
});

const questions = z.object({
  type: z.literal("questions"),
  title: z.string(),
  questions: z.array(z.discriminatedUnion("questionType", [mcq, shortAnswer, paragraph])).min(1),
});

const project = z.object({
  type: z.literal("project"),
  title: z.string(),
  instruction: z.string().describe("One short sentence introducing the project"),
  planning: z
    .object({
      goal: z.string().describe("What the learner prepares, from the source's Planning line"),
      steps: z.array(z.string()).min(2).max(5).describe("Short A1-A2 steps for preparing"),
    })
    .nullable()
    .describe("null if the source has no Planning line for this unit"),
  presentation: z.object({
    goal: z.string().describe("What the learner makes or presents, from the source's Project line"),
    tips: z.array(z.string()).min(1).max(4).describe("Short tips or sentence starters for the project"),
  }),
  vn: z.string().describe("Vietnamese translation of the project instruction"),
});

const section = z.discriminatedUnion("type", [grammar, vocabulary, reading, listening, questions, project]);

const unitGenSchema = z
  .object({
    lessons: z.array(z.object({ page: z.array(section).min(1) })).length(LESSONS_PER_UNIT),
  })
  .superRefine((u, ctx) => {
    u.lessons.forEach((l, i) => {
      const n = l.page.filter((s) => s.type === "project").length;
      if (i === PROJECT_LESSON - 1 && n !== 1) {
        ctx.addIssue({ code: "custom", message: `Lesson ${PROJECT_LESSON} must contain exactly one project section` });
      }
      if (i !== PROJECT_LESSON - 1 && n > 0) {
        ctx.addIssue({ code: "custom", message: `Only lesson ${PROJECT_LESSON} may contain a project section` });
      }
    });
  });

const planSchema = z.object({
  units: z
    .array(
      z.object({
        name: z.string().describe("Unit title as written in the document"),
        startsWith: z
          .string()
          .describe("The first 6-12 words of this unit's heading / first line, copied EXACTLY, character for character"),
      }),
    )
    .min(1),
});

/* ------------------------------ gemini plumbing ------------------------------ */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let lastCall = 0;
async function throttle() {
  const wait = lastCall + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();
}

/** zod -> json schema, cleaned up for gemini (no $schema / additionalProperties, oneOf -> anyOf) */
function toGeminiSchema(schema) {
  const clean = (node) => {
    if (Array.isArray(node)) return node.map(clean);
    if (node && typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node)
          .filter(([k]) => k !== "$schema" && k !== "additionalProperties")
          .map(([k, v]) => [k === "oneOf" ? "anyOf" : k, clean(v)]),
      );
    }
    return node;
  };
  return clean(z.toJSONSchema(schema, { target: "draft-7" }));
}

/** one structured call: throttled, validated, retried with the validation errors fed back */
async function generate(schema, prompt, label) {
  const jsonSchema = toGeminiSchema(schema);
  let feedback = "";

  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    await throttle();

    let raw;
    try {
      const res = await ai.models.generateContent({
        model: MODEL,
        contents: prompt + feedback,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          temperature: 0.4,
        },
      });
      raw = res.text ?? "";
    } catch (err) {
      console.warn(`[${label}] API error (try ${attempt}/${MAX_TRIES}): ${err.message}`);
      await sleep(10_000 * attempt); // crude backoff for 429s / hiccups
      continue;
    }

    try {
      const parsed = schema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
      console.warn(`[${label}] invalid output (try ${attempt}/${MAX_TRIES})`);
      feedback = `\n\nYour previous answer failed validation:\n${z.prettifyError(parsed.error)}\nReturn a corrected full answer.`;
    } catch {
      console.warn(`[${label}] not valid JSON (try ${attempt}/${MAX_TRIES})`);
      feedback = "\n\nYour previous answer was not valid JSON. Return only the JSON object.";
    }
  }
  throw new Error(`[${label}] failed after ${MAX_TRIES} tries`);
}

/* ------------------------------ input + planning ------------------------------ */

async function readInput(file) {
  if (file.toLowerCase().endsWith(".docx")) {
    return (await mammoth.extractRawText({ path: file })).value;
  }
  return fs.readFile(file, "utf8");
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function findStart(text, snippet, from) {
  const words = snippet.trim().split(/\s+/);
  const rest = text.slice(from);
  for (let n = words.length; n >= 1; n--) {
    const re = new RegExp(words.slice(0, n).map(escapeRe).join("\\s+") + "\\b", "i");
    const m = re.exec(rest);
    if (m) return from + m.index;
  }
  return -1;
}

async function planUnits(text) {
  const plan = await generate(
    planSchema,
    `Split the document below into course units, in order of appearance.
For each unit give its title and the exact opening words so it can be located with a plain string search.

DOCUMENT:
${text}`,
    "plan",
  );

  let from = 0;
  const starts = plan.units.map((u) => {
    const i = findStart(text, u.startsWith, from);
    if (i === -1) throw new Error(`couldn't locate unit start in the document: "${u.startsWith}"`);
    from = i + 1;
    return i;
  });

  return plan.units.map((u, k) => ({
    name: u.name,
    text: text.slice(starts[k], starts[k + 1] ?? text.length),
  }));
}

/* ------------------------------ unit generation ------------------------------ */

const unitPrompt = (name, text) => `You are writing one unit of an English course for Vietnamese learners at CEFR level ${LEVEL}.
Convert the source material into the requested JSON structure.

Rules:
- The source table has one row per lesson, so every unit has exactly ${LESSONS_PER_UNIT} lessons, in the order of the rows.
- Each lesson's "page" is an ordered list of sections that covers what its source row lists.
- Lesson ${PROJECT_LESSON} contains exactly one "project" section built from the source's Project line.
  If the source also has a Planning line, fill "planning" from it; otherwise set "planning" to null.
  Add any other sections the source lists in that row (e.g. a vocabulary section). No other lesson has a project section.
- There is no speaking section type: for "Speaking" or "Listening and Speaking", use a listening section
  followed by a questions section with short-answer or paragraph speaking prompts.
  Do the same for "Writing" (a questions section with paragraph prompts).
- Immediately after every reading, listening, grammar, or vocabulary section, add a questions section
  with 3-5 practice questions based only on that section's content. Use a mix of multiple-choice and
  short-answer questions, and include a Vietnamese translation for each question.
- Base all teaching content on the source. You may write new example sentences, passages and exercises, but never contradict the source.
- Keep every English text at ${LEVEL} level. Listening passages must be short and spoken-style.
- Fill every field, including the Vietnamese ones (vi, vn, meaning_vn).
- Plain text only. No markdown.
- Avoid conversations in listening parts unless the source calls for one. When a brief conversation is appropriate, put each speaker turn on a separate line and insert a standalone [1 second pause] marker between turns. Use only [N second pause] markers with N from 0.5 to 3; these are audio timing controls, not words to read aloud.

UNIT: ${name}

SOURCE:
${text}`;

/**
 * strip the type envelope, assign ids by type-count, compute count
 * @returns {Unit}
 */
function finalize(n, name, gen) {
  const counts = {};
  const nextId = (key) => `${key}_${(counts[key] = (counts[key] ?? 0) + 1)}`;

  /** @returns {Section} */
  const toSection = (s) => {
    switch (s.type) {
      case "grammar": {
        const { type, other_structure, ...rest } = s;
        return other_structure.length ? { ...rest, other_structure } : rest;
      }
      case "vocabulary": {
        const { type, ...rest } = s;
        return rest;
      }
      case "reading": {
        const { type, ...rest } = s;
        return { ...rest, id: nextId("reading") };
      }
      case "listening": {
        const { type, ...rest } = s;
        return { ...rest, id: nextId("listening") };
      }
      case "questions": {
        const { type, questions, ...rest } = s;
        return { ...rest, questions: questions.map((q) => ({ ...q, id: nextId(q.questionType) })) };
      }
      case "project": {
        const { type, planning, ...rest } = s;
        return { ...rest, ...(planning ? { planning } : {}), id: nextId("project") };
      }
    }
  };

  const lessons = gen.lessons.map((l, i) => ({
    id: `lesson_${i + 1}`,
    page: l.page.map(toSection),
  }));

  return { id: `unit_${n}`, name, count: lessons.length, lessons };
}

/* ------------------------------ index ------------------------------ */

async function rebuildIndex() {
  const num = (f) => Number(f.match(/\d+/)[0]);
  const files = (await fs.readdir(UNITS_DIR))
    .filter((f) => /^unit_\d+\.json$/.test(f))
    .sort((a, b) => num(a) - num(b));

  const index = [];
  for (const f of files) {
    const u = JSON.parse(await fs.readFile(path.join(UNITS_DIR, f), "utf8"));
    index.push({ id: u.id, name: u.name, count: u.count });
  }
  await fs.writeFile(INDEX_FILE, JSON.stringify(index, null, 2) + "\n");
  console.log(`curriculum.json rebuilt (${index.length} units)`);
}

/* ------------------------------ main ------------------------------ */

async function main() {
  const [input] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const force = process.argv.includes("--force");
  if (!input) throw new Error("usage: node generate-curriculum.js <document.docx|txt|md> [--force]");
  if (!process.env.GEMINI_API_KEY) throw new Error("set GEMINI_API_KEY");

  await fs.mkdir(UNITS_DIR, { recursive: true });

  const text = await readInput(input);
  console.log(`read ${text.length} chars, planning units...`);
  const units = await planUnits(text);
  console.log(`found ${units.length} units`);

  for (const [i, u] of units.entries()) {
    const n = i + 1;
    const file = path.join(UNITS_DIR, `unit_${n}.json`);

    if (!force && (await fs.access(file).then(() => true, () => false))) {
      console.log(`unit_${n} exists, skipping (use --force to regenerate)`);
      continue;
    }

    console.log(`generating unit_${n}: ${u.name}`);
    const gen = await generate(unitGenSchema, unitPrompt(u.name, u.text), `unit_${n}`);
    const unit = finalize(n, u.name, gen);
    await fs.writeFile(file, JSON.stringify(unit, null, 2) + "\n");
    console.log(`  wrote unit_${n}.json (${unit.count} lessons)`);
  }

  await rebuildIndex();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
