/**
 * Ground-locked eye-level Walk Mode (1.65 m above ground, steps cleanly onto veranda pila)
 */
export function createWalkMode({ camera, controls, getTerrainHeight, registerFeatureUpdater, flyTo }) {
  let active = false;

  function groundYAt(x, z) {
    let base = getTerrainHeight(x, z);
    // Smooth veranda pila floor height (front veranda footprint)
    if (x >= -2.5 && x <= 5.5 && z >= 2.8 && z <= 5.85) {
      base = Math.max(base, 0.36);
    }
    return base + 1.65;
  }

  function setActive(on) {
    active = Boolean(on);
    if (active) {
      // If high overhead, step down naturally to the cobblestone driveway approach
      if (camera.position.y > 5.0) {
        const startX = 1.4;
        const startZ = 14.5;
        const y = groundYAt(startX, startZ);
        flyTo([startX, y, startZ], [1.4, y - 0.15, 4.2], false);
      } else {
        const y = groundYAt(camera.position.x, camera.position.z);
        const dy = y - camera.position.y;
        camera.position.y = y;
        controls.target.y += dy;
        controls.update();
      }
    }
  }

  registerFeatureUpdater((dt) => {
    if (!active) return;
    const targetY = groundYAt(camera.position.x, camera.position.z);
    const diff = targetY - camera.position.y;
    if (Math.abs(diff) > 0.01) {
      const step = diff * Math.min(1, dt * 8.0);
      camera.position.y += step;
      controls.target.y += step;
    }
  });

  return {
    setActive,
    toggle: () => {
      setActive(!active);
      return active;
    },
    isActive: () => active,
  };
}
