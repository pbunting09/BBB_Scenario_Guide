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
| Med tent (`FieldHospital_M_*_01`) | To set (BBB limit) |
| Arsenal (`AmmoStorage_S_*_01`) | To set (BBB limit) |
| Base start supplies / max | 800–1,200 / 2,500 |
| HQ supplies | 2,500 |
| Income | HQ 1,000, bases 150 per tick |

Split a prefab's limit across its supply stacks in proportion to vanilla's stack sizes (vanilla V3 stacks count as
100); lower a stack's start value if it would exceed its new limit. See `GAMEPLAY_SYSTEMS.md` section 6.2 in
`Everon_Rebuild`.

## Stages

### 1. Project and repo
1. Create a private GitHub repo for the scenario, laid out like `Everon_Rebuild`: the addon folder (for example
   `BBB Arland/`), plus `Documentation/` and `Tools/` at the root, `.gitattributes` with `* -text`.
2. In Workbench, create the project in the addon folder. Dependencies: Arma Reforger, the map's mod if the map is not
   vanilla, and only the asset mods you place (Everon: Heine, Hesco, Military and Civilian Pack).
3. Copy the two tools from this repo into `Tools/`.

Check: the project opens with no errors.

### 2. World and managers
1. Create the world as a sub-scene of the map's terrain under `Worlds/<Scenario Name>/`.
2. Create the layers: `A_Managers`, `MOBs`, `Bases`, `CPs`, `Radios`, `Supply_Cache`, `Supply_Depot_Bases`,
   `Supply_Markers`, `EVENTS`.
3. In `A_Managers`, place `GameMode_Campaign` with the BBB values: win at 11 control points (or per map), HQ supplies
   2,500, income 1,000 (base 150), respawn 5 s, spawn protection 3 s, Sergeant start rank, commander off, full kill
   feed, fixed start time, day speed ×2.
4. Place the faction manager with FIA non-playable (`m_bIsPlayable 0`).
5. Add the mission header in `Missions/` with 128 player slots.

Check: Play mode reaches the game; faction select shows US and USSR only.

### 3. BBB prefabs (`Prefabs/BBB/`)
1. `StaticSystems/ConflictMilitaryBase.et`.
2. `StaticBases/E_Headquarters_S_Conflict_US_01.et`, `_USSR_01`, `_FIA_01`; faction config overrides in
   `Configs/Factions/` pointing `m_BaseBuildingHQ` at them.
3. `StaticServices/`: light depots (750), heavy depots (4,000), helipads (1,500) with the supply split above.
4. `StaticServices/`: med tents `FieldHospital_M_US_01` / `_USSR_01` and arsenals `AmmoStorage_S_US_01` / `_USSR_01`,
   also BBB children of vanilla with their own supply limits set the same way.

Check: one of each on flat ground shows its limit; vehicle request, refuel, repair, rearm, healing and the arsenal work.

### 4. AAS lane
1. Plan the lane: two MOBs and the control-point chain between them.
2. Place `ConflictMilitaryBase`: MOBs in `MOBs` (seizing off), bases in `Bases`, control points in `CPs`. Per
   placement: name, radius (Everon 50–75 m), supplies, radio range (Everon 1,500 m; MOBs 4,000–7,500 m), capture
   respawn delay 180–200 s.
3. Radio relays in `Radios` so every base links back to its HQ.

Check: every base shows on the map, linked; a base can be captured.

### 5. Build each base
One base at a time, in its own layers: `<Base>_Prefab`, then `<Base>_Hesco`, `<Base>_Trenches`, `<Base>_Props`.
1. `<Base>_Prefab`: depots, helipads, med tent, arsenals from `Prefabs/BBB/`, all inside the base radius.
2. MOBs get the full set (heavy and light depot, helipads, med tent, arsenals, request table); FOBs a smaller set;
   control points an arsenal and supply.
3. Supply caches and depots for logistics in the `Supply_*` layers.

Check: drain the base's depot; refuel and repair stop there and still work at the next base; a supply truck refills it.
(guess: how far a station reaches for supply in 1.9 is confirmed here.)

### 6. Fortifications and props
Hesco, trenches, hedgehogs, checkpoints and decor in each base's layers; Hesco indestructible as in Everon.

Check: AI and vehicles can still path in and out.

### 7. Full test in Workbench
Run the test list below, then `node Tools/check_vanilla_overrides.js "<vanilla extract dir>" "<addon folder>"`.

### 8. Dedicated server and publish
Test on the server with BBB_Core loaded and players, then publish. Record results in `Documentation/`.

## Test list

- [ ] World opens with no new errors or missing-resource warnings for `Prefabs/BBB/*`.
- [ ] Faction select shows US and USSR only; the BBB HQ spawns at each MOB.
- [ ] Supply readout: light depot 750, heavy depot 4,000, helipad 1,500, med tent and arsenal at their BBB limits.
- [ ] Vehicle request menu lists the expected vehicles at a light depot, heavy depot and helipad.
- [ ] Refuel, repair and rearm work at a depot and a helipad.
- [ ] Healing works at the med tent; the arsenal opens and saves a loadout.
- [ ] Drain one base's supply: its services stop, the next base's still work; a supply truck refills it.
- [ ] Capture a base; MOBs cannot be seized.
- [ ] Radio links reach every base from its HQ.
- [ ] With BBB_Core loaded: BBB faction names, signs on depots and helipads, one rules sign per HQ.
- [ ] `Tools/check_vanilla_overrides.js` reports all override targets exist.
