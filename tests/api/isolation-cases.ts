import { form, file, loaded, newBox } from "./box";
import { pdf, type Person, upload } from "./helpers";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown | (() => unknown) }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/boxes/[id]": { make: async (p) => `/api/boxes/${(await p.ok("POST", "/api/boxes", newBox({ note: "SECRET-A" }))).box.id}`, change: { note: "stolen" } },
  "/api/boxes/[id]/logs": { make: async (p) => `/api/boxes/${(await loaded(p)).id}/logs`, change: form(file(20), { save: "1" }) },
  "/api/boxes/[id]/papers": { make: async (p) => `/api/boxes/${(await loaded(p)).id}/papers` },
  "/api/boxes/[id]/hours": { make: async (p) => `/api/boxes/${(await loaded(p)).id}/hours` },
  "/api/logs/[id]": { make: async (p) => `/api/logs/${(await loaded(p)).log}`, change: { corrected: true } },
  "/api/papers/[id]": { make: async (p) => `/api/papers/${(await p.ok("POST", `/api/boxes/${(await loaded(p)).id}/papers`)).paper.id}` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/contact", "/api/health", "/api/sample", "/api/billing/webhook"];
