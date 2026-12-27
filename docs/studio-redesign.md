# OPSMITH studio design

The marketing site keeps its Astro static build, routes, content, locale
alternates and consent handling. The studio palette is centralized in
`src/styles/studio.css`.

The home page presents the service proposition, its estimate link, a real
recovery case, and the original pricing catalogue. The new project cards
retain the original evidence, case links and service links rather than
claiming new results.

Motion design principles were informed by the reviewed documentation of
AffectUI (integration beam, layering and restrained surfaces), Two.js
(persistent SVG scenegraph grouping, stroke draw-on) and Remotion
(deterministic timing and finite transitions). No library code, installer,
remote registry, SVG loader, new dependency or network request is included.
The recovery illustration uses native SVG and CSS transitions which are
limited to 420–550 ms and disabled under reduced-motion preference. The
selected stage is accessible in the initial static markup.

The former continuously moving price ticker is now a static, responsive
catalogue with all 11 links. The original source of prices, CTA targets,
localized text and case evidence remains intact.

Build and visual checks:

- `npm ci` and `npm run build` on an isolated CI runner.
- Existing visual-preview workflow with responsive, keyboard and animation
  assertions; no new dependencies in the application manifest or lock.
- Compare the URL list, canonical and alternate links, metadata and local
  link destinations with the previous build.
