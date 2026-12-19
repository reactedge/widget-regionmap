import {expect, test, type Locator, type Page} from "@playwright/test";
import contract from "../public/default.json" with {type: "json"};

async function mockMaps(page: Page) {
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: {integrations: {googleMaps: {apiKey: "test-key"}}},
    }));
    await page.route("https://maps.googleapis.com/maps/api/js**", route => route.fulfill({
        contentType: "application/javascript",
        body: `
            class TestMap {
                constructor(element) { this.element = element; }
                setCenter(center) { this.element.dataset.center = JSON.stringify(center); }
                setZoom(zoom) { this.element.dataset.zoom = String(zoom); }
                setOptions() {}
            }
            class TestPolygon {
                setMap(map) { this.map = map; }
                setPath(points) { this.map.element.dataset.region = JSON.stringify(points); }
                setOptions() {}
            }
            window.google = {maps: {Map: TestMap, Polygon: TestPolygon}};
            window.initMap();
        `,
    }));
}

let widget: Locator;

test.beforeEach(async ({page}, info) => {
    if (info.project.name === "local") await mockMaps(page);
    await page.goto("/?reactedge_debug=eager");
    widget = page.locator("regionmap-widget").first();
    await expect(widget).toBeVisible();
});

test("The region map displays the configured working area with an accessible label", async () => {
    const area = widget.getByRole("region");
    await expect(area).toHaveAccessibleName(/\S/);
    if (test.info().project.name === "local") {
        await expect(area.getByRole("heading")).toHaveText(contract.data.title);
        const map = area.locator("[data-center]");
        await expect(map).toBeVisible();
        await expect(map).toHaveAttribute("data-center", JSON.stringify(contract.data.center));
        await expect(map).toHaveAttribute("data-zoom", String(contract.data.zoom));
        await expect(map).toHaveAttribute("data-region", JSON.stringify(contract.data.region));
    } else {
        await expect(area.locator(".gm-style").first()).toBeVisible();
    }
});

test("The region map uses a fallback accessible name when the heading is omitted", async ({page}, info) => {
    test.skip(info.project.name !== "local", "Uses the local contract fixture");
    const {center, zoom, region} = contract.data;
    await page.route("**/default.json", route => route.fulfill({json: {...contract, data: {center, zoom, region}}}));
    await page.reload();
    const area = widget.getByRole("region", {name: "Working area map"});
    await expect(area.locator("[data-region]")).toBeVisible();
    await expect(area.getByRole("heading")).toHaveCount(0);
});
