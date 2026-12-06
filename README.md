# BBB Scenario Build Guide

How to build a BBB Arma Reforger Conflict scenario (128-player AAS), in order, the way BBB Everon is built.
This repo is a guide and a toolbox: **it is not a template to copy and no scenario depends on it.** Each scenario is
its own Workbench project and repo, built from scratch by following [`Documentation/SCENARIO_GUIDE.md`](Documentation/SCENARIO_GUIDE.md).

Reference build: `pbunting09/Everon_Rebuild` (branch `depot-inherit`), especially `Documentation/GAMEPLAY_SYSTEMS.md`.

| Path | What it is |
|---|---|
| `Documentation/SCENARIO_GUIDE.md` | The eight build stages, the rules, the supply values and the test list |
| `Tools/check_vanilla_overrides.js` | Lists any override in a scenario's `Prefabs/BBB/` or world layers whose vanilla target no longer exists. Run after every game update. |
| `Tools/extract_pak_text.ps1` | Extracts vanilla prefab text from the game's `.pak` files for the check above |

Copy the two tools into each scenario repo's `Tools/` folder (stage 1 of the guide).
