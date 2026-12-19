import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
  test.beforeEach(async ({ page }) => {
    // Sign in as admin for navigation tests
    await page.goto("/auth/signin");
    await page.fill('input[name="email"]', "admin@multnomah.gov");
    await page.fill('input[name="password"]', "Demo2025!Admin");
    await page.click('button[type="submit"]');
    await page.waitForURL("/dashboard");
  });

  test("should display admin navigation menu", async ({ page }) => {
    const nav = page.locator("nav").first();

    // Logo links to the dashboard
    await expect(
      nav.locator('a[href="/dashboard"] img[alt="Multnomah County"]')
    ).toBeVisible();

    // Admins get the Admin and Public Data menus, but no My Work menu
    await expect(
      nav.getByRole("button", { name: "Admin", exact: true })
    ).toBeVisible();
    await expect(nav.locator('button:has-text("Public Data")')).toBeVisible();
    await expect(nav.locator('button:has-text("My Work")')).toHaveCount(0);

    // Admin menu lists the admin pages
    await nav.getByRole("button", { name: "Admin", exact: true }).click();
    await expect(
      nav.locator('a:has-text("Review Registrations")')
    ).toBeVisible();
    await expect(
      nav.locator('a:has-text("Compliance Dashboard")')
    ).toBeVisible();
    await expect(nav.locator('a:has-text("Violations & Fines")')).toBeVisible();
    await expect(nav.locator('a:has-text("User Management")')).toBeVisible();

    // Public Data menu lists the search page
    await nav.locator('button:has-text("Public Data")').click();
    await expect(nav.locator('a:has-text("Search Registry")')).toBeVisible();
  });

  test("should show user dropdown menu", async ({ page }) => {
    // Click user menu button
    await page.click('button:has-text("County Administrator")');

    // Check dropdown items (within the dropdown menu div)
    const dropdown = page.locator("div.absolute.right-0").first();
    await expect(dropdown.locator("text=admin@multnomah.gov")).toBeVisible();
    await expect(dropdown.locator('a:has-text("Dashboard")')).toBeVisible();
    await expect(
      dropdown.locator('a:has-text("Profile Settings")')
    ).toBeVisible();
    await expect(dropdown.locator('button:has-text("Sign Out")')).toBeVisible();
  });

  test("should navigate to compliance page", async ({ page }) => {
    await page.click('a:has-text("Compliance")');
    await page.waitForURL("/admin/compliance");
    await expect(page).toHaveURL("/admin/compliance");
    await expect(page.locator("h1")).toContainText("Compliance Dashboard");
  });

  test("should navigate to violations page", async ({ page }) => {
    await page.click('a:has-text("Violations")');
    await page.waitForURL("/admin/violations");
    await expect(page).toHaveURL("/admin/violations");
  });

  test("should navigate to search page", async ({ page }) => {
    await page.click('a:has-text("Search")');
    await page.waitForURL("/search");
    await expect(page).toHaveURL("/search");
    await expect(page.locator("h1")).toContainText("Search Lobbyist Registry");
  });

  test("should highlight active navigation item", async ({ page }) => {
    await page.goto("/admin/compliance");

    // The current page is highlighted in the Admin menu
    const nav = page.locator("nav").first();
    await nav.getByRole("button", { name: "Admin", exact: true }).click();
    await expect(nav.locator('a:has-text("Compliance Dashboard")')).toHaveClass(
      /bg-primary\/10/
    );
    await expect(
      nav.locator('a:has-text("Violations & Fines")')
    ).not.toHaveClass(/bg-primary\/10/);
  });

  test("should sign out successfully", async ({ page }) => {
    // Open user dropdown
    await page.click('button:has-text("County Administrator")');

    // Click sign out
    await page.click('button:has-text("Sign Out")');

    // Should redirect to home or sign in
    await page.waitForURL(/\/(auth\/signin)?/);
  });
});

test.describe("Lobbyist Navigation", () => {
  test.beforeEach(async ({ page }) => {
    // Sign in as lobbyist
    await page.goto("/auth/signin");
    await page.fill('input[name="email"]', "john.doe@lobbying.com");
    await page.fill('input[name="password"]', "lobbyist123");
    await page.click('button[type="submit"]');
    await page.waitForURL("/dashboard");
  });

  test("should display lobbyist navigation menu", async ({ page }) => {
    const nav = page.locator("nav").first();

    // Logo links to the dashboard
    await expect(
      nav.locator('a[href="/dashboard"] img[alt="Multnomah County"]')
    ).toBeVisible();

    // Lobbyists get My Work and Public Data, but no Admin menu
    await expect(nav.locator('button:has-text("Public Data")')).toBeVisible();
    await expect(
      nav.getByRole("button", { name: "Admin", exact: true })
    ).toHaveCount(0);

    // My Work lists the lobbyist's own pages
    await nav.locator('button:has-text("My Work")').click();
    await expect(nav.locator('a:has-text("My Reports")')).toBeVisible();
    await expect(nav.locator('a:has-text("My Violations")')).toBeVisible();
  });

  test("should hide hour tracking while its feature flag is off", async ({
    page,
  }) => {
    // HOUR_TRACKING is false in lib/feature-flags.ts, so the dashboard
    // has no Hour Tracking link and the page returns 404.
    await expect(page.locator('a[href="/hours"]')).toHaveCount(0);
    const response = await page.goto("/hours");
    expect(response?.status()).toBe(404);
  });

  test("should highlight active My Work navigation item", async ({ page }) => {
    await page.goto("/reports/lobbyist");

    const nav = page.locator("nav").first();
    await nav.locator('button:has-text("My Work")').click();
    await expect(nav.locator('a:has-text("My Reports")')).toHaveClass(
      /bg-primary\/10/
    );
  });
});

test.describe("Public Navigation", () => {
  test("should display public navigation on exemption checker", async ({
    page,
  }) => {
    await page.goto("/exemption-checker");

    // Check public nav (use nav context to avoid matching page content)
    const nav = page.locator("nav").first();
    await expect(
      nav.locator('a[href="/"] img[alt="Multnomah County"]')
    ).toBeVisible();
    await expect(nav.locator('a:has-text("Sign In")')).toBeVisible();

    // Public Data menu lists the public pages
    await nav.locator('button:has-text("Public Data")').click();
    await expect(nav.locator('a:has-text("Search Registry")')).toBeVisible();
  });

  test("should display public navigation on search page", async ({ page }) => {
    await page.goto("/search");

    // Check public nav (use nav context to avoid matching page content)
    const nav = page.locator("nav").first();
    await expect(
      nav.locator('a[href="/"] img[alt="Multnomah County"]')
    ).toBeVisible();
    await expect(nav.locator('a:has-text("Sign In")')).toBeVisible();

    // Public Data menu lists the public pages
    await nav.locator('button:has-text("Public Data")').click();
    await expect(nav.locator('a:has-text("Search Registry")')).toBeVisible();
  });
});
