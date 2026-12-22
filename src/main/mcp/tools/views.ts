import { z } from "zod";
import { MAX_BUDGET_VIEW_DESCRIPTION_LENGTH, MAX_FAVORITE_BUDGET_VIEWS } from "@shared/constants";
import { id } from "../../ipc/schemas";
import * as views from "../../repositories/views";
import { defineTool } from "../tool";

const listViews = defineTool({
  kind: "read",
  name: "list_views",
  description:
    "Lists every View, newest first: { views }, each with id, title, description, isFavorite " +
    "(shown in the app's sidebar) and createdAt. A View is a user-made folder of budgets; a " +
    "budget is in zero or one (its viewId). list_budgets takes a viewId to list one View's " +
    "budgets; set_budget_view moves a budget.",
  input: z.object({}),
  run: ({ db }) => views.list(db),
});

const createView = defineTool({
  kind: "write",
  name: "create_view",
  description:
    "Creates an empty View. Returns { viewId }; fill it with set_budget_view, or with " +
    "create_budget's viewId. Agents cannot delete Views, so check list_views for an existing " +
    "one first; the user can delete one in the app.",
  input: z.object({
    title: z.string().min(1).describe("The View's title."),
    description: z
      .string()
      .nullish()
      .describe(`What it's for, at most ${MAX_BUDGET_VIEW_DESCRIPTION_LENGTH} characters.`),
  }),
  idempotent: false,
  changes: ["views"],
  run: ({ db }, args) => ({ viewId: views.create(db, args) }),
});

const updateView = defineTool({
  kind: "write",
  name: "update_view",
  description:
    "Changes a View's title, description or both; an omitted field stays. Returns " +
    "{ success: true }. Undo by calling it again with the previous values from list_views.",
  input: z.object({
    viewId: id("budgetViews").describe("The View to change."),
    title: z.string().min(1).optional().describe("The new title."),
    description: z
      .string()
      .nullish()
      .describe(
        `The new description, at most ${MAX_BUDGET_VIEW_DESCRIPTION_LENGTH} characters; null clears it.`,
      ),
  }),
  idempotent: true,
  changes: ["views"],
  run: ({ db }, args) => {
    views.update(db, args);
    return { success: true };
  },
});

const setViewFavorite = defineTool({
  kind: "write",
  name: "set_view_favorite",
  description:
    "Adds a View to the favorites in the app's sidebar, or takes it out. At most " +
    `${MAX_FAVORITE_BUDGET_VIEWS} Views can be favorites. Returns { success: true }. Undo by ` +
    "setting the previous isFavorite from list_views.",
  input: z.object({
    viewId: id("budgetViews").describe("The View to change."),
    isFavorite: z.boolean().describe("true to show it in the sidebar, false to take it out."),
  }),
  idempotent: true,
  changes: ["views"],
  run: ({ db }, args) => {
    views.setFavorite(db, args);
    return { success: true };
  },
});

export const viewTools = [listViews, createView, updateView, setViewFavorite];
