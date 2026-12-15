import { expect, test } from "vitest";
import { fromJakartaInput, toJakartaInput } from "@/lib/time";

test("waktu form selalu WIB, apa pun zona server", () => {
  expect(fromJakartaInput("2026-12-31T23:59")).toBe("2026-12-31T23:59:00+07:00");
  expect(new Date(fromJakartaInput("2026-12-31T23:59")!).toISOString()).toBe("2026-12-31T16:59:00.000Z");
  expect(toJakartaInput("2026-12-31T16:59:00Z")).toBe("2026-12-31T23:59");
  expect(fromJakartaInput("")).toBeNull();
  expect(toJakartaInput(null)).toBeNull();
});
