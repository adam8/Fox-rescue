const WIDTH = 1080;
const HEIGHT = 510;
const GROUND = 382;
const INK = "#314635";

// Replace null entries with paths to transparent cutouts as the sketches arrive.
const ART = {
  den: "./assets/den.png",
  hills: "./assets/rainbow-hills.png",
  heroes: { girl: "./assets/girl.png", boy: "./assets/boy.png" },
  fox: "./assets/fox.png",
  dragon: "./assets/dragon.webp",
  animals: [
    { path: "./assets/cat.webp", height: 56 },
    { path: "./assets/bird.webp", height: 48 },
    { path: "./assets/dog.webp", height: 57 },
  ],
};

function runnerParts(floor, body, legs) {
  return {
    floor,
    body: new Path2D(body),
    legs: legs.map(([outline, x, y, swing]) => ({ mask: new Path2D(outline), x, y, swing })),
  };
}

// Masks and joints use the original PNG coordinates. The body overlaps each leg at its joint.
const RUNNER_PARTS = {
  girl: runnerParts(1391, "M0 0 H1095 V916 H0Z", [
    ["M507 870 H742 V1437 H441 L468 1173Z", 568, 902, -.35],
    ["M219 870 H533 L491 1180 L465 1437 H219Z", 384, 902, .35],
  ]),
  boy: runnerParts(1394, "M0 0 H1038 V1011 H0Z", [
    ["M416 940 H700 V1515 H445 L432 1183Z", 524, 989, -.39],
    ["M150 940 H441 L461 1515 H150Z", 309, 989, .39],
  ]),
  fox: runnerParts(800,
    "M0 0 H1964 V801 H1018 V612 Q940 652 825 649 V801 H617 V626 Q565 608 517 567 Q482 537 440 550 L396 558 V801 H0Z", [
      ["M810 605 L1013 593 L1023 801 H801Z", 927, 625, .65],
      ["M513 559 L627 596 V746 H507Z", 562, 602, -.58],
      ["M397 526 L519 538 L535 740 H395Z", 477, 550, .56],
    ]),
};

function load(path) {
  if (!path) return null;
  const image = new Image();
  image.src = path;
  return image;
}

function ready(image) {
  return image?.complete && image.naturalWidth > 0;
}

