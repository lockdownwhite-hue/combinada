import { mount } from 'svelte';

const mode = new URLSearchParams(window.location.search).get('mode');
const App = mode === 'classic'
  ? (await import('./App.svelte')).default
  : mode === 'pizarra'
    ? (await import('./pizarra/PizarraApp.svelte')).default
    : mode === 'base'
      ? (await import('./combinada/CombinadaApp.svelte')).default
      : (await import('./combinada/unique/UniqueApp.svelte')).default;

mount(App, {
  target: document.getElementById('app')!,
});
