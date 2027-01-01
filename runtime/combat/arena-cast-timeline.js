(() => {
  'use strict';

  function run({pose, effects, isCurrent, onTick, onCancel, onComplete, onError}) {
    const pause = window.BlazingBattlePause;
    const activeTime = now => pause?.activeTime(now) ?? now;
    const startedAt = performance.now();
    const activeStart = activeTime(startedAt);
    let appliedPause = 0;

    function frame(now) {
      if (!isCurrent()) {
        onCancel();
        return;
      }

      const elapsed = Math.max(0, activeTime(now) - activeStart);
      const pauseDuration = Math.max(0, now - startedAt - elapsed);
      const shift = pauseDuration - appliedPause;
      if (shift > 0) {
        // Visual effects use wall-clock start times. Keep their age in step with the cast.
        pose.start += shift;
        for (const effect of effects) {
          effect.start += shift;
          if (effect.phaseStart != null) effect.phaseStart += shift;
        }
        appliedPause = pauseDuration;
      }

      if (!pause?.isPaused()) {
        try {
          if (onTick(elapsed, now) === true) {
            onComplete();
            return;
          }
        } catch (error) {
          onError(error);
          return;
        }
      }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  window.BlazingArenaCastTimeline = Object.freeze({run});
})();