function ellipse(ctx, x, y, rx, ry, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function shape(ctx, outline, fill, stroke, width = 3) {
  const path = new Path2D(outline);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
}

function grass(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  shape(ctx, "M 0 0 Q -2 -10 -8 -16 M 2 0 Q 3 -13 9 -17 M 4 0 Q 11 -7 15 -8", null, color, 2);
  ctx.restore();
}

function paperGrain(ctx, width, height) {
  let seed = 357;
  for (let i = 0; i < 10400; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = (seed / 4294967296) * width;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const y = (seed / 4294967296) * height;
    ctx.fillStyle = i % 2 ? "#82496313" : "#fffcf775";
    ctx.fillRect(x, y, 1 + (i % 4) / 3, 1);
  }
}

function sky(ctx) {
  const wash = ctx.createLinearGradient(0, 0, 0, 340);
  wash.addColorStop(0, "#f6e9ee");
  wash.addColorStop(1, "#ffefd9");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  paperGrain(ctx, WIDTH, HEIGHT);
}

function sun(ctx) {
  ellipse(ctx, 808, 105, 47, 46, "#ffda90");
  shape(ctx, "M810 110 C787 88 827 79 831 105 C835 128 805 137 789 119 C766 96 792 67 818 70 C850 73 860 104 844 127 C824 156 776 149 767 118", null, "#c15983", 5);
  shape(ctx, "M804 43 l-3 -13 M851 58 l10 -11 M874 99 l14 -2 M854 150 l9 10 M768 153 l-9 10 M749 104 l-15 -3 M764 59 l-10 -9", null, "#c15983", 4);
}

function clouds(ctx) {
  const outline = "M-42 10 Q-58 -8 -38 -15 Q-32 -35 -13 -31 Q6 -52 21 -29 Q48 -29 49 -9 Q62 10 45 20 Q21 31 4 23 Q-15 33 -29 22 Q-39 21 -42 10Z";
  for (const [x, y, scale] of [[161, 95, 1.23], [346, 143, .79], [633, 81, .87], [1015, 148, 1.01]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    shape(ctx, outline, "#fff8ef", "#bb75a2", 3.5);
    shape(ctx, "M-33 10 Q-19 24 -1 17 Q18 23 35 15", null, "#efd2dc", 3.2);
    ctx.restore();
  }
}

function mountains(ctx) {
  shape(ctx, "M-130 260 Q-24 210 52 238 Q118 189 198 230 L288 194 Q360 228 429 224 Q493 182 547 219 Q624 162 684 217 Q735 218 807 190 Q865 211 919 188 Q990 225 1071 189 L1210 220 V387 H-130Z", "#d9c2df");
  for (const [x, y, height, width] of [[42, 327, 128, 95], [150, 327, 187, 115], [249, 329, 149, 85],
    [464, 326, 147, 99], [560, 328, 183, 104], [659, 330, 140, 82],
    [905, 327, 156, 111], [1003, 323, 119, 81], [1131, 331, 167, 111]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 100, height / 160);
    shape(ctx, "M-62 0 Q-43 -54 -27 -92 L-4 -158 Q16 -136 30 -91 L66 0Z", "#ebc2d7", "#a55f8a", 4);
    shape(ctx, "M-23 -102 L-4 -158 Q16 -136 28 -97 Q18 -89 10 -101 Q2 -113 -4 -98 Q-13 -88 -23 -102Z", "#fff5ee", "#a55f8a", 3.6);
    shape(ctx, "M7 -83 Q29 -53 42 -18 M-24 -78 L-42 -25", null, "#d695b6", 2.3);
    ctx.restore();
  }
}

function illustratedHills(ctx) {
  const ridge = "M-150 328 Q-8 238 155 276 Q288 305 397 306 Q489 299 611 267 Q727 235 847 288 Q970 325 1235 256";
  shape(ctx, ridge + " L1235 510 H-150Z", "#a6d3bc");
  for (const [offset, color, thickness] of [[0, "#b96a9c", 7], [10, "#eeafbc", 10], [20, "#e1898e", 9], [31, "#9b92c9", 11], [43, "#78a9cc", 13], [56, "#95cbbd", 13]]) {
    ctx.save();
    ctx.translate(0, offset);
    shape(ctx, ridge, null, color, thickness);
    ctx.restore();
  }
}

function foreground(ctx) {
  shape(ctx, "M0 363 Q170 347 332 365 Q544 381 730 357 Q913 345 1080 368 L1080 435 Q889 429 724 440 Q532 455 332 436 Q150 427 0 448Z", "#fae5b9", "#e6cba4", 2);
  shape(ctx, "M0 429 Q102 412 230 428 T441 439 T702 431 T901 425 T1080 434 L1080 510 L0 510Z", "#93b99e");
  shape(ctx, "M0 463 Q120 432 257 461 T486 463 T749 462 T1080 457 L1080 510 L0 510Z", "#7da992");
  shape(ctx, "M4 400 Q165 386 236 394 M736 387 Q897 370 1051 389", null, "#fff2d6", 2);
  for (let i = 0; i < 52; i += 1) {
    const x = (i * 239 + 11) % WIDTH;
    const y = i % 2 ? 346 - (i * 11 % 17) : 448 + (i * 17 % 58);
    grass(ctx, x, y, .45 + (i % 5) * .2, i % 2 ? "#568c71" : "#49745f");
  }
  for (const [x, y] of [[53, 457], [194, 473], [275, 446], [649, 480], [785, 453], [985, 469]]) {
    shape(ctx, `M${x} ${y} l-3 -13 m3 11 l6 -7`, null, "#49745f", 2);
    ellipse(ctx, x - 3, y - 13, 3.7, 3.7, "#fbe2a1");
    ellipse(ctx, x + 6, y - 9, 3.1, 3.1, "#f6bed6");
  }
}

function layer(paint, bleed = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH + bleed * 2;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.translate(bleed, 0);
  paint(ctx);
  return canvas;
}

function landscape() {
  const skyLayer = layer(sky);
  const sunLayer = layer(sun);
  const cloudLayer = layer(clouds, 60);
  const mountainLayer = layer(mountains, 124);
  const hillLayer = layer(illustratedHills, 130);
  const groundLayer = layer(foreground);
  const hillImage = load(ART.hills);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  return (ctx, playerX) => {
    const travel = reducedMotion.matches ? 0 : playerX - 103;
    ctx.drawImage(skyLayer, 0, 0);
    ctx.drawImage(sunLayer, -travel * .009, 0);
    ctx.drawImage(cloudLayer, -60 - travel * .022, 0);
    ctx.drawImage(mountainLayer, -124 - travel * .049, 0);
    if (ready(hillImage)) {
      ctx.drawImage(hillImage, -130 - travel * .09, 29, WIDTH + 260, 425);
    } else {
      ctx.drawImage(hillLayer, -130 - travel * .09, 0);
    }
    ctx.drawImage(groundLayer, 0, 0);
  };
}

function drawBase(ctx) {
  ctx.save();
  ctx.translate(87, GROUND);
  ellipse(ctx, 0, 3, 69, 10, "#77734b30");
  shape(ctx, "M-53 0 L-52 -61 L1 -98 L53 -56 L53 0Z", "#e6bd7f", INK, 3);
  shape(ctx, "M-63 -57 L-2 -108 L63 -58 L53 -50 L-2 -91 L-53 -49Z", "#3c7252", INK, 3);
  shape(ctx, "M-47 -61 L-3 -97 L45 -61", null, "#9cb384", 2);
  shape(ctx, "M-36 -36 L-13 -36 L-13 -15 L-36 -15Z", "#fdf0be", INK, 2);
  shape(ctx, "M16 0 L16 -26 Q16 -42 30 -42 Q44 -41 44 -26 L44 0Z", "#936546", INK, 3);
  shape(ctx, "M-25 -36 L-25 -15 M-36 -25 L-13 -25", null, "#946744", 1.5);
  shape(ctx, "M-3 -76 Q-9 -82 -13 -76 Q-18 -71 -3 -62 Q10 -70 6 -75 Q2 -81 -3 -76Z", "#bb5536");
  ctx.restore();
}

function drawDen(ctx, den) {
  ellipse(ctx, 988, GROUND + 2, 72, 12, "#665e4d28");
  if (ready(den)) {
    ctx.drawImage(den, 916, GROUND - 129, 146, 134);
    return;
  }
  ctx.save();
  ctx.translate(988, GROUND);
  shape(ctx, "M-66 0 Q-72 -66 -40 -95 Q0 -133 44 -95 Q72 -66 68 0Z", "#a99d87", INK, 3);
  shape(ctx, "M-33 0 Q-40 -42 -22 -62 Q5 -86 27 -61 Q43 -39 36 0Z", "#58584c", INK, 3);
  ctx.restore();
}

function cutout(ctx, image, height) {
  const width = height * image.naturalWidth / image.naturalHeight;
  ctx.drawImage(image, -width / 2, -height, width, height);
}

function drawRunnerSprite(ctx, image, kind, height, stride, moving) {
  const { body, legs, floor } = RUNNER_PARTS[kind];
  const scale = height / image.naturalHeight;
  ctx.save();
  ctx.scale(kind === "fox" ? -scale : scale, scale);
  ctx.translate(-image.naturalWidth / 2, -floor);
  if (moving) {
    for (const { mask, x, y, swing } of legs) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(stride * swing);
      ctx.translate(-x, -y);
      ctx.clip(mask);
      ctx.drawImage(image, 0, 0);
      ctx.restore();
    }
    ctx.clip(body);
  }
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

function drawHero(ctx, step) {
  shape(ctx, `M-11 -27 L${-13 + step} -4 L${-21 + step} -4 M9 -27 L${10 - step} -4 L${18 - step} -4`, null, "#384d50", 9);
  shape(ctx, "M-21 -22 L-19 -49 Q0 -62 18 -49 L22 -22 Q2 -15 -21 -22Z", "#4d816d", INK, 2.7);
  shape(ctx, "M16 -46 Q20 -36 31 -32", null, "#b57655", 8);
  ellipse(ctx, 0, -62, 18, 20, "#b57655");
  shape(ctx, "M-19 -59 Q-26 -79 -10 -85 Q5 -91 18 -80 L24 -72 Q1 -72 -5 -62 L-9 -70Z", "#3e322b", INK, 2);
  shape(ctx, "M-15 -50 Q2 -44 18 -52 L20 -46 L4 -41 L-14 -42 L-28 -37 L-23 -46Z", "#d9744a", "#9b4c36", 1.6);
  ellipse(ctx, 11, -63, 2, 2.6, "#302b28");
  shape(ctx, "M9 -55 Q14 -53 17 -56", null, "#713f31", 1.3);
}

function drawFox(ctx, step) {
  shape(ctx, "M-19 -22 Q-42 -13 -62 -35 Q-48 -42 -19 -35Z", "#cd693d", "#623a32", 2.5);
  shape(ctx, "M-45 -24 Q-57 -27 -62 -35 Q-54 -39 -42 -36 L-47 -31Z", "#fff0cc");
  shape(ctx, `M-17 -22 L${-20 + step} -4 L${-14 + step} -4 M13 -19 L${14 - step} -4 L${22 - step} -4`, null, "#563c33", 6);
  shape(ctx, "M-31 -27 Q-32 -45 0 -42 Q8 -52 13 -53 L14 -74 L27 -60 L37 -70 L39 -49 L55 -37 Q44 -24 30 -26 Q5 -11 -22 -19Z", "#d57543", "#623a32", 2.5);
  shape(ctx, "M21 -45 Q36 -42 51 -38 Q42 -28 30 -28 L18 -33Z", "#ffedc8");
  ellipse(ctx, 53, -38, 3, 3.1, "#4c332e");
  ellipse(ctx, 34, -47, 2.1, 2.4, "#4c332e");
}

function drawAnimal(ctx, index) {
  const bodies = ["#f0d4be", "#f5ca67", "#c49a78"];
  const body = bodies[index];
  if (index === 0) {
    shape(ctx, "M-7 -22 Q-15 -39 -10 -47 Q-3 -52 3 -30 Q4 -52 10 -49 Q17 -44 11 -22Z", body, "#725144", 2.2);
    shape(ctx, "M-7 -42 L-2 -28 M9 -42 L8 -28", null, "#cb8c83", 2);
    ellipse(ctx, -15, -11, 8, 7, "#fff6db");
  }
  if (index === 2) {
    ellipse(ctx, -14, -23, 7, 8, "#a67760");
    ellipse(ctx, 13, -26, 7, 8, "#a67760");
  }
  shape(ctx, "M-18 -9 Q-20 -22 -9 -25 Q4 -32 15 -21 Q25 -15 19 -7 Q15 0 5 -2 L-8 -2 Q-15 -1 -18 -9Z", body, "#725144", 2.2);
  if (index === 1) {
    shape(ctx, "M19 -17 L28 -13 L19 -10Z", "#dc8047", "#8f5637", 1.3);
    shape(ctx, "M-8 -14 Q-2 -7 6 -11", null, "#c58b45", 1.7);
  }
  ellipse(ctx, 10, -17, 2, 2.4, "#51362d");
  if (index !== 1) ellipse(ctx, 18, -12, 2.4, 1.7, "#8d514c");
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const drawLandscape = landscape();
  const images = {
    den: load(ART.den),
    heroes: { girl: load(ART.heroes.girl), boy: load(ART.heroes.boy) },
    fox: load(ART.fox),
    dragon: load(ART.dragon),
    animals: ART.animals.map(({ path, height }) => ({ image: load(path), height })),
  };

  function animalAt(animal, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const { image, height } = images.animals[animal.index];
    if (ready(image)) cutout(ctx, image, height);
    else drawAnimal(ctx, animal.index);
    ctx.restore();
  }

  function runner(actor, role, time) {
    const isHero = role === "hero";
    const stride = actor.moving ? Math.sin(time * (isHero ? 25 : 15)) : 0;
    const step = stride * 6;
    ellipse(ctx, actor.x, GROUND + 1, role === "hero" ? 24 : 30, 6, "#4c4b352d");
    ctx.save();
    ctx.translate(actor.x, GROUND - Math.abs(step) * .35);
    ctx.scale(actor.facing, 1);
    const sprite = isHero ? images.heroes[actor.hero] : images.fox;
    if (ready(sprite)) drawRunnerSprite(ctx, sprite, isHero ? actor.hero : "fox", isHero ? 98 : 69, stride, actor.moving);
    else if (isHero) drawHero(ctx, step);
    else drawFox(ctx, step);
    if (actor.carrying) {
      animalAt(actor.carrying, role === "hero" ? 27 : 52, role === "hero" ? -28 : -22, .7);
    }
    ctx.restore();
  }

  function drawDragon(dragon) {
    const safe = dragon.status === "safe";
    const x = safe ? 90 : dragon.x;
    const y = safe ? GROUND - 99 : GROUND;
    if (!safe) ellipse(ctx, x, y + 1, 30, 6, "#36598238");
    ctx.save();
    ctx.translate(x, y);
    if (ready(images.dragon)) cutout(ctx, images.dragon, safe ? 65 : 77);
    else shape(ctx, "M0 -64 L25 -34 L0 -4 L-25 -34Z", "#91c9ec", "#3c5d9a", 4);
    ctx.restore();
  }

  return (round) => {
    drawLandscape(ctx, round.player.x);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    drawBase(ctx);
    drawDen(ctx, images.den);
    let savedIndex = 0;
    for (const animal of round.animals) {
      if (animal.status === "waiting") animalAt(animal, animal.x, GROUND + 1);
      if (animal.status === "saved") {
        animalAt(animal, 45 + savedIndex * 42, GROUND + 36, .8);
        savedIndex += 1;
      }
    }
    drawDragon(round.dragon);
    runner(round.fox, "fox", round.time);
    if (round.player.hero) runner(round.player, "hero", round.time);
  };
}
