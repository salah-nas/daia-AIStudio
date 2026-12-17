// Only the most recently opened panel receives focus, even over a paused game.
export function setupDialogs() {
  const views = document.querySelectorAll(".view-layer");
  const panels = [...document.querySelectorAll(".modal-backdrop")];
  const stack = [];
  let previous;
  function refresh() {
    const current = stack.at(-1);
    for (const panel of panels) {
      if (panel.classList.contains("hidden")) {
        const index = stack.indexOf(panel);
        if (index >= 0) stack.splice(index, 1);
      } else if (!stack.includes(panel)) stack.push(panel);
    }
    const top = stack.at(-1);
    if (top === current) return;
    if (!current) previous = document.activeElement;
    for (const view of views) view.inert = !!top;
    for (const panel of panels) panel.inert = panel !== top;
    if (top) {
      top.style.zIndex = String(40 + stack.length);
      top.focus({preventScroll:true});
    } else {
      const wasPlaying = !document.querySelector("#game-screen").classList.contains("view-hidden");
      (wasPlaying ? document.querySelector("#pool-canvas") : previous)?.focus({preventScroll:true});
    }
  }
  const observer = new MutationObserver(refresh);
  for (const panel of panels) {
    panel.tabIndex = -1;
    const title = panel.querySelector("h2");
    if (title && !panel.hasAttribute("aria-labelledby")) {
      title.id ||= panel.id+"-title";
      panel.setAttribute("aria-labelledby", title.id);
    }
    observer.observe(panel, {attributes:true, attributeFilter:["class"]});
  }
}
