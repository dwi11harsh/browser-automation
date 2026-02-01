import { chromium } from "playwright";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const BrowserAutomation = async () => {
  // starting steps
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // going to a certain steps
  await page.goto("https://youtu.be/Wdjh81uH6FU?si=4nUgDD3eNxN3ffGG");
  await page.waitForLoadState("networkidle"); // wait for entire page to load

  // scroll to a certain section
  await page.mouse.wheel(0, 300); // scroll to 100px

  await page.getByRole("button", { name: "...more" }).click();

  await page.mouse.wheel(300, 300);

  await page.getByRole("button", { name: "Show transcript" }).click();
  await page.waitForLoadState("networkidle");

  await sleep(10000);
  // ending steps
  await page.close();
  await browser.close();
};

await BrowserAutomation();
