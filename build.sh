#!/bin/sh
# Builds the single-file game from src/
cd "$(dirname "$0")"
# (Dominic 4 Dec) the Tether Mill, its NPC and UI are shelved in src/shelved/: build with TETHER_MILL=1 (and set TETHER_MILL_SHELF.ENABLED true) to bring them back
MILL_SRC=""; [ "$TETHER_MILL" = "1" ] && MILL_SRC="src/shelved/tether_mill.js src/shelved/tether_mill_ui.js"
SRC="src/boot.js src/game.js src/tether_shelf.js src/skills.js src/combat.js src/ui.js src/icons.js src/craft.js src/equip.js src/gold.js src/skilltree.js src/combatstats.js src/art_manifest.js src/map_gen.js src/fishing_sites.js src/map_draw.js src/map_art.js src/map_life.js src/map_houses.js src/map_grand.js $MILL_SRC src/volcanic_forge.js src/npc_kit.js src/town.js src/map3d.js src/map_ui.js src/creatures/data.js src/creatures/golem_spawns.js src/creatures/wild_spawns.js src/creatures/hd_toon.js src/creatures/creatures.js src/creatures/mob_fx.js src/creatures/boss_specials.js src/creatures/cat_swipe.js src/creatures/npc_models.js src/creatures/healthbars.js src/creatures/coin_drops.js src/crystalCrown.js src/sfx.js src/lumen_circle.js src/lockin_halo.js src/crevice_mist.js src/basement.js src/basement_map.js src/basement_pets.js src/char3d.js src/field_drill.js src/explore.js src/explore_map.js src/pet_mole.js src/creatures/world_wild.js src/creatures/world_golems.js src/mosby.js src/mosby_talk.js src/theus.js src/theus_audio.js src/mosby_ride.js src/mosby_veins.js src/tether_tap.js src/home_move.js src/idle_combat.js src/tether_ports.js src/idle_combat_settings.js src/idle_mine.js src/idle_menu.js src/fight_cam.js src/beasts/data.js src/beasts/beasts.js src/owner_grant.js src/fresh_player.js src/first_goal.js src/beasts/branch_data.js src/beasts/branch.js src/beasts/book_data.js src/beasts/book.js src/threads/data.js src/threads/threads.js src/threads/strands.js src/threads/thread_ui.js src/threads/drops_data.js src/threads/drops.js src/threads/item_card.js"
# syntax-check every source first (a broken file would ship a blank game)
if command -v node >/dev/null 2>&1; then for f in $SRC src/shelved/tether_mill.js src/shelved/tether_mill_ui.js; do cp "$f" /tmp/.hd_chk.js; node --check /tmp/.hd_chk.js 2>/dev/null || { echo "build.sh: syntax error in $f" >&2; node --check /tmp/.hd_chk.js 2>&1 | head -4 >&2; exit 1; }; done; fi
# build stamp: a hash of the sources (stable across rebuilds of the same code), shown in the corner and used to bust stale caches
B=$(cat src/head.html src/boot.html src/version_gate.html $SRC | sha1sum | cut -c1-8)
printf '{"b":"%s"}\n' "$B" > version.json
{ cat src/head.html src/boot.html
  sed "s/__B__/$B/" src/version_gate.html
  echo "<div id=\"hdBuild\" style=\"position:fixed;left:4px;bottom:2px;font:10px system-ui,sans-serif;color:rgba(255,255,255,.45);pointer-events:none;z-index:99999\">build $B</div>"
  echo "<script src=\"assets/vendor/three.min.js?v=$B\"></script>"; echo '<script>'; cat $SRC; echo '</script>'; echo '</body></html>'; } > index.html
