# Dad & Darling Custom Merchandise Studio

A responsive merchandise storefront concept featuring the supplied branding examples, real product photos, category filters, search, and a customizable quote bag.

## Open the website

Open `index.html` in a modern browser. Keep the entire folder together so its images, illustrations, and fonts remain available.

For a local web preview, run this command from the folder and visit `http://localhost:8000`.

```
python -m http.server 8000
```

## Quote requests

Visitors can select products, colors, quantities, and branding notes. The quote bag is saved in the browser when local storage is available. The request form downloads a text summary for the visitor to share with a supplier. It does not transmit information, collect payments, or submit orders. Connect a real enquiry or commerce service before accepting live orders.

## How the page works

- `hero3d.js` draws the 3D product stage, with procedural fabric, leather, stone and metal surfaces. It loads after the page, and `assets/hero-still.webp` is shown when a browser cannot run it. Its source is `src/hero3d.js` (Three.js, MIT). To rebuild after a change: `npm i three esbuild` in a folder outside the site, then `npx esbuild src/hero3d.js --bundle --minify --outfile=hero3d.js`.
- `assets/products/` holds one neutral photo per product on a clear background. `app.js` tints it to the chosen color and prints the name on it. A `-keep.webp` file holds parts that never change color, such as caps, ribbons and pens. To swap in your own photo, save a plain white item on a clear background under the same name, then adjust its `at` line in `photos` near the top of `app.js`.
- `art.js` holds drawings that appear only if a photo cannot load. The originals are in `assets/merch/`.
- The name and color picked in the hero carry through the header, product cards, product window and footer. The name is kept in the browser only.
- Pointing at an item in the 3D stage lifts it and shows its details. A click opens it. On touch, the first tap shows it and the second opens it. The words are in `spots` in `app.js`.
- Visitors who ask their device for reduced motion get a still version. Everyone else can pause the stage.

## Design choices

The brand name was taken from the supplied Dad and Darling Fashions image. The supplied branded images appear in the featured gallery. Catalog photos are stock photos that show the product type and serve as color references. Replace them with photos of the actual stock when available. Product specifications and pricing can be added when available.

Cormorant Garamond, DM Sans and Poppins are distributed under the SIL Open Font License. License notices are included in `assets/`.

## Photo credits

Product photos come from Unsplash under the [Unsplash License](https://unsplash.com/license), which allows free commercial use. Backgrounds, small maker marks and original colors were edited out.

| Product | Photographer | Unsplash photo |
| --- | --- | --- |
| T-shirt | mockupbee | 1651761179569-4ba2aa054997 |
| Tote bag | Brando Makes Branding | 1574365569389-a10d488ca3fb |
| Bottle | personalgraphic.com | 1664714628878-9d2aa898b9e3 |
| Gift box | eskay lim | 1617118601021-4992c028fe5d |
| Hoodie | Mediamodifier | 1620799140188-3b2a02fd9a77 |
| Cap | personalgraphic.com | 1691256676359-20e5c6d4bc92 |
| Mug | Mediamodifier | 1650959858546-d09833d5317b |
| Notebook and pen | Cinthya González | 1647559709298-c0e3dcb47092 |
| Umbrella | Kamilla Isalieva | 1759848574335-2611464bd591 |
| Lanyard | jim | 1671376354112-6de3d08b97af |
