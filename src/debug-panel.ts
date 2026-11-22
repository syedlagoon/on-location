// Dev-only tweak panel (lil-gui). Imported dynamically from main.ts inside an
// `import.meta.env.DEV` branch, so neither this file nor lil-gui reaches the
// production bundle. It edits the app's existing tunables in place; it adds no
// behaviour of its own.

import GUI from "lil-gui";
import type { Deck, WebMercatorViewport } from "@deck.gl/core";
import type { EffectsSystem } from "./effects";
import type { Tunables } from "./main";

interface DebugPanelOptions {
  tune: Tunables;
  /** Rebuild layers after a tunable changes (main.ts updateLayers). */
  refresh: () => void;
  effects: EffectsSystem;
  deck: Deck;
  /** Start expanded (true when the URL has ?debug). */
  open: boolean;
}

export function mountDebugPanel({ tune, refresh, effects, deck, open }: DebugPanelOptions): GUI {
  const gui = new GUI({ title: "Tweaks (dev)" });
  // Sit bottom-right, clear of the toolbar (top-right) and the timeline.
  Object.assign(gui.domElement.style, { top: "auto", bottom: "120px", right: "16px", zIndex: "10" });
  if (!open) gui.close();

  const bars = gui.addFolder("Bars");
  bars.add(tune, "elevationScale", 20, 400, 5).name("elevation scale").onChange(refresh);
  bars.add(tune, "barOpacity", 0.1, 1, 0.05).name("opacity").onChange(refresh);

  const circles = gui.addFolder("Circles");
  circles.add(tune, "circleMinRadius", 50, 1000, 10).name("min radius (m)").onChange(refresh);
  circles.add(tune, "circleMaxRadius", 500, 5000, 50).name("max radius (m)").onChange(refresh);
  circles.add(tune, "circleOpacity", 0.1, 1, 0.05).name("opacity").onChange(refresh);

  const motion = gui.addFolder("Transitions");
  motion.add(tune, "elevationTransitionMs", 0, 2000, 50).name("elevation (ms)");
  motion.add(tune, "colorTransitionMs", 0, 2000, 50).name("colour (ms)");
  motion.add(tune, "radiusTransitionMs", 0, 2000, 50).name("radius (ms)");

  // Post-processing passes present at mount (bloom, chromatic aberration,
  // vignette; the decade grading passes only exist while a decade is on).
  const post = gui.addFolder("Post-processing");
  const disabled = new Set<string>();
  const toggles: Record<string, boolean> = {};
  for (const effect of effects.getEffects()) {
    if (!effect.id.endsWith("-pass")) continue; // lighting is not a post pass
    toggles[effect.id] = true;
    post.add(toggles, effect.id).name(effect.id.replace(/-pass$/, "")).onChange((on: boolean) => {
      if (on) disabled.delete(effect.id);
      else disabled.add(effect.id);
      effects.setDisabled(disabled);
      deck.setProps({ effects: effects.getEffects() });
    });
  }

  const camera = gui.addFolder("Camera");
  const view = { pitch: 45 };
  const current = deck.getViewports()[0] as WebMercatorViewport | undefined;
  if (current) view.pitch = current.pitch;
  camera.add(view, "pitch", 0, 85, 1).onChange((pitch: number) => {
    const vp = deck.getViewports()[0] as WebMercatorViewport | undefined;
    if (!vp) return;
    deck.setProps({
      initialViewState: {
        longitude: vp.longitude,
        latitude: vp.latitude,
        zoom: vp.zoom,
        bearing: vp.bearing,
        pitch,
      },
    });
  });

  for (const folder of [circles, motion, post, camera]) folder.close();
  return gui;
}
