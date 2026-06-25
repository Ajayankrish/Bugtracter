const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test.describe('Bug Tracker UI Flow', () => {
  test('should report a new bug and verify it appears in the list', async ({ page }) => {
    // Ensure the screenshots directory exists
    const screenshotDir = path.join(__dirname, '..', 'screenshots');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    // 1. Navigate to the Bug Tracker Single Page Application
    await page.goto('/');

    // 2. Assert page header is visible
    await expect(page.locator('.logo-area h1')).toContainText('BugTracker');

    // Define unique test details
    const testTitle = `Playwright E2E UI Bug #${Date.now()}`;
    const testDesc = 'This bug was automatically generated, verified, and screenshot-captured by Playwright UI automation testing.';

    // 3. Fill out the Bug Report Form
    await page.fill('#bug-title', testTitle);
    await page.fill('#bug-desc', testDesc);
    await page.selectOption('#bug-priority', 'High');

    // 4. Submit the Bug Report
    await page.click('#btn-submit');

    // 5. Verify the new bug card has been rendered on the UI list
    const newBugCard = page.locator('.bug-card').first();
    await expect(newBugCard).toBeVisible();
    await expect(newBugCard.locator('h3')).toHaveText(testTitle);
    
    // Verify priority level formatting
    await expect(newBugCard.locator('.badge-high')).toBeVisible();

    // 6. Verify dashboard total bugs counter has updated
    const totalCountVal = await page.locator('#stat-total-count').textContent();
    expect(parseInt(totalCountVal, 10)).toBeGreaterThan(0);

    // 7. Take a screenshot of the completed state
    const screenshotPath = path.join(screenshotDir, 'new-bug-reported.png');
    await page.screenshot({
      path: screenshotPath,
      fullPage: true
    });

    console.log(`UI verification screenshot successfully saved to: ${screenshotPath}`);
  });
});
