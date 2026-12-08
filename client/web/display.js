// Logical UI coordinates are CSS pixels; the Web canvas backing store follows DPR.
(() => {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  let safe = [12, 12, innerWidth - 24, innerHeight - 24];
  function update() {
    const style = getComputedStyle(probe);
    const v = window.visualViewport;
    const x = (v?.offsetLeft || 0) + Math.max(12, parseFloat(style.paddingLeft) || 0);
    const y = (v?.offsetTop || 0) + Math.max(12, parseFloat(style.paddingTop) || 0);
    safe = [x, y, Math.max(1, (v?.width || innerWidth) - (x - (v?.offsetLeft || 0)) - Math.max(12, parseFloat(style.paddingRight) || 0)),
      Math.max(1, (v?.height || innerHeight) - (y - (v?.offsetTop || 0)) - Math.max(12, parseFloat(style.paddingBottom) || 0))];
  }
  let godotState = null;
  window.commonsDisplay = {
    safeRect: () => safe,
    record(godot) { godotState = godot; },
    measure() {
      const canvas = document.getElementById('canvas');
      return {
        css: [innerWidth, innerHeight], dpr: devicePixelRatio,
        canvas: [canvas.width, canvas.height], rect: [canvas.clientWidth, canvas.clientHeight],
        coarse: matchMedia('(any-pointer: coarse)').matches,
        maxTouchPoints: navigator.maxTouchPoints, safe, godot: godotState,
      };
    },
  };
  Object.defineProperty(window, 'commonsViewportMeasurement', {get: () => window.commonsDisplay.measure()});
  addEventListener('resize', update);
  visualViewport?.addEventListener('resize', update);
  visualViewport?.addEventListener('scroll', update);
  update();
})();
