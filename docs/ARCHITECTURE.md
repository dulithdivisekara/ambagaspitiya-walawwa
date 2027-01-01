# Architectural & Heritage Guide

This guide describes the traditional early 20th-century Kandyan domestic architecture represented in the **Ambagaspitiya Walawwa** exterior 3D model, written in plain language for visitors and contributors.

## Setting & Orientation

The house sits elevated above the curving **B242 Kudugala–Wattegama Road** in Sri Lanka's hill country. In the model, the directions line up with the real-world top-down view:

| Direction | Side of House | Key Features |
| :--- | :--- | :--- |
| **East (Front)** | Main entrance & yard | Shaded veranda (`isthoppuwa`), centered triangular portico, cobblestone driveway, gate, and `10 km.` milepost along B242 |
| **South (Road side)** | Facing B242 | Three evenly spaced shuttered windows with iron security bars, coach lanterns, and a trimmed `gangawerella` hedge |
| **North (Side)** | Carport & gables | Twin projecting cross-gables with pierced `wadimbu` eaves, carport with Toyota LiteAce van and Yamaha Ray ZR scooter |
| **West (Rear)** | Courtyard | Continuous straight rear wall, kitchen wing with smoke-box hood, annex with rooftop water tanks, hanging clay planters, and open concrete bathing tank (`nana tankiya`) |

## Key Architectural Features

### Pitched Calicut Clay-Tile Roof & Loft (`uda thattuwa`)
The residence features a layered hipped roof clad in traditional terracotta Calicut tiles capped with curved *ulu* ridge tiles on all ridges and hips. Above the main lower skirt rises a compact upper-story loft (`uda thattuwa`) with front and rear shuttered windows and deep overhanging eaves that shelter the walls from heavy hill-country rain.

### Front Veranda (`isthoppuwa`) & Portico
The front elevation is anchored by four turned cream columns carrying a continuous dark teak eave beam and a centered open triangular portico topped with a turned `kotha` spire. A semi-circular concrete entry step (`pila`) with twin coir mats sits centered beneath the portico. Slender white diagonal lattice screens frame the left, right, and return bays while keeping the central entry bay open.

### Pierced Eave Valances (`wadimbu`)
Decorative white pierced timber valance boards line the front veranda eaves, the mitered portico chevron, both veranda sides, and the North projecting cross-gables and side eaves, faithfully reflecting the hand-cut detailing common in Kandyan heritage homes.

### Limewashed Walls & Outer Corridor (`pila`)
All exterior walls are finished in clean limewashed white plaster paired with dark teak doors, shutters, and white security bars. Around the lower perimeter sits a chocolate dark brown outer `pila` plinth corridor protecting the base of the walls along the South, South-Front, Front veranda, North lattice return, and rear-most West wall.

### Exterior Lighting
Eight black hexagonal coach-lantern sconces are positioned between windows along the front, South, and North walls, complemented by two hanging veranda pendant bulbs and small terracotta teardrop shades near the shrine corner. Switching to **Golden Hour** or **Night** reveals how the warm light washes over the veranda and surrounding plaster.

## What Is Excluded

To keep the showcase focused and respectful of privacy, the model intentionally excludes interior rooms, temporary laundry lines, everyday yard clutter, land beyond the rear drainage channel (`kanuwa`), and passing vehicles.

## Project Layout

```
.
├── assets/
│   ├── logo.png              # 512x512 architectural crest logo
│   └── screenshots/          # Day, Golden Hour, Night, and gallery renders
├── docs/
│   └── ARCHITECTURE.md       # This heritage and visual guide
├── public/
│   ├── hdri/                 # Daylight and sunset sky lighting maps
│   └── textures/             # Lightweight 1K surface textures
├── src/
│   ├── main.js               # Viewer setup, camera presets, WASD controls, and lighting
│   ├── materials.js          # Surface colors and finishes
│   ├── style.css             # Minimal interface styling
│   └── scene/
│       ├── house.js          # Walls, roofs, veranda, lattice screens, doors, and windows
│       ├── lamps.js          # Coach lanterns, pendants, and night lighting
│       ├── props.js          # Veranda furniture, statues, planters, vehicles, and trees
│       └── terrain.js        # Hillside ground, B242 road, driveway, gate, and milepost
├── cloudflare.config.ts      # Cloudflare static hosting configuration
├── index.html                # Page shell and minimal controls
├── package.json              # Scripts and dependencies
└── vite.config.js            # Static site build settings
```
