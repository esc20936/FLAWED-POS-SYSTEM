import { test as base, expect, type Page } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";
import fsp from "node:fs/promises";

const authDir = path.join(__dirname, "..", ".auth");
const aliceStatePath = path.join(authDir, "alice.json");
const bobStatePath = path.join(authDir, "bob.json");
const userIdsPath = path.join(authDir, "userIds.json");

type Ids = { aliceId: string; bobId: string };

function readIds(): Ids {
  return JSON.parse(fs.readFileSync(userIdsPath, "utf8"));
}

type Fixtures = {
  alicePage: Page;
  bobPage: Page;
  ids: Ids;
};

async function makeUserPage(
  browser: import("@playwright/test").Browser,
  storageState: string,
  testInfo: import("@playwright/test").TestInfo,
  use: (p: Page) => Promise<void>,
) {
  const ctx = await browser.newContext({
    storageState,
    recordVideo: {
      dir: testInfo.outputDir,
      size: { width: 1280, height: 720 },
    },
  });
  const page = await ctx.newPage();
  try {
    await use(page);
  } finally {
    await ctx.close();
    const video = page.video();
    if (video) {
      const videoPath = await video.path().catch(() => null);
      if (videoPath) {
        if (testInfo.status === "passed") {
          await fsp.unlink(videoPath).catch(() => {});
        } else {
          await testInfo.attach("video", {
            path: videoPath,
            contentType: "video/webm",
          });
        }
      }
    }
  }
}

export const test = base.extend<Fixtures>({
  ids: async ({}, use) => {
    await use(readIds());
  },
  alicePage: async ({ browser }, use, testInfo) => {
    await makeUserPage(browser, aliceStatePath, testInfo, use);
  },
  bobPage: async ({ browser }, use, testInfo) => {
    await makeUserPage(browser, bobStatePath, testInfo, use);
  },
});

export { expect };
