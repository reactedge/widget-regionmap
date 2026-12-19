import {expect, test} from "@playwright/test";
import contract from "../public/default.json" with {type: "json"};

test.beforeEach(async ({page}, info) => {
    if (info.project.name !== "local") return;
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
});

test("labels the working area and renders its map", async ({page}, info) => {
    await page.goto("/?reactedge_debug=eager");
    const area = page.locator("regionmap-widget").first().getByRole("region");
    await expect(area).toHaveAccessibleName(/\S/);
    if (info.project.name === "local") {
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

test("provides an accessible fallback when the optional heading is omitted", async ({page}, info) => {
    test.skip(info.project.name !== "local", "Uses the local contract fixture");
    const {center, zoom, region} = contract.data;
    await page.route("**/default.json", route => route.fulfill({json: {...contract, data: {center, zoom, region}}}));
    await page.goto("/?reactedge_debug=eager");
    const area = page.getByRole("region", {name: "Working area map"});
    await expect(area.locator("[data-region]")).toBeVisible();
    await expect(area.getByRole("heading")).toHaveCount(0);
});
