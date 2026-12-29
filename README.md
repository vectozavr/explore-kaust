# Explore KAUST

An independent 3D reconstruction of the academic campus in Thuwal, Saudi Arabia. Watch the film, then walk through the campus yourself in your browser.

## Watch the film

[![Play the film KAUST in 3D on YouTube](film.jpg)](https://youtu.be/-ipgwWhPy4A)

## Walk through the campus

**[Open the 3D campus tour](https://vectozavr.github.io/explore-kaust/)** · [Русская версия](https://vectozavr.github.io/explore-kaust/?lang=ru)

Walk through the library, ride a lift down to KAUST Diner, or fly over the Red Sea waterfront.

[![The KAUST library across the water in the late afternoon, captured in the game](waterfront.jpg)](https://vectozavr.github.io/explore-kaust/?place=water)

## Pick a starting point

[Waterfront](https://vectozavr.github.io/explore-kaust/?place=water) · [Reading hall](https://vectozavr.github.io/explore-kaust/?place=reading) · [KAUST Diner lift](https://vectozavr.github.io/explore-kaust/?place=dinerlift) · [Aerial view](https://vectozavr.github.io/explore-kaust/?place=roof)

Select **Explore campus** to start in the air by the water. Fly through windows and walls, then land inside and walk. Ordinary doors stay open. Use the map to visit 38 places or look up a room.

On a phone, move with the left stick and swipe to look around. Tap the walking figure to land, or the paper plane to take off. Use the arrows to change altitude.

| Action | Keyboard and mouse |
| --- | --- |
| Walk and look around | WASD and mouse |
| Call a lift | E |
| Choose a floor | Step into the cabin and press E |
| Switch between walking and flying | F |
| Ascend or descend in flight | Space or Q |
| Move faster | Shift |
| Switch between day and evening | T |
| Map and room search | M |
| Pause and open settings | Esc |

The first visit to the waterfront downloads about 33 MB. The game streams nearby buildings and lighting as you move. Day and evening light are baked into the scene. For slower devices, select **Settings → Graphics → Light**.

## About the model

Ivan Ilin created this independent project using Blender and Godot. Some interiors, furnishings and routes are approximate. Please use official KAUST information for access and directions on a real visit.

The published browser build lives in [docs](docs/). To preview it locally, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` from the repository root and open [localhost](http://127.0.0.1:8000/).

[Credits and asset sources](docs/credits.txt) · [Godot and third-party licences](docs/Godot-LICENSE.txt) · [Manrope](docs/Manrope-OFL.txt) · [Noto Sans Arabic](docs/Arabic-OFL.txt)
