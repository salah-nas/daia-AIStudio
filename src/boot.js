const panel = document.getElementById("session-wait");
panel.addEventListener("cancel", event => event.preventDefault());
window.addEventListener("pageshow", event => {
  if (event.persisted) location.reload();
});

async function start() {
  if (!navigator.locks) return import("./game-loop.js");
  panel.showModal();
  await navigator.locks.request("rack-roll-local-profile", async () => {
    panel.close();
    const leave = new Promise(resolve => window.addEventListener("pagehide", resolve, {once:true}));
    await import("./game-loop.js");
    await leave;
  });
}
start().catch(() => {
  panel.textContent = "No se pudo iniciar el salón. Recarga la página para volver a intentar.";
  if (!panel.open) panel.showModal();
});
