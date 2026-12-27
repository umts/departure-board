import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshPage, scheduleDailyRefresh } from "../src/hooks/useDailyRefresh.js";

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

describe("refreshPage", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("cache-busts the page and navigates only after a valid page check", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1));
    const fetchPage = vi.fn().mockResolvedValue({
      ok: true,
      text: vi.fn().mockResolvedValue('<div id="root"></div>'),
    });
    const navigate = vi.fn();
    const reportFailure = vi.fn();

    await expect(
      refreshPage(fetchPage, navigate, "https://example.test/?stopIds=1", reportFailure),
    ).resolves.toBe(true);

    const [url, options] = fetchPage.mock.calls[0];
    expect(new URL(url).searchParams.get("stopIds")).toBe("1");
    expect(new URL(url).searchParams.get("_refresh")).toBe(Date.now().toString());
    expect(options).toEqual({ cache: "reload" });
    expect(navigate).toHaveBeenCalledWith(url);
    expect(reportFailure).not.toHaveBeenCalled();
  });

  it("keeps the current page when the page check fails", async () => {
    const fetchPage = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    const navigate = vi.fn();
    const reportFailure = vi.fn();

    await expect(
      refreshPage(fetchPage, navigate, "https://example.test/", reportFailure),
    ).resolves.toBe(false);

    expect(navigate).not.toHaveBeenCalled();
    expect(reportFailure).toHaveBeenCalledOnce();
  });

  it("keeps the current page when the page check response is not the board", async () => {
    const fetchPage = vi.fn().mockResolvedValue({
      ok: true,
      text: vi.fn().mockResolvedValue("<html>Maintenance</html>"),
    });
    const navigate = vi.fn();
    const reportFailure = vi.fn();

    await expect(
      refreshPage(fetchPage, navigate, "https://example.test/", reportFailure),
    ).resolves.toBe(false);

    expect(navigate).not.toHaveBeenCalled();
    expect(reportFailure).toHaveBeenCalledOnce();
  });

  it("keeps the current page when the page check request rejects", async () => {
    const fetchPage = vi.fn().mockRejectedValue(new Error("network unavailable"));
    const navigate = vi.fn();
    const reportFailure = vi.fn();

    await expect(
      refreshPage(fetchPage, navigate, "https://example.test/", reportFailure),
    ).resolves.toBe(false);

    expect(navigate).not.toHaveBeenCalled();
    expect(reportFailure).toHaveBeenCalledOnce();
  });
});
