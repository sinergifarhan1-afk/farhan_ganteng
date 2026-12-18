import { describe, expect, it, vi } from "vitest";
import { withTimeout, DbTimeoutError } from "@/lib/db/timeout";

describe("withTimeout", () => {
  it("mengembalikan hasil bila selesai sebelum batas waktu", async () => {
    await expect(withTimeout(Promise.resolve(7), 50, () => {})).resolves.toBe(7);
  });

  it("gagal dengan DbTimeoutError dan memanggil onTimeout bila query macet", async () => {
    const onTimeout = vi.fn();
    const stuck = new Promise<never>(() => {});
    await expect(withTimeout(stuck, 20, onTimeout)).rejects.toBeInstanceOf(DbTimeoutError);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it("meneruskan error asli tanpa memanggil onTimeout", async () => {
    const onTimeout = vi.fn();
    await expect(withTimeout(Promise.reject(new Error("x")), 50, onTimeout)).rejects.toThrow("x");
    expect(onTimeout).not.toHaveBeenCalled();
  });
});
