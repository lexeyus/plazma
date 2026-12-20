<template>
  <svg
    class="sourcing-glyph"
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    data-status-animation="sourcing"
  >
    <rect class="tile tile--a" x="7" y="8" width="16" height="16" rx="4.5" />
    <rect class="tile tile--b" x="25" y="8" width="16" height="16" rx="4.5" />
    <rect class="tile tile--c" x="7" y="26" width="16" height="16" rx="4.5" />
    <rect class="tile tile--d" x="25" y="26" width="16" height="16" rx="4.5" />
    <rect class="scan" x="5.5" y="7" width="37" height="2.8" rx="1.4" />
    <circle class="lens" cx="34.5" cy="31" r="5.2" fill="white" stroke="currentColor" stroke-width="2.3" />
    <path class="lens-handle" d="m38.5 35 4.2 4.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.sourcing-glyph {
  width: 100%;
  height: 100%;
  overflow: visible;
  color: currentColor;
}

.tile {
  fill: currentColor;
  fill-opacity: 0.14;
  stroke: currentColor;
  stroke-opacity: 0.3;
  stroke-width: 1.2;
  animation: tile-glow 2.8s ease-in-out infinite;
}

.tile--b { animation-delay: 0.35s; }
.tile--c { animation-delay: 0.7s; }
.tile--d { animation-delay: 1.05s; }

.scan {
  fill: currentColor;
  filter: drop-shadow(0 0 3px currentColor);
  animation: scan-sweep 2.8s cubic-bezier(0.45, 0, 0.4, 1) infinite;
}

.lens {
  animation: lens-bob 2.8s ease-in-out infinite;
}

.lens-handle {
  animation: lens-bob 2.8s ease-in-out infinite;
}

@keyframes tile-glow {
  0%, 100% { fill-opacity: 0.12; }
  42% { fill-opacity: 0.27; }
}

@keyframes scan-sweep {
  0%, 10% { transform: translateY(0); opacity: 0; }
  20% { opacity: 1; }
  62% { transform: translateY(21px); opacity: 1; }
  78%, 100% { transform: translateY(21px); opacity: 0; }
}

@keyframes lens-bob {
  0%, 100% { transform: translateY(-1.4px); }
  50% { transform: translateY(1.4px); }
}

@media (prefers-reduced-motion: reduce) {
  .tile, .scan, .lens, .lens-handle { animation: none; }
  .scan { transform: translateY(10px); opacity: 1; }
}
</style>
