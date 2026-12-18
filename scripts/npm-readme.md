# @reactedge/regionmap

Install with React and React DOM 19.2 or compatible versions.

Render the optional heading on the server with the same contract you pass to the browser.

```tsx
import { WidgetComponent } from "@reactedge/regionmap/ssr";

const contract = {
  data: {
    title: "Working area",
    center: { lat: 50.72, lng: -1.98 },
    zoom: 10,
    region: [
      { lat: 50.75, lng: -2 },
      { lat: 50.78, lng: -1.97 },
      { lat: 50.70, lng: -1.90 },
    ],
  },
};

const preview = <WidgetComponent contract={contract} />;
```

Mount once in a browser element. Supply a Google Maps JavaScript API key restricted to your site's origins.

```ts
import { Widget } from "@reactedge/regionmap";

Widget({
  container: document.getElementById("map")!,
  contract,
  runtime: { integrations: { googleMaps: { apiKey } } },
});
```

The interactive map requires at least three polygon vertices and a positive integer zoom.
The browser creates a new React root with inline Shadow DOM styles. It does not hydrate the preview.
