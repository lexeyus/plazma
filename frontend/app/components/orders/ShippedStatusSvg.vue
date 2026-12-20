<template>
  <svg
    class="shipped-glyph"
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    data-status-animation="shipped"
  >
    <path class="speed speed--top" d="M3 17h7" />
    <path class="speed speed--bottom" d="M1 25h5" />
    <path class="truck" d="M5 14h20v20H5z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
    <path class="cab" d="M25 20h7.5L39 27v7H25z" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
    <path d="M28.5 22.5H32l3.7 4.5h-7.2z" fill="currentColor" fill-opacity="0.23" />
    <path d="M11 14V11h9v3" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
    <g class="wheel wheel--back">
      <circle cx="13.5" cy="34" r="3.7" fill="white" stroke="currentColor" stroke-width="2.2" />
      <path d="M13.5 30.7v6.6M10.2 34h6.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </g>
    <g class="wheel wheel--front">
      <circle cx="33.5" cy="34" r="3.7" fill="white" stroke="currentColor" stroke-width="2.2" />
      <path d="M33.5 30.7v6.6M30.2 34h6.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </g>
    <path class="road" d="M3 40.5h42" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2.2 4.2" />
  </svg>
</template>

<style scoped>
.shipped-glyph {
  width: 100%;
  height: 100%;
  overflow: visible;
  color: currentColor;
}

.wheel--back { animation: wheel-spin 1.8s linear infinite; transform-origin: 13.5px 34px; }
.wheel--front { animation: wheel-spin 1.8s linear infinite; transform-origin: 33.5px 34px; }

.road { animation: road-run 1.1s linear infinite; }

.speed {
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  opacity: 0.4;
  animation: speed-glide 1.5s linear infinite;
}

.speed--bottom { animation-delay: 0.45s; }

@keyframes wheel-spin {
  to { transform: rotate(360deg); }
}

@keyframes road-run {
  /* The cab points right, so the road flows left under it. */
  to { stroke-dashoffset: 12.8; }
}

@keyframes speed-glide {
  0% { transform: translateX(3px); opacity: 0; }
  30% { opacity: 0.55; }
  100% { transform: translateX(-6px); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .wheel, .road, .speed { animation: none; }
}
</style>
