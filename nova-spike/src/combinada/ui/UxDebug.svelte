<script lang="ts">
  import { onDestroy, onMount } from 'svelte';

  let { phase, camera, selected }: { phase: string; camera: string; selected: string } = $props();
  let pointer = $state({ x: 0, y: 0 });
  let topmost = $state('NONE');
  let ownership = $state('NONE');
  let zIndex = $state('auto');
  let disabled = $state(false);
  let boxes = $state<readonly { x: number; y: number; width: number; height: number; label: string }[]>([]);
  let hotspots = $state<readonly { x: number; y: number; label: string }[]>([]);
  let timer = 0;

  function describe(element: Element | undefined): string {
    if (!element) return 'NONE';
    return element.getAttribute('aria-label') ?? element.getAttribute('data-testid') ?? element.id ?? element.classList[0] ?? element.tagName;
  }

  function sample(): void {
    const stack = document.elementsFromPoint(pointer.x, pointer.y);
    const element = stack[0] as HTMLElement | undefined;
    topmost = describe(element);
    ownership = element ? getComputedStyle(element).pointerEvents : 'none';
    zIndex = element ? getComputedStyle(element).zIndex : 'auto';
    disabled = element instanceof HTMLButtonElement ? element.disabled : element?.getAttribute('aria-disabled') === 'true';
    boxes = [...document.querySelectorAll<HTMLElement>('button:not(.physical-hotspot-mirrors button), input, [data-testid="ticket"], [data-testid="fixture"]')]
      .filter((candidate) => { const rect = candidate.getBoundingClientRect(); const style = getComputedStyle(candidate); return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'; })
      .slice(0, 48)
      .map((candidate) => { const rect = candidate.getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, label: describe(candidate) }; });
    const cabinet = document.querySelector<HTMLElement>('[data-testid="three-cabinet"]')?.getBoundingClientRect();
    const diagnostics = window.__COMBINADA_DIAGNOSTICS__;
    hotspots = cabinet && diagnostics?.hotspots ? Object.entries(diagnostics.hotspots).flatMap(([label, point]) => point ? [{ label, x: cabinet.x + point[0], y: cabinet.y + point[1] }] : []) : [];
  }

  function move(event: PointerEvent): void { pointer = { x: event.clientX, y: event.clientY }; sample(); }
  onMount(() => { window.addEventListener('pointermove', move, { passive: true }); timer = window.setInterval(sample, 250); sample(); });
  onDestroy(() => { window.removeEventListener('pointermove', move); window.clearInterval(timer); });
</script>

<aside class="ux-debug" data-testid="ux-debug" aria-label="UX interaction debug">
  <strong>UX DEBUG</strong><span>PHASE {phase}</span><span>FOCUS {camera}</span><span>SELECTED {selected}</span><span>TOPMOST {topmost}</span><span>POINTER {ownership}</span><span>Z {zIndex}</span><span>{disabled ? 'DISABLED' : 'ACTIONABLE'}</span>
</aside>
<svg class="ux-debug-map" aria-hidden="true">
  {#each boxes as box}<rect x={box.x} y={box.y} width={box.width} height={box.height}><title>{box.label}</title></rect>{/each}
  {#each hotspots as hotspot}<g transform={`translate(${hotspot.x} ${hotspot.y})`}><circle r="6"></circle><text x="8" y="4">{hotspot.label}</text></g>{/each}
</svg>
