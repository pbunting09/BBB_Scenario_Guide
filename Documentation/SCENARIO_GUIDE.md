# Scenario build guide

Every BBB scenario is built in these eight stages, in this order. Each stage ends with a Workbench Play-mode check
before the next starts. Folder and layer names are BBB Everon's. Items marked **(guess)** are not confirmed in game yet.

## Rules

1. **Inherit, never copy.** Every prefab in `Prefabs/BBB/` is a child of its vanilla parent, keeps the vanilla file
   name, and holds only BBB's changes. Copies lose BBB_Core's branding and silently break overrides (Everon 1.8.8).
2. **Override by vanilla child ID, and re-check after game updates** with `Tools/check_vanilla_overrides.js`.
3. **Supply limits live in the prefab**, never in a world layer.
4. **One base, one supply network.** All services of a base sit inside its Conflict radius and draw on its storage.
5. **BBB_Core and the scenario never depend on each other.** Core brands vanilla prefabs; the scenario inherits them.

## Supply values (from BBB Everon)

| Item | Value |
|---|---|
| Light vehicle depot (`VehicleMaintenance_S_Conflict_*_01`) | 750 |
| Heavy vehicle depot (`VehicleMaintenance_M_Conflict_*_01`) | 4,000 |
| Helipad (`Helipad_L_Conflict_*_01`) | 1,500 |
| Med tent (`FieldHospital_M_*_01`) | 5,000 |
| Arsenal (`AmmoStorage_S_*_01`) | 3,000 |
| Base start supplies / max | plain bases 800, control points 1,200, MOBs 2,500 / max 2,500 |
| HQ supplies | 2,500 |
| Income | HQ 1,000, bases 150 per tick |

Split a prefab's limit across its supply stacks in proportion to vanilla's stack sizes (vanilla V3 stacks count as
100); lower a stack's start value if it would exceed its new limit. See `GAMEPLAY_SYSTEMS.md` section 6.2 in
`Everon_Rebuild`.

## Stages

1. **Stage 1: Project and repo.**
    1. Create a private GitHub repo for the scenario, laid out like `Everon_Rebuild`: the addon folder (for example `BBB Arland/`), plus `Documentation/` and `Tools/` at the root, and `.gitattributes` with `* -text`.
    2. In Workbench, create the project in the addon folder. Dependencies: Arma Reforger, the map's mod if the map is not vanilla, and only the asset mods you place (Everon uses Heine, Hesco, Military and Civilian Pack).
    3. Copy the two tools from the guide repo into `Tools/`, and add the scenario's logo, loading screen and map image to `Images/`.
    - Check: the project opens with no errors.
2. **Stage 2: World, managers and mission header.**
    1. Create the world as a sub-scene of the map's terrain, under `Worlds/<Scenario Name>/`.
    2. Create the layers: `A_Managers`, `MOBs`, `Bases`, `CPs`, `Radios`, `Supply_Cache`, `Supply_Depot_Bases`, `Supply_Markers`, `EVENTS`. Per-base layers come in stage 5.
    3. In `A_Managers`, place every manager:
        1. Map entity, pointed at the map's geometry data, with the scenario's map image.
        2. AI world, with the map's soldier and vehicle navmesh configs and an active AI limit (Everon: 80).
        3. Perception manager, chat entity (`CampaignMPChatEntity`) and radio manager.
        4. Conflict faction manager. Decide the faction setup first: **two-faction** (US vs USSR, FIA set non-playable with `m_bIsPlayable 0` and present as remnants) or **three-faction** (US, USSR and FIA all playable). Set it on the faction manager so the scenario does not rely on BBB_Core for it. (guess: three playable factions in Conflict has not been tested in a BBB scenario yet; prove it on a test map first.)
        5. Loadout manager (`CampaignLoadoutManager`).
        6. `GameMode_Campaign`.
    4. Set the game mode to the BBB defaults:
        1. Win count (number of control points to hold; set per map), HQ supplies 2,500, income 1,000 (base 150).
        2. Respawn 5 s, spawn protection 3 s, Sergeant start rank, commander off, base establishing off.
        3. Kill unconscious players, full kill feed to everyone, night mode off, fixed start time, day speed ×2.
        4. Arsenal manager with military supply allocation off, kick ban 3,600 s, persistence off.
        5. Welcome, respawn briefing and debriefing screens with the scenario's own images.
    5. Write the mission header in `Missions/`: world path, `ConflictSystems.conf`, name, author, description, icon, loading screen and preview images, 128 players, saving off, game flags 6, start 07:15, night speed ×12, random weather on, 5 map markers per player, starting HQ supplies and min/max base supplies 2,500, Sergeant start rank.
    6. Navmesh: vanilla maps ship one. A modded map without one needs its navmesh generated before AI will move (see `NAVMESH_REBUILD_PLAN.md` in `Everon_Rebuild`).
    - Check: Play mode reaches the game, faction select shows exactly the factions chosen, the map shows the scenario's image.
