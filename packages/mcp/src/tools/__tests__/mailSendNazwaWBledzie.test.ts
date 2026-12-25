/**
 * mAYL_send bez treści listu musi odmówić pod SWOJĄ nazwą.
 *
 * Zmierzone 25.12.2026 na kodzie bramy z produkcji (biblioteka 3.0.3): wywołanie mAYL_send bez body_text i body_html
 * zwracało „mp0st_send requires at least one of body_text or body_html.” — starą nazwę modułu sprzed 27.06, której
 * agent nie ma na liście narzędzi. mAYL_send_as_agent mówił już poprawnie.
 */
import { describe, it, expect } from "vitest";
import { runWithSupabaseEnv } from "../../providers/supabase.js";
import { mailTools } from "../mail.js";
import { mailAliasTools } from "../mail-aliases.js";

const ENV = { url: "http://127.0.0.1:9", anonKey: "anon-test", userJwt: "jwt-test" };
const ctx = { log: () => {} } as any;

describe("mAYL_send: odmowa bez treści", () => {
  for (const [nazwa, lista] of [["mAYL_send", mailTools], ["mp0st_send", mailAliasTools]] as const) {
    it(`${nazwa} mówi „mAYL_send”, nie starą nazwę`, async () => {
      const t = lista.find((x) => x.name === nazwa);
      expect(t, nazwa).toBeTruthy();
      const err = await runWithSupabaseEnv(ENV, () => t!.handler({ to: "probe@example.test", subject: "x" } as any, ctx)).then(() => null, (e: Error) => e);
      expect(err?.message).toBe("mAYL_send requires at least one of body_text or body_html.");
    });
  }
});
