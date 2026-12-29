# Explore KAUST

**[Open the 3D campus tour](https://vectozavr.github.io/explore-kaust/)** · [Русская версия](https://vectozavr.github.io/explore-kaust/?lang=ru)

Walk through the library, ride a lift down to KAUST Diner, or fly over the Red Sea waterfront. This independent reconstruction of the academic campus in Thuwal, Saudi Arabia, runs in your browser.

[![The KAUST library across the water at dusk, captured in the game](waterfront.jpg)](https://vectozavr.github.io/explore-kaust/?place=water)

## Pick a starting point

[Waterfront](https://vectozavr.github.io/explore-kaust/?place=water) · [Reading hall](https://vectozavr.github.io/explore-kaust/?place=reading) · [KAUST Diner lift](https://vectozavr.github.io/explore-kaust/?place=dinerlift) · [Aerial view](https://vectozavr.github.io/explore-kaust/?place=roof)

Select the first button to start at the chosen location. Open the map to visit any of 38 places or look up a room. On a phone, turn the screen sideways, move with the left stick and swipe to look around.

| Action | Keyboard and mouse |
| --- | --- |
| Walk and look around | WASD and mouse |
| Open a door or call a lift | E |
| Choose a floor | Step into the cabin and press E |
| Switch between walking and flying | F |
| Ascend or descend in flight | Space or Q |
| Glide | G |
| Map and room search | M |
| Change the time of day | T |
| Pause and open settings | Esc |

The first visit to the waterfront downloads about 30 MB. The game loads nearby parts of campus as you move. For slower devices, select **Settings → Graphics → Light**.

## About the model

Ivan Ilin created this independent project using Blender and Godot. Some interiors, furnishings and routes are approximate. Please use official KAUST information for access and directions on a real visit.

The published browser build lives in [docs](docs/). To preview it locally, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` from the repository root and open [localhost](http://127.0.0.1:8000/).

[Credits and asset sources](docs/credits.txt) · [Godot and third-party licences](docs/Godot-LICENSE.txt) · [Manrope](docs/Manrope-OFL.txt) · [Noto Sans Arabic](docs/Arabic-OFL.txt)
