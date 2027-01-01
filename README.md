<p align="center">
  <a href="https://ambagaspitiya-walawwa.dulith.me" target="_blank" rel="noopener noreferrer">
    <img src="assets/logo.png" width="110" alt="Ambagaspitiya Walawwa Logo" />
  </a>
</p>

<h1 align="center">Ambagaspitiya Walawwa<br /><sub>අඹගස්පිටිය වලව්ව</sub></h1>

<p align="center">
  An interactive 3D exterior web showcase of a 100+ year old early Kandyan ancestral home along B242 Kudugala-Wattegama Road (කුඩුගල-වත්තේගම මාර්ගය), Sri Lanka.
</p>

<p align="center">
  <a href="https://ambagaspitiya-walawwa.dulith.me"><img src="https://img.shields.io/badge/Live_Site-ambagaspitiya--walawwa.dulith.me-a64a2d?style=flat-square" alt="Live Site"></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Built_With-Three.js-242220?style=flat-square" alt="Built With Three.js"></a>
  <a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Hosted_On-Cloudflare-f38020?style=flat-square" alt="Hosted On Cloudflare"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-PolyForm_Noncommercial_1.0.0-3d231a?style=flat-square" alt="License: PolyForm Noncommercial 1.0.0"></a>
</p>

<p align="center">
  <a href="#about">About</a> &bull;
  <a href="#time-of-day">Time of Day</a> &bull;
  <a href="#around-the-house">Gallery</a> &bull;
  <a href="#exploring-the-model">Controls</a> &bull;
  <a href="#running-locally">Run Locally</a> &bull;
  <a href="#license">License</a>
</p>

## About

**Ambagaspitiya Walawwa (අඹගස්පිටිය වලව්ව)** is a century-old ancestral residence nestled in the Kandyan hills (මහනුවර) of Sri Lanka along the B242 Kudugala-Wattegama Road (කුඩුගල-වත්තේගම මාර්ගය). This website lets anyone walk around the exterior of the house and its surrounding garden directly inside a desktop or mobile web browser, with no downloads or plugins needed.

Every exterior detail, including the deep Calicut clay-tile roof (*ulu*, උළු), carved white *wadimbu* (වඩිම්බු) eaves, upper-story loft (*uda thattuwa*, උඩ තට්ටුව), front veranda (*isthoppuwa*, ඉස්තෝප්පුව), slender lattice screens, double teak front door, outer plinth corridor (*pila*, පිල), cobblestone driveway, and roadside `10 km.` milepost, was recreated from real-world walkthrough footage to preserve the look and feel of the home.

<p align="center">
  <a href="https://ambagaspitiya-walawwa.dulith.me">
    <img src="assets/screenshots/hero-interface.png" alt="Ambagaspitiya Walawwa interactive 3D viewer showing the front elevation and controls" width="100%" />
  </a>
</p>

Visit the live showcase at [ambagaspitiya-walawwa.dulith.me](https://ambagaspitiya-walawwa.dulith.me).

## Time of Day

Switch the atmosphere at any moment using the **Day**, **Golden Hour**, and **Night** buttons in the top-right corner. At sunset and night, the exterior black coach lanterns, veranda pendant bulbs, and shrine oil lamp (*pahana*, පහන) light up warmly around the white limewashed walls.

| Day (දිවා කාලය) | Golden Hour (සැන්දෑව) | Night (රාත්‍රිය) |
| :---: | :---: | :---: |
| <img src="assets/screenshots/time-day.png" alt="Front elevation in bright tropical daylight" width="100%" /> | <img src="assets/screenshots/time-golden-hour.png" alt="Front elevation during warm golden hour sunset" width="100%" /> | <img src="assets/screenshots/time-night.png" alt="Front elevation at night with glowing exterior lanterns" width="100%" /> |
| Bright tropical daylight showing the pure-white walls, terracotta *ulu* (උළු) roof tiles, and garden. | Low warm sunlight with soft shadows and exterior lanterns beginning to glow. | Deep evening sky illuminated by the coach lanterns, hanging veranda bulbs, and shrine *pahana* (පහන). |

## Around the House

Explore every angle of the exterior, from the shaded front *isthoppuwa* (ඉස්තෝප්පුව) to the twin North cross-gables and the quiet rear courtyard overlooking the bathing tank (*nana tankiya*, නාන ටැංකිය).

| Veranda (ඉස්තෝප්පුව) | Aerial Site Overview (ගුවන් දසුන) | Rear Courtyard (පසුපස මිදුල) |
| :---: | :---: | :---: |
| <img src="assets/screenshots/veranda-closeup.png" alt="Close-up of the front veranda showing columns, lattice screens, and lounge chairs" width="100%" /> | <img src="assets/screenshots/aerial-overview.png" alt="Aerial view showing the full roof structure, cobblestone driveway, gate, and B242 road" width="100%" /> | <img src="assets/screenshots/rear-courtyard.png" alt="Rear courtyard showing kitchen wing, concrete bathing tank, water tanks, and hanging pots" width="100%" /> |
| Turned columns, slender diagonal lattice screens, *haansi putu* (හාන්සි පුටු) chairs, and the centered semi-circular *pila* (පිල) entry step. | Full roof hierarchy meeting the cobblestone driveway, road-parallel gate, and curved B242 Kudugala-Wattegama Road. | Straight West wall, kitchen wing, outdoor concrete *nana tankiya* (නාන ටැංකිය), and hanging clay planters. |

For a full plain-language guide to the traditional architectural features shown in this model, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Exploring the Model

You can move freely around the grounds or jump straight to curated views using the controls built into the page.

| Action | How to Use |
| :--- | :--- |
| **Orbit / Look Around** | Click and drag anywhere on the screen |
| **Zoom In / Out** | Scroll your mouse wheel or pinch on mobile |
| **Pan Sideways** | Right-click and drag |
| **Move Freely** | Press `W`, `A`, `S`, `D` or the Arrow keys |
| **Move Up / Down** | Press `E` (up) or `Q` (down) |
| **Move Faster** | Hold `Shift` while moving |
| **Change Time of Day** | Choose **Day**, **Golden Hour**, or **Night** in the top-right bar |
| **Jump to Views** | Pick any preset along the bottom bar (Front, South Side, North Gables, Veranda, Aerial, Lamp Detail, Rear) |
| **Toggle Vehicles** | Show or hide the parked van and scooter from the top-right bar |
| **Clean View** | Click **Hide UI** for an unobstructed view of the house |

## Running Locally

The showcase runs as a lightweight static website and works smoothly on standard laptops and phones.

### Requirements
- [Node.js](https://nodejs.org/) 20 or newer

### Steps
1. Clone the repository:
   ```bash
   git clone https://github.com/dulithdivisekara/ambagaspitiya-walawwa.git
   cd ambagaspitiya-walawwa
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Start the local preview server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in your terminal.

## Documentation & Community

- [Architectural & Heritage Guide](docs/ARCHITECTURE.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

Questions or feedback can be sent to **contact@dulith.me**.

## License

This project is publicly shared for viewing, learning, and **non-commercial use only** under the [PolyForm Noncommercial License 1.0.0](LICENSE). Selling, sublicensing, or using this project or its visual work for commercial purposes is not permitted.

Copyright (c) 2027 Dulith Divisekara.
