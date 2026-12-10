import { expect, test } from "@playwright/test";
import { mockRiotCdn } from "./mock";

test.beforeEach(async ({ page }) => {
  await mockRiotCdn(page);
  page.on("pageerror", (err) => {
    throw err;
  });
});

test("home lists the five modes and the Riot notice @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Joue autrement");
  for (const name of ["Nuzlocke", "Ultimate Bravery", "Gauntlet", "Défis aléatoires", "Roulette entre potes"]) {
    await expect(page.getByRole("heading", { name, level: 3 })).toBeVisible();
  }
  await expect(page.getByText("Riot Games does not endorse or sponsor this project.")).toBeVisible();
  await page.screenshot({ path: `test-results/home-${test.info().project.name}.png`, fullPage: true });
});

test("nuzlocke: a loss kills the champion, undo brings it back, state survives a reload @mobile", async ({ page }) => {
  await page.goto("/nuzlocke");
  await page.getByRole("button", { name: "Commencer la run" }).click();
  await page.getByRole("button", { name: "Tirer un champion" }).click();
  const name = await page.getByRole("heading", { level: 2 }).first().textContent();
  expect(name).toBeTruthy();
  await page.screenshot({ path: `test-results/nuzlocke-draw-${test.info().project.name}.png`, fullPage: true });

  await page.getByRole("button", { name: "Défaite" }).click();
  await expect(page.getByText("172/173")).toBeVisible();
  await page.getByRole("radio", { name: "Cimetière (1)" }).click();
  await expect(page.getByRole("button", { name: new RegExp(name!) })).toBeVisible();

  await page.getByRole("button", { name: "Annuler cette partie" }).click();
  await expect(page.getByText("173/173")).toBeVisible();
  await expect(page.getByRole("heading", { name: name!, level: 2 })).toBeVisible();

  await page.getByRole("button", { name: "Victoire" }).click();
  await page.reload();
  await expect(page.getByText("1 · 0")).toBeVisible();
});

test("nuzlocke: lanes, exclusions and champion sheet", async ({ page }) => {
  await page.goto("/nuzlocke");
  await page.getByRole("button", { name: "Commencer la run" }).click();
  for (const lane of ["Top", "Jungle", "Bot", "Support"]) await page.getByRole("button", { name: lane, exact: true }).click();
  await expect(page.getByText(/en lice/)).toContainText("en lice");

  await page.getByRole("button", { name: /^Ahri,/ }).click();
  const sheet = page.getByRole("dialog", { name: "Ahri" });
  await expect(sheet.getByText("Orbe d'illusion", { exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Exclure de la run" }).click();
  await expect(sheet.getByRole("button", { name: "Remettre dans la run" })).toBeVisible();
  await page.screenshot({ path: "test-results/nuzlocke-sheet.png" });
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await page.getByRole("radio", { name: "Exclus" }).click();
  await expect(page.getByRole("button", { name: /^Ahri, exclu/ })).toBeVisible();

  for (let i = 0; i < 5; i++) {
    await page.getByRole("button", { name: "Tirer un champion" }).click();
    await expect(page.getByRole("heading", { name: "Ahri", level: 2 })).toHaveCount(0);
    await page.getByRole("button", { name: "Victoire" }).click();
  }
});

test("ultimate bravery: full loadout, partial reroll and share link @mobile", async ({ page }) => {
  await page.goto("/ultimate-bravery");
  await page.getByRole("button", { name: "Tirer mon build" }).click();
  const build = page.getByRole("list").filter({ has: page.locator("img") }).first();
  await expect(page.getByRole("heading", { name: "Build, dans l'ordre" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Runes" })).toBeVisible();
  expect(page.url()).toContain("c=");
  await expect(build).toBeVisible();
  await page.screenshot({ path: `test-results/bravery-${test.info().project.name}.png`, fullPage: true });

  const champion = await page.getByRole("heading", { level: 2 }).first().textContent();
  await page.getByRole("button", { name: "Retirer : Runes" }).click();
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(champion!);

  const shared = page.url();
  await page.goto("about:blank");
  await page.goto(shared);
  await expect(page.getByText("Build partagé par un ami")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(champion!);
});

test("gauntlet: only a win moves on", async ({ page }) => {
  await page.goto("/gauntlet");
  await page.getByRole("button", { name: /Lancer le gauntlet/ }).click();
  await expect(page.getByText(/^0 \/ \d+$/)).toBeVisible();
  const first = await page.getByRole("heading", { level: 2 }).first().textContent();
  await page.getByRole("button", { name: "Défaite" }).click();
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(first!);
  await page.getByRole("button", { name: "Victoire" }).click();
  await expect(page.getByText(/^1 \/ \d+$/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 }).first()).not.toHaveText(first!);
  await page.screenshot({ path: "test-results/gauntlet.png", fullPage: true });
});

test("challenges: draw, then fill a bingo line", async ({ page }) => {
  await page.goto("/defis");
  await page.getByRole("button", { name: "Tirer mes défis" }).click();
  const cards = page.getByRole("button", { name: /Clique quand c'est réussi/ });
  await expect(cards).toHaveCount(2);
  await cards.first().click();
  await page.getByRole("button", { name: /enregistrer le score/ }).click();
  await expect(page.getByText("Défis réussis : 1 / 2")).toBeVisible();

  await page.getByRole("radio", { name: "Carte bingo" }).click();
  await page.getByRole("button", { name: "Créer ma carte" }).click();
  const cells = page.locator("ol > li > button[aria-pressed]");
  await expect(cells).toHaveCount(9);
  for (const i of [0, 4, 8]) await cells.nth(i).click();
  await expect(page.getByText("1 bingo !")).toBeVisible();
  await page.screenshot({ path: "test-results/bingo.png", fullPage: true });
});

test("roulette: distinct lanes for the team and a single respin @mobile", async ({ page }) => {
  await page.goto("/roulette");
  await page.getByRole("button", { name: "+ Ajouter un joueur" }).click();
  await page.getByRole("textbox", { name: "Nom du joueur 1" }).fill("Max");
  await page.getByRole("button", { name: "Lancer la roulette" }).click();
  const result = page.getByRole("region", { name: "Résultat" });
  await expect(result.getByRole("listitem")).toHaveCount(3);
  await expect(result.getByText("Max")).toBeVisible();
  const before = await result.getByRole("button", { name: /Voir la fiche/ }).allTextContents();
  await result.getByRole("button", { name: "↻ Autre champion" }).nth(1).click();
  const after = await result.getByRole("button", { name: /Voir la fiche/ }).allTextContents();
  expect(after[0]).toBe(before[0]);
  expect(after[1]).not.toBe(before[1]);
  await page.screenshot({ path: `test-results/roulette-${test.info().project.name}.png`, fullPage: true });
});
