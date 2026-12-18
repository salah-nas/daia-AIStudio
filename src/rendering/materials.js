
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

  inlays(ctx, width, height, margin, wood, tint) {
    ctx.save();
    const carbon = wood.id === 'carbon_blue';
    for (const length of [width, height, width, height]) {
      const trim = ctx.createLinearGradient(0, 0, length, 0);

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

// Motifs are drawn once in rail coordinates. All six openings stay untouched.
const motifs = {
  wave: 'M-42 0 Q-23 -17 0 0 T42 0 Q23 10 0 0 T-42 0',
  leaf: 'M-30 0 Q-12 -14 0 0 Q12 14 30 0 Q12 -14 0 0 Q-12 14 -30 0',
  ice: 'M-30 0 H30 M-18 -9 L-10 0 -18 9 M18 -9 L10 0 18 9 M-8 -9 L8 9 M-8 9 L8 -9',
  flame:'M-40 5 L-18 -5 -23 2 5 -9 0 -3 39 -5 5 7 11 1 -19 7 -9 1 Z',
  pulse:'M-45 0 H-18 L-11 -7 -3 9 6 -10 14 5 20 0 H45',
  line:'M-45 0 H45 M-36 4 H36',
  crown:'M-19 -9 L-9 0 0 -10 9 0 19 -9 15 7 H-15 Z M-14 10 H14',
  diamond:'M-27 0 L0 -10 27 0 0 10 Z M-14 0 L0 -6 14 0 0 6 Z',
  circuit:'M-44 4 H-16 L-7 -5 H25 M-25 -5 H-18 M4 3 H44 M22 -8 H28 V-2 H22Z',
  race:'M-25 8 L-13 -8 H-3 L-15 8 Z M-9 8 L3 -8 H13 L1 8 Z M7 8 L19 -8 H29 L17 8 Z',
  scale:'M-35 -6 Q-21 17 -7 -6 Q7 17 21 -6 M-21 -10 Q-7 12 7 -10 Q21 12 35 -10',
  orbit:'M-30 6 C-34 -5 34 -12 30 -6 S-26 15 -30 6 M-6 0 A6 6 0 1 1 6 0 A6 6 0 1 1 -6 0',
  fan:'M-20 -6 L0 8 20 -6 Q0 -15 -20 -6 M-11 -9 L0 8 11 -9 M0 -10 V8',
  bolt:'M-43 5 L6 -9 -2 -1 43 -5 -6 9 1 1 Z',
  hex:'M-6 -9 H6 L12 0 6 9 H-6 L-12 0 Z M-12 0 H-31 M12 0 H31',
  wing:'M-40 -9 L-10 -5 0 8 10 -5 40 -9 26 -2 14 -1 30 1 17 6 0 9 -17 6 -30 1 -14 -1 -26 -2 Z'
};

export function decorateRail(ctx,w,h,skin,small) {
  if (!skin) return;
  const path = new Path2D(motifs[skin.motif]);
  ctx.save();
  ctx.strokeStyle = skin.tint;
  ctx.lineWidth = 1.65;
  ctx.shadowColor = skin.tint;
  ctx.shadowBlur = small ? 0 : 5;
  for (const length of [w,h,w,h]) {
    const divisions = length === w ? 8 : 4;
    for (let i=0;i<divisions;i++) {
      ctx.save();
      ctx.translate(60+(i+.5)*(length-120)/divisions,26);
      ctx.scale(i<divisions/2 ? 1 : -1,.8);
      ctx.stroke(path);
      if (['race','bolt','flame','wing','crown'].includes(skin.motif)) {
        ctx.fillStyle = skin.tint+'b0';
        ctx.fill(path);
      }
      ctx.restore();
    }
    ctx.translate(length,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.restore();
}

export function carbon(ctx,w,h) {
  const tile = document.createElement('canvas');
  tile.width=tile.height=16;
  const c=tile.getContext('2d');
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
    c.fillStyle=['#ffffff15','#ffffff08','#00000065','#00000035'][(i+j)%4];
    c.fillRect(i*4,j*4,4,4);
  }
  ctx.fillStyle=ctx.createPattern(tile,'repeat');
  ctx.fillRect(0,0,w,h);
}
