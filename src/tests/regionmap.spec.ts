import { expect, test } from "@playwright/test";

test.describe('Regionmap Widget', () => {
    test('Regionmap renders its configured title when Google Maps fails to load', async ({ page }) => {
        const mapsScript = /^https:\/\/maps\.googleapis\.com\/maps\/api\/js\?/;
        await page.route(mapsScript, route => route.abort());
        const failedRequest = page.waitForEvent('requestfailed', request => mapsScript.test(request.url()));
        await page.goto('/?reactedge_debug=eager');
        await failedRequest;

        const regionmap = page.locator('regionmap-widget');
        const title = regionmap.locator(
            '[data-regionmap-title]'
        );

        await expect(title).toBeVisible();
        await expect(title).toHaveText('Working area');
    });
});
