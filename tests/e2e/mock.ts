import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

const FIXTURES = join(__dirname, "../../fixtures/ddragon");
// 2x2 gold PNG standing in for every champion, item and rune image.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGM4seI/AwMDAxMDAwMDAwAj8AMqf6S8/QAAAABJRU5ErkJggg==",
  "base64",
);

/** Serves Data Dragon / CommunityDragon from the fixtures so tests never touch the network. */
export async function mockRiotCdn(page: Page) {
  await page.route(/https:\/\/(ddragon\.leagueoflegends\.com|raw\.communitydragon\.org)\/.*/, (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith(".json")) {
      return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
    }
    const file = join(FIXTURES, url.pathname);
    if (existsSync(file)) return route.fulfill({ status: 200, contentType: "application/json", body: readFileSync(file) });
    // Champion pages other than Ahri: reuse Ahri's under the requested id.
    const match = url.pathname.match(/\/champion\/(\w+)\.json$/);
    if (match) {
      const ahri = JSON.parse(readFileSync(join(FIXTURES, url.pathname.replace(/champion\/\w+\.json$/, "champion/Ahri.json")), "utf8"));
      const detail = { ...ahri.data.Ahri, id: match[1], name: match[1] };
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { [match[1]]: detail } }) });
    }
    return route.fulfill({ status: 404, body: "" });
  });
}
