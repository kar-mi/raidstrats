// Lets plain `tsc` resolve .svelte imports; svelte-check provides the precise component types.
declare module '*.svelte' {
  import type { Component } from 'svelte';
  const component: Component<any>;
  export default component;
}
