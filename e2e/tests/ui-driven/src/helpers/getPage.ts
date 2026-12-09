import type { Browser, Page } from "@playwright/test";

import { createAuthenticatedSession } from "./globalHelpers.js";

export async function getAdminPage({
  browser,
  userId,
}: {
  browser: Browser;
  userId: number;
}): Promise<Page> {
  const page = await createAuthenticatedSession({ browser, userId });
  await page.goto("/");
  await page.waitForResponse((response) => {
    return response.url().includes("/graphql");
  });
  return page;
}

export async function getFlowsPage({
  browser,
  userId,
  teamName,
}: {
  browser: Browser;
  userId: number;
  teamName: string;
}): Promise<Page> {
  const page = await getAdminPage({ browser, userId });
  await page.locator("h3", { hasText: teamName }).click();
  await page.getByRole("link", { name: "Flows", exact: true }).click();
  return page;
}
