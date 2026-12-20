/* Bella's Questions */
import { http } from "@/api/client";
import { resourcePath, routes } from "@/api/routes";
import { audited } from "../auth/audited";

/**
 * What shoppers asked Bella, kept on the server so the team can see what she
 * couldn't answer (Dashboard › Bella › Questions). Only the question's words
 * and whether she found an answer: no name, no contact, nothing else.
 */

/**
 * Set for the rest of the visit once the server answers that it has no
 * question log yet (404/405), so each question doesn't send another failing
 * request through the Netlify proxy. The next visit asks again.
 */
const NO_LOG_KEY = "belioras:bella-no-log";

function logMissing() {
  try {
    return sessionStorage.getItem(NO_LOG_KEY) === "1";
  } catch {
    return false;
  }
}

/** Never in the shopper's way: a question that can't be logged is simply not kept. */
export function logQuestion(text, answered) {
  const clean = String(text ?? "").trim().slice(0, 200);
  if (!clean || logMissing()) return;
  http.post(resourcePath(routes.assistantQuestions, "customer"), { text: clean, answered: Boolean(answered) }, { realm: "customer" }).catch((err) => {
    if (err?.status !== 404 && err?.status !== 405) return;
    try {
      sessionStorage.setItem(NO_LOG_KEY, "1");
    } catch {
      // storage off: keep trying, harmlessly
    }
  });
}

/** Newest first. A 404 means the server doesn't keep them yet. */
export async function getAssistantQuestions() {
  const items = await http.get(resourcePath(routes.assistantQuestions, "staff"), { realm: "staff" });
  return Array.isArray(items) ? items : [];
}

async function deleteAssistantQuestion$raw(id) {
  return http.del(resourcePath(routes.assistantQuestion, "staff", { id }), { realm: "staff" });
}

export const deleteAssistantQuestion = audited("assistant", () => "Deleted a question asked to Bella", deleteAssistantQuestion$raw);