3. **Stage 3: BBB prefabs** in `Prefabs/BBB/`, each a child of its vanilla parent, keeping the vanilla file name and holding only BBB changes.
    1. `StaticSystems/ConflictMilitaryBase.et`.
    2. `StaticBases/E_Headquarters_S_Conflict_US_01.et`, `_USSR_01`, `_FIA_01`, with faction config overrides in `Configs/Factions/` pointing `m_BaseBuildingHQ` at them. An HQ that replaces vanilla parts must hide every nested child of the part it replaces, or props and BBB_Core's rules sign appear twice.
    3. `StaticServices/`: light depots `VehicleMaintenance_S_Conflict_*_01` (750), heavy depots `VehicleMaintenance_M_Conflict_*_01` (4,000), helipads `Helipad_L_Conflict_*_01` (1,500), med tents `FieldHospital_M_*_01` (5,000), arsenals `AmmoStorage_S_*_01` (3,000). Split each limit over the supply stacks as in `GAMEPLAY_SYSTEMS.md` section 6.2. For a three-faction scenario, add FIA versions wherever vanilla has an FIA parent (Everon already has `VehicleMaintenance_S_FIA_01`); check in Workbench which FIA services vanilla offers.
    4. Supply caches and depots used for logistics (vanilla `SupplyCache_S_*` compositions), and the request table for MOBs.
    5. Keep the vanilla patrol points inside these compositions; they drive the AI defenders.
    - Check: one of each on flat ground shows its limit; vehicle request, refuel, repair, rearm, healing and the arsenal work.
4. **Stage 4: AAS lane.** Every map differs; decide the layout for this map, then set each placement from the BBB defaults below.
    1. Plan the lane: two MOBs, the control points that decide the win, and any plain bases between them. Set the game mode's win count from the number of control points.
    2. **MOBs** (`MOBs` layer, BBB `ConflictMilitaryBase`): seizing off, can be HQ, supply hub, standalone depot, supplies 2,500 of 2,500, income 450 every 6, radio source, supply storage range 500 m, radius 150 to 500 m, spawn point group, request table.
    3. **Control points** (`CPs` layer): flagged as control point, stays active when not an HQ, supplies 1,200 of 2,500, radio 1,500 m, capture respawn delay 200 s, radius to fit the base.
    4. **Plain bases** (`Bases` layer): supplies 800 of 2,500, radio 1,500 m, capture respawn delay 180 s, radius 50 to 75 m.
    5. **Radio relays** in `Radios`: place relays and a radio manager until every base links back to its HQ.
    6. **Supply logistics**: supply caches in `Supply_Cache`, base supply depots in `Supply_Depot_Bases`, and FIA remnant depots in `Supply_Markers` (these also bring the FIA AI). Add FIA caches where the map needs them.
    7. **Map extras**: special areas in `EVENTS` (for example a shoothouse), and map features such as boat docks in their own layer.
    - Check: every base shows on the map and is linked; a control point can be captured, a MOB cannot; AI defenders spawn at a base; a supply truck can load at a cache and unload at a base.
5. **Stage 5: Build each base**, one base at a time, in its own layers: `<Base>_Prefab`, then `<Base>_Hesco`, `<Base>_Trenches`, `<Base>_Props` as needed.
    1. `<Base>_Prefab`: depots, helipads, med tent and arsenals from `Prefabs/BBB/`, all inside the base radius.
    2. Base size and service mix depend on the location and what the scenario is for; decide them per base. Starting point: MOBs get the full set (heavy and light depot, helipads, med tent, arsenals, request table), forward bases a smaller set, control points at least an arsenal and supply.
    - Check: drain the base's depot; refuel and repair stop there and still work at the next base; a supply truck refills it.
6. **Stage 6: Fortifications and props.** Hesco, trenches, hedgehogs, checkpoints and decor in each base's layers; Hesco set indestructible as in Everon.
    - Check: AI and vehicles can still path in and out (`AI_AND_NAVIGATION_REGISTRY.md`).
7. **Stage 7: Full test in Workbench.** Run the test list in the next section, then `Tools/check_vanilla_overrides.js`.
8. **Stage 8: Dedicated server and publish.** Test on the server with BBB_Core loaded and players, then publish. Record results in `Documentation/` as Everon does.

## Test list

- [ ] World opens with no new errors or missing-resource warnings for `Prefabs/BBB/*`.
- [ ] Faction select shows exactly the chosen factions; the BBB HQ spawns at each MOB.
- [ ] Supply readout: light depot 750, heavy depot 4,000, helipad 1,500, med tent 5,000, arsenal 3,000.
- [ ] Vehicle request menu lists the expected vehicles at a light depot, heavy depot and helipad.
- [ ] Refuel, repair and rearm work at a depot and a helipad.
- [ ] Healing works at the med tent; the arsenal opens and saves a loadout.
- [ ] Drain one base's supply: its services stop, the next base's still work; a supply truck refills it.
- [ ] Capture a base; MOBs cannot be seized.
- [ ] Radio links reach every base from its HQ.
- [ ] With BBB_Core loaded: BBB faction names, signs on depots and helipads, one rules sign per HQ.
- [ ] `Tools/check_vanilla_overrides.js` reports all override targets exist.
