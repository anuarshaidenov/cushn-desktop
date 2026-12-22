// The View tools over MCP. The repository is covered in
// repositories/views.test.ts; these pin the tools' input, results and `changes`.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { BudgetView, Id } from "@shared/domain";
import { insertBudget, insertView } from "../../repositories/budgets.fixtures";
import { type McpHarness, connectMcp } from "../testing";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await connectMcp();
});

afterEach(async () => {
  await mcp.close();
});

async function ok(name: string, args: Record<string, unknown>) {
  const outcome = await mcp.call(name, args);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data;
}

async function listViews() {
  return ((await ok("list_views", {})) as { views: BudgetView[] }).views;
}

async function createView(args: { title: string; description?: string | null }) {
  return ((await ok("create_view", args)) as { viewId: Id<"budgetViews"> }).viewId;
}

describe("list_views", () => {
  it("lists Views, newest first", async () => {
    insertView(mcp.db, "Home", 1);
    insertView(mcp.db, "Trips", 2);

    expect(await mcp.call("list_views")).toMatchObject({
      ok: true,
      data: { views: [{ title: "Trips", isFavorite: false }, { title: "Home" }] },
    });
  });
});

describe("create_view / update_view / set_view_favorite", () => {
  it("creates, edits and favorites a View", async () => {
    const viewId = await createView({ title: "Trips", description: "Abroad" });
    expect(await listViews()).toMatchObject([
      { id: viewId, title: "Trips", description: "Abroad", isFavorite: false },
    ]);

    expect(await ok("update_view", { viewId, title: "Travel" })).toEqual({ success: true });
    expect(await ok("set_view_favorite", { viewId, isFavorite: true })).toEqual({ success: true });
    expect(await listViews()).toMatchObject([
      { id: viewId, title: "Travel", description: "Abroad", isFavorite: true },
    ]);

    await ok("update_view", { viewId, description: null });
    await ok("set_view_favorite", { viewId, isFavorite: false });
    expect(await listViews()).toMatchObject([
      { id: viewId, title: "Travel", description: null, isFavorite: false },
    ]);

    expect(mcp.changes).toEqual(Array(5).fill(["views"]));
  });

  it("fills a new View with budgets", async () => {
    const budget = insertBudget(mcp.db, { title: "Rome", createdAt: 1 });
    insertBudget(mcp.db, { title: "Groceries", createdAt: 2 });

    const viewId = await createView({ title: "Trips" });
    await ok("set_budget_view", { budgetId: budget.id, viewId });

    expect(await ok("list_budgets", { viewId })).toMatchObject({
      page: [{ title: "Rome", viewId }],
    });
  });

  it("rejects bad input without changing anything", async () => {
    const view = insertView(mcp.db, "Trips");
    const before = await listViews();

    const calls: [string, Record<string, unknown>][] = [
      ["create_view", { title: "" }],
      ["create_view", { title: "  " }],
      ["create_view", { title: "Home", description: "x".repeat(281) }],
      ["update_view", { viewId: view.id }],
      ["update_view", { viewId: view.id, title: "" }],
      ["set_view_favorite", { viewId: view.id }],
    ];
    for (const [name, args] of calls) {
      expect((await mcp.call(name, args)).ok, `${name} ${JSON.stringify(args)}`).toBe(false);
    }

    expect(await listViews()).toEqual(before);
    expect(mcp.changes).toEqual([]);
  });

  it("answers NOT_FOUND for an unknown View", async () => {
    const notFound = { ok: false, error: "NOT_FOUND: View not found" };

    expect(await mcp.call("update_view", { viewId: "missing", title: "Trips" })).toEqual(notFound);
    expect(await mcp.call("set_view_favorite", { viewId: "missing", isFavorite: true })).toEqual(
      notFound,
    );
  });
});
