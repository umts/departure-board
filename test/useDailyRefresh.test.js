import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleDailyRefresh } from "../src/hooks/useDailyRefresh.js";

describe("scheduleDailyRefresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("schedules a randomized local time between 2 and 4 am", () => {
    const now = new Date(2026, 5, 1, 1);
    vi.setSystemTime(now);
    const reload = vi.fn();

    scheduleDailyRefresh(reload, now, () => 0.5);

    vi.advanceTimersByTime(2 * 60 * 60 * 1000 - 1);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("keeps the randomized time before 4 am", () => {
    const now = new Date(2026, 5, 1, 1);
    vi.setSystemTime(now);
    const reload = vi.fn();

    scheduleDailyRefresh(reload, now, () => 1 - Number.EPSILON);

    vi.advanceTimersByTime(2 * 60 * 60 * 1000 + 59 * 60 * 1000 + 58 * 1000);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("schedules the next day when the randomized time has already passed", () => {
    const now = new Date(2026, 5, 1, 3, 30);
    vi.setSystemTime(now);
    const reload = vi.fn();

    scheduleDailyRefresh(reload, now, () => 0.25);

    vi.advanceTimersByTime(23 * 60 * 60 * 1000 - 1);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(reload).toHaveBeenCalledOnce();
  });
});
