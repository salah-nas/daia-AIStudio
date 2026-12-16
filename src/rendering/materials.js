
// These passes are baked into the table cache, never into the simulation.
export const BlueFire = {
  lightCloth(ctx, width, height, felt) {
    ctx.save();
    for (const x of [width * .28, width * .72]) {
      const beam = ctx.createRadialGradient(x, height * .38, 0, x, height * .38, width * .39);
      beam.addColorStop(0, felt.light + '99');
      beam.addColorStop(1, felt.light + '00');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, width, height);
    }
    // Falloff below each cushion.
    for (const length of [width, height, width, height]) {
      const edge = ctx.createLinearGradient(0, 0, 0, 48);
      edge.addColorStop(0, '#00091e85');
      edge.addColorStop(.28, '#01091530');
      edge.addColorStop(1, '#01091500');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, length, 48);
      ctx.translate(length, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  },

  inlays(ctx, width, height, margin, wood) {
    ctx.save();
    const carbon = wood.id === 'carbon_blue';
    for (const length of [width, height, width, height]) {
      const trim = ctx.createLinearGradient(0, 0, length, 0);
      const tint = carbon ? '#28caff' : '#dbad66';
      for (const stop of [0, .5, 1]) trim.addColorStop(stop, tint + '22');
      for (const stop of [.25, .75]) trim.addColorStop(stop, '#efffff');
      ctx.shadowColor = tint;
      ctx.shadowBlur = carbon ? 10 : 3;
      ctx.fillStyle = trim;
      ctx.fillRect(margin, 9, length - margin * 2, 2);
      ctx.fillRect(margin, 13, length - margin * 2, .7);
      ctx.translate(length, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }
};
