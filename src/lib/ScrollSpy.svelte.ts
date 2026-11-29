/**
 * Tracks which of a list of page sections the reader is in: the last one whose top has scrolled past a line
 * ~30% down the viewport. Ids must be in page order. Call `observe` from an `$effect` and return its cleanup.
 */
export class ScrollSpy {
  active = $state<string>();

  observe(ids: string[]): () => void {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current: string | undefined;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && (atBottom || el.getBoundingClientRect().top <= line)) current = id;
      }
      this.active = current ?? ids[0];
    };
    const schedule = () => { frame ||= requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }
}
