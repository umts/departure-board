import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleDailyRefresh } from "../src/hooks/useDailyRefresh.js";

describe("scheduleDailyRefresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs at 4 am local time", () => {
    const now = new Date(2026, 5, 1, 3, 59, 59);
    vi.setSystemTime(now);
    const reload = vi.fn();

    scheduleDailyRefresh(reload, now);

    vi.advanceTimersByTime(999);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("schedules the next day when it is already 4 am", () => {
    const now = new Date(2026, 5, 1, 4);
    vi.setSystemTime(now);
    const reload = vi.fn();

    scheduleDailyRefresh(reload, now);

    vi.advanceTimersByTime(24 * 60 * 60 * 1000 - 1);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(reload).toHaveBeenCalledOnce();
  });
});
