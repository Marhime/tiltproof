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

test("nuzlocke: starter, capture with the wheel, death, undo and reload @mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/nuzlocke");
  await page.getByRole("button", { name: "Choisir mon starter" }).click();

  const offers = page.getByRole("region", { name: "Choix du starter" }).getByRole("listitem");
  await expect(offers).toHaveCount(3);
  await page.screenshot({ path: `test-results/nuzlocke-starter-${test.info().project.name}.png`, fullPage: true });
  await offers.first().getByRole("button").click();
  await page.getByRole("textbox", { name: "Surnom" }).fill("Mignon");
  await page.getByRole("button", { name: "Commencer la run" }).click();

  const panel = page.getByRole("region", { name: "Prochaine partie" });
  await expect(panel.getByText("Round de capture")).toBeVisible();
  await expect(panel.getByText("Placement 1 / 5")).toBeVisible();
  await panel.getByRole("button", { name: "Victoire" }).click();

  const capture = page.getByRole("dialog", { name: "Round de capture" });
  for (const name of ["Ahri", "Vayne"]) {
    await capture.getByRole("searchbox", { name: "Chercher un champion adverse" }).fill(name);
    await capture.getByRole("list", { name: "Résultats" }).getByRole("button", { name: new RegExp(name) }).first().click();
  }
  await capture.getByRole("button", { name: "Un kill de plus sur Ahri" }).click();
  await expect(capture.getByRole("list", { name: "Chances de capture" })).toBeVisible();
  await page.screenshot({ path: `test-results/nuzlocke-kills-${test.info().project.name}.png` });
  await capture.getByRole("button", { name: "Lancer la roue" }).click();
  await expect(capture.getByText("Capturé !")).toBeVisible({ timeout: 10_000 });
  await capture.getByRole("button", { name: "Valider la capture" }).click();

  await expect(page.getByRole("heading", { name: /Équipe/ })).toContainText("2/6");
  await expect(page.getByText(/a été capturé !/)).toBeVisible();
  await expect(panel.getByText("Placement 2 / 5")).toBeVisible();

  const picks = panel.getByRole("radiogroup", { name: "Champion joué" }).getByRole("radio");
  await picks.filter({ hasNotText: "Mignon" }).click();
  await panel.getByRole("button", { name: "Défaite" }).click();
  await expect(page.getByRole("radio", { name: "Cimetière (1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Équipe/ })).toContainText("1/6");
  await page.screenshot({ path: `test-results/nuzlocke-run-${test.info().project.name}.png`, fullPage: true });

  await panel.getByRole("button", { name: "Annuler cette partie" }).click();
  await expect(page.getByRole("radio", { name: "Cimetière (0)" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /Équipe/ })).toContainText("2/6");
});

test("nuzlocke: a void game changes nothing, and a lost capture round captures no one", async ({ page }) => {
  await page.goto("/nuzlocke");
  await page.getByRole("button", { name: "Choisir mon starter" }).click();
  await page.getByRole("region", { name: "Choix du starter" }).getByRole("listitem").first().getByRole("button").click();
  await page.getByRole("button", { name: "Commencer la run" }).click();

  await page.getByRole("region", { name: "Équipe" }).getByRole("button").first().click();
  const sheet = page.getByRole("dialog").filter({ hasText: "Renommer · build · rôle" });
  await expect(sheet.getByText("Orbe d'illusion", { exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();

  const panel = page.getByRole("region", { name: "Prochaine partie" });
  await panel.getByRole("button", { name: "Partie à vide" }).click();
  await expect(page.getByText("Partie à vide, elle ne compte pas", { exact: true })).toBeVisible();
  await expect(panel.getByText("Placement 1 / 5")).toBeVisible();

  await panel.getByRole("button", { name: "Défaite" }).click();
  await expect(page.getByText("Plus aucun champion debout")).toBeVisible();
  await expect(page.getByText("Round de capture sans capture")).toBeVisible();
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
