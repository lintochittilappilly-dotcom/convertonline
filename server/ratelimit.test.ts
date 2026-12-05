import { describe, expect, test } from "bun:test";
import { createLimiter } from "./ratelimit";

/** A clock the test moves by hand, so windows are deterministic. */
function clock(start = 1_000) {
  let at = start;
  return {
    now: () => at,
    advance: (ms: number) => {
      at += ms;
    },
  };
}

describe("createLimiter", () => {
  test("allows requests up to the limit, then refuses with a retry hint", () => {
    const { now } = clock();
    const limiter = createLimiter(3, 60_000, now);

    expect(limiter.take("1.2.3.4")).toEqual({ ok: true });
    expect(limiter.take("1.2.3.4")).toEqual({ ok: true });
    expect(limiter.take("1.2.3.4")).toEqual({ ok: true });
    expect(limiter.take("1.2.3.4")).toEqual({ ok: false, retryAfter: 60 });
  });

  test("counts each address separately", () => {
    const { now } = clock();
    const limiter = createLimiter(1, 60_000, now);

    expect(limiter.take("10.0.0.1")).toEqual({ ok: true });
    expect(limiter.take("10.0.0.1").ok).toBe(false);
    expect(limiter.take("10.0.0.2")).toEqual({ ok: true });
  });

  test("starts a fresh window once the old one expires", () => {
    const { now, advance } = clock();
    const limiter = createLimiter(2, 60_000, now);

    limiter.take("a");
    limiter.take("a");
    expect(limiter.take("a").ok).toBe(false);

    advance(60_000);
    expect(limiter.take("a")).toEqual({ ok: true });
  });

  test("retryAfter shrinks as the window runs out", () => {
    const { now, advance } = clock();
    const limiter = createLimiter(1, 60_000, now);

    limiter.take("a");
    advance(45_000);
    expect(limiter.take("a")).toEqual({ ok: false, retryAfter: 15 });
  });

  test("a limit of zero disables the check", () => {
    const { now } = clock();
    const limiter = createLimiter(0, 60_000, now);

    for (let i = 0; i < 50; i += 1) expect(limiter.take("a")).toEqual({ ok: true });
  });

  test("prune leaves a fresh window behind", () => {
    const { now, advance } = clock();
    const limiter = createLimiter(2, 60_000, now);

    limiter.take("a");
    limiter.take("a");
    expect(limiter.take("a").ok).toBe(false);

    advance(60_001);
    limiter.prune();
    expect(limiter.take("a")).toEqual({ ok: true });
  });
});
