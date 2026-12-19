import {expect, test, type Locator, type Page} from "@playwright/test";
import contract from "../public/default.json" with {type: "json"};
import {parseConfig} from "../src/bootstrap/config/ConfigSchema.ts";

const area = {
    title: "Delivery area",
    center: {lat: 51.51, lng: -0.12},
    zoom: 13,
    region: [
        {lat: 51.53, lng: -0.12},
        {lat: 51.50, lng: -0.09},
        {lat: 51.50, lng: -0.15},
    ],
};

async function mockMaps(page: Page) {
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: {integrations: {googleMaps: {apiKey: "test-key"}}},
    }));
    await page.route("https://maps.googleapis.com/maps/api/js**", route => route.fulfill({
        contentType: "application/javascript",
        body: `
            class TestMap {
                constructor(element) {
                    this.element = element;
                    element.dataset.map = "ready";
                }
                setCenter(center) { this.element.dataset.center = JSON.stringify(center); }
                setZoom(zoom) { this.element.dataset.zoom = String(zoom); }
                setOptions() {}
            }
            class TestPolygon {
                setMap(map) { this.map = map; }
                setPath(points) { this.map.element.dataset.region = JSON.stringify(points); }
                setOptions(options) { this.map.element.dataset.fillOpacity = String(options.fillOpacity); }
            }
            window.google = {maps: {Map: TestMap, Polygon: TestPolygon}};
            window.initMap();
        `,
    }));
}

let widget: Locator;
let region: Locator;

test.beforeEach(async ({page}, info) => {
    if (info.project.name === "local") {
        await mockMaps(page);
        await page.route("**/default.json", route => route.fulfill({json: {...contract, data: area}}), {times: 1});
    }
    await page.goto("/?reactedge_debug=eager");
    widget = page.locator("regionmap-widget").first();
    await expect(widget).toBeVisible();
    region = widget.getByRole("region");
    await expect(region).toBeVisible();
});

test("Display the map title when provided in the contract.", async () => {
    const heading = region.getByRole("heading");
    if (test.info().project.name !== "local") {
        test.skip(!await heading.count(), "The deployed map has no title");
        await expect(heading).toHaveText(/\S/);
    } else {
        await expect(heading).toHaveText(area.title);
    }
    await expect(heading).toBeVisible();
});

test.describe("Configured Google Maps options", () => {
    let map: Locator;

    test.beforeEach(async () => {
        test.skip(test.info().project.name !== "local", "Requires the local Google Maps fixture");
        map = region.locator("[data-map=ready]");
        await expect(map).toBeVisible();
    });

    test("Allow integrators to define a geographical service area using three or more latitude and longitude coordinates in the contract.", async ({page}) => {
        const tooFew = {...area, region: area.region.slice(0, 2)};
        expect(() => parseConfig({...contract, data: tooFew})).toThrow();
        await expect(map).toHaveAttribute("data-region", JSON.stringify(area.region));
        await page.reload();
        await expect(map).toHaveAttribute("data-region", JSON.stringify(contract.data.region));
    });

    test("Display a highlighted area on Google Maps matching the geographical boundaries defined in the contract.", async () => {
        await expect(map).toHaveAttribute("data-region", JSON.stringify(area.region));
        await expect.poll(async () => Number(await map.getAttribute("data-fill-opacity"))).toBeGreaterThan(0);
    });

    test("Centre the map on the geographical coordinates defined in the contract.", async () => {
        await expect(map).toHaveAttribute("data-center", JSON.stringify(area.center));
    });

    test("Apply the initial zoom level defined in the contract.", async () => {
        await expect(map).toHaveAttribute("data-zoom", String(area.zoom));
    });
});

test("Provide an accessible map label using the configured title or a default label when the title is omitted.", async ({page}) => {
    if (test.info().project.name !== "local") {
        const title = await region.getByRole("heading").first().allTextContents();
        await expect(region).toHaveAccessibleName(title[0] ?? "Working area map");
        await expect(region.locator(".gm-style").first()).toBeVisible();
        return;
    }
    await expect(region).toHaveAccessibleName(area.title);
    const {center, zoom, region: points} = area;
    await page.route("**/default.json", route => route.fulfill({
        json: {...contract, data: {center, zoom, region: points}},
    }));
    await page.reload();
    await expect(region).toHaveAccessibleName("Working area map");
    await expect(region.getByRole("heading")).toHaveCount(0);
    await expect(region.locator("[data-region]")).toBeVisible();
});
