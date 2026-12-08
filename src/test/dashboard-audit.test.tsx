import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStore } from "@/lib/store";
import { Dashboard } from "@/routes/dashboard";

describe("Audit dashboard access", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    localStorage.clear();
    useStore.getState().reset();
    useStore.getState().login("audit", "Liza Ramos");
  });

  afterEach(() => vi.unstubAllGlobals());

  it("renders dashboard metrics, charts, and stock alerts without redirecting", async () => {
    const rootRoute = createRootRoute({ component: Outlet });
    const dashboardRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/dashboard",
      component: Dashboard,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([dashboardRoute]),
      history: createMemoryHistory({ initialEntries: ["/dashboard"] }),
    });

    render(<RouterProvider router={router} />);

    expect(await screen.findByText("Today's sales")).toBeInTheDocument();
    expect(screen.getByText("Low on stock")).toBeInTheDocument();
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
    expect(screen.getByText("Total products")).toBeInTheDocument();
    expect(screen.getByText("Best-selling products (units)")).toBeInTheDocument();
    expect(screen.getByText("Sales this month")).toBeInTheDocument();
    expect(screen.getByText("Low stock alerts")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Stock" })).toHaveAttribute("href", "/stock");
    fireEvent.click(screen.getByRole("button", { name: /View details/ }));
    const alertStockLinks = screen.getAllByRole("link", { name: "Review stock" });
    expect(alertStockLinks).toHaveLength(2);
    expect(alertStockLinks.every((link) => link.getAttribute("href") === "/stock")).toBe(true);
    expect(screen.queryByRole("link", { name: "Record sale" })).not.toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe("/dashboard"));
  });
});
