// Practice remains playable throughout. No instruction changes the input or simulation.
export function createAcademy() {
  const panel = document.getElementById("academy");
  const message = document.getElementById("lesson");
  const next = document.getElementById("next-lesson");
  const tips = [
    "Para embocar, alinea la bola objetivo con la tronera. La guía muestra el primer contacto.",
    "En un duelo, toca primero una bola de tu grupo. Después debe caer una bola o tocar banda.",
    "Vacía tu grupo y declara la tronera de la 8 con un toque o las teclas 1–6. Embócala sin falta.",
    "En Pausa → Mesa y tacos puedes cambiar el equipo sin salir de la partida."
  ];
  let step = 0;
  let triedSpin = false;

  function reset(active) {
    panel.hidden = !active;
    step = 0;
    triedSpin = false;
    next.hidden = true;
  }
  function show(text) {
    if (message.textContent !== text) message.textContent = text;
  }
  function update(st) {
    if (panel.hidden) return;
    if (st.phase === "BALL_IN_HAND") {
      show("Coloca la blanca a la izquierda de la línea. Toca el paño o pulsa Intro.");
    } else if (st.isBreakShot) {
      if (st.phase === "SIMULATING") return show("Saque de duelo válido si entra una bola o cuatro objetivas tocan banda.");
      triedSpin ||= Math.hypot(st.spinX,st.spinY)>0;
      if (!triedSpin && st.power===0) return show("Apunta al vértice con el cursor o un toque. Prueba el efecto en la blanca lateral.");
      show("Arriba da corrido y abajo, retroceso. Centra y suelta la barra de potencia arriba para sacar.");
    } else {
      next.hidden = false;
      next.textContent = step === tips.length-1 ? "Terminar" : "Siguiente";
      show(tips[step]);
    }
  }
  next.onclick = () => {
    if (++step === tips.length) reset(false);
    else show(tips[step]);
  };
  document.getElementById("skip-lesson").onclick = () => reset(false);
  return {reset,update, active:()=>!panel.hidden};
}
