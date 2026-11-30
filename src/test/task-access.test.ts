import { beforeEach, describe, expect, it, vi } from "vitest";
import { isRedirect } from "@tanstack/react-router";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  order: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { getUser: mocks.getUser }, from: mocks.from }),
}));

import { requireTaskUser, tasksOptions } from "@/lib/supabase";

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://tasknest-test.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "test-public-key");
  vi.clearAllMocks();
});

describe("TaskNest access", () => {
  it("redirects a signed-out visitor from protected tasks to /login", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    try {
      await requireTaskUser();
      expect.fail("Signed-out users must not reach tasks");
    } catch (error) {
      expect(isRedirect(error)).toBe(true);
      expect(error).toMatchObject({ options: { to: "/login" } });
    }
  });

  it("returns a validated user for task access", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "owner-123" } }, error: null });
    expect(await requireTaskUser()).toEqual({ id: "owner-123" });
    expect(mocks.getUser).toHaveBeenCalledOnce();
  });

  it("reads only the current user's rows from tasks", async () => {
    mocks.from.mockReturnValue({ select: mocks.select });
    mocks.select.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ order: mocks.order });
    mocks.order.mockResolvedValue({
      data: [
        {
          id: "task-1",
          user_id: "owner-123",
          title: "Read a book",
          done: false,
          created_at: "2026-11-30T05:00:00Z",
        },
      ],
      error: null,
    });
    const options = tasksOptions("owner-123");
    // QueryClient supplies the real query-function context.
    const { QueryClient } = await import("@tanstack/react-query");
    const rows = await new QueryClient().fetchQuery(options);
    expect(mocks.from).toHaveBeenCalledWith("tasks");
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "owner-123");
    expect(rows[0]?.title).toBe("Read a book");
  });
});
