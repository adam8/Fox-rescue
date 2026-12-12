import { createRenderer } from "./art.js";

const COUNTDOWN_SECONDS = 10;
const PLAYER_SPEED = 305;
const FOX_SPEED = 32;
const FOX_DRAGON_SPEED = 20;
const FOX_CARRY_SPEED = 53;
const CONTACT = 25;
const DRAGON_FOLLOW_DISTANCE = 35;
// The dragon's wings and tail can meet the fox before their centers get close.
const FOX_DRAGON_CONTACT = 120;
const BASE_EDGE = 151;
const DEN_ENTRANCE = 991;
// Separate the starting areas so sprites stay clear and the dragon is reachable before the fox.
const ANIMAL_START_AREAS = [[220, 305], [370, 450], [530, 610]];
const DRAGON_START_AREA = [680, 775];

const field = document.querySelector("#field");
const render = createRenderer(field);
const overlay = document.querySelector("#overlay");
const card = document.querySelector("#card");
const celebration = document.querySelector("#celebration");
const countdown = document.querySelector("#countdown");
const message = document.querySelector("#message");
const detail = document.querySelector("#detail");
const heroInstructions = detail.textContent;
const heroes = document.querySelector("#heroes");
const heroChoices = [...heroes.querySelectorAll(".hero-choice")];
const roundActions = document.querySelector("#round-actions");
const start = document.querySelector("#start");
const changeHero = document.querySelector("#change-hero");
const action = document.querySelector("#action");
const score = document.querySelector("#score");
const scorePanel = score.closest(".score");
const dragonLabel = document.querySelector("#dragon-status");
const announcement = document.querySelector("#announcement");
const buttons = [...document.querySelectorAll(".direction")];
const held = new Map();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const movementKeys = new Map([["ArrowLeft", -1], ["KeyA", -1], ["ArrowRight", 1], ["KeyD", 1]]);
const dragonLabels = {
  waiting: "Dragon at risk",
  following: "Dragon following",
  safe: "Dragon safe",
  caught: "Dragon caught",
};

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function newRound(phase, hero = null) {
  const availableAnimals = [0, 1, 2];
  const animals = ANIMAL_START_AREAS.map(([min, max]) => {
    const [index] = availableAnimals.splice(randomBetween(0, availableAnimals.length - 1), 1);
    return { x: randomBetween(min, max), index, status: "waiting" };
  });
  return {
    phase,
    remaining: COUNTDOWN_SECONDS,
    player: { x: 103, facing: 1, carrying: null, moving: false, hero },
    fox: { x: 958, facing: -1, carrying: null, moving: false },
    dragon: { x: randomBetween(...DRAGON_START_AREA), status: "waiting" },
    animals,
    saved: 0,
    time: 0,
  };
}

let round = newRound("ready");
let lastFrame = null;
let displayedNumber = null;

function clearInput() {
  held.clear();
  for (const button of buttons) button.classList.remove("is-held");
}

function pop(element, from = 1, peak = 1.13) {
  if (reducedMotion.matches) return;
  element.animate([{ scale: from }, { scale: peak, offset: .42 }, { scale: 1 }], {
    duration: 340,
    easing: "ease-out",
  });
}

function celebrate() {
  if (reducedMotion.matches) return;
  const colors = ["#e27595", "#a984cb", "#f2c24d", "#65a885", "#77a8d9"];
  const pieces = Array.from({ length: 25 }, (_, index) => {
    const piece = document.createElement("span");
    piece.style.setProperty("--left", `${2 + index * 4}%`);
    piece.style.setProperty("--color", colors[index % colors.length]);
    piece.style.setProperty("--delay", `${(index * 37) % 320}ms`);
    piece.style.setProperty("--duration", `${1150 + (index * 139) % 650}ms`);
    piece.style.setProperty("--drift", `${(index % 2 ? 1 : -1) * (8 + index % 11)}px`);
    piece.style.setProperty("--spin", index % 2 ? "300deg" : "-270deg");
    return piece;
  });
  celebration.replaceChildren(...pieces);
}

function updateHeldButtons() {
  const direction = [...held.values()].at(-1);
  for (const button of buttons) {
    button.classList.toggle("is-held", direction === Number(button.dataset.direction));
  }
}

function setInput(id, direction) {
  if (round.phase !== "playing" && round.phase !== "countdown") return;
  held.set(id, direction);
  updateHeldButtons();
}

function clearOneInput(id) {
  held.delete(id);
  updateHeldButtons();
}

for (const button of buttons) {
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setInput(event.pointerId, Number(button.dataset.direction));
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, (event) => clearOneInput(event.pointerId));
  }
  button.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) setInput(event.code, Number(button.dataset.direction));
  });
}
window.addEventListener("keydown", (event) => {
  const direction = movementKeys.get(event.code);
  if (!direction) return;
  event.preventDefault();
  if (!event.repeat) setInput(event.code, direction);
});
window.addEventListener("keyup", (event) => clearOneInput(event.code));
window.addEventListener("blur", clearInput);
window.addEventListener("resize", clearInput);
document.addEventListener("visibilitychange", () => {
  clearInput();
  lastFrame = null;
});

function startRound(hero) {
  clearInput();
  if (round.phase === "ready") {
    round.phase = "countdown";
    round.player.hero = hero;
  } else {
    round = newRound("countdown", hero);
  }
  lastFrame = null;
  displayedNumber = null;
  score.textContent = "0 / 3";
  delete card.dataset.result;
  celebration.replaceChildren();
  setDragonStatus("waiting");
  announcement.textContent = "Get ready. Ten seconds until the round starts.";
  heroes.hidden = true;
  roundActions.hidden = true;
  detail.hidden = true;
  overlay.hidden = false;
  countdown.hidden = false;
  updateCountdown();
}

for (const choice of heroChoices) {
  choice.addEventListener("click", () => startRound(choice.dataset.hero));
}
start.addEventListener("click", () => startRound(round.player.hero));
changeHero.addEventListener("click", () => {
  clearInput();
  round = newRound("ready");
  score.textContent = "0 / 3";
  delete card.dataset.result;
  celebration.replaceChildren();
  setDragonStatus("waiting");
  announcement.textContent = "";
  message.textContent = "Choose your hero";
  detail.textContent = heroInstructions;
  roundActions.hidden = true;
  heroes.hidden = false;
  heroChoices[0].focus({ preventScroll: true });
});

function updateCountdown() {
  const number = Math.max(1, Math.ceil(round.remaining));
  if (displayedNumber === number) return;
  displayedNumber = number;
  countdown.textContent = number;
  countdown.toggleAttribute("data-final", number === 1);
  pop(countdown, .78, 1.12);
  message.hidden = number !== 1;
  if (number === 1) {
    message.textContent = "The foxes are arriving!";
    announcement.textContent = message.textContent;
  }
}

function finish(result) {
  const won = result === "won";
  round.phase = won ? "won" : "lost";
  round.player.moving = false;
  round.fox.moving = false;
  clearInput();
  for (const button of buttons) button.disabled = true;
  countdown.hidden = true;
  message.hidden = false;
  message.textContent = {
    won: "Everyone is safe!",
    dragon: "The dragon was caught!",
    animal: "The fox got away!",
  }[result];
  detail.hidden = false;
  detail.textContent = {
    won: "All three animals and the Diamond Dragon made it home.",
    dragon: "The fox touched the Diamond Dragon. Reach your friend first!",
    animal: "Catch the fox before it reaches the den.",
  }[result];
  action.textContent = won ? "Play again" : "Try again";
  roundActions.hidden = false;
  overlay.hidden = false;
  card.dataset.result = result;
  pop(card, .94, 1.04);
  if (won) celebrate();
  announcement.textContent = message.textContent;
  start.focus({ preventScroll: true });
}

function pickUp(animal) {
  animal.status = "player";
  round.player.carrying = animal;
}

function setDragonStatus(status) {
  round.dragon.status = status;
  dragonLabel.dataset.status = status;
  dragonLabel.textContent = dragonLabels[status];
  if (status === "following" || status === "safe") pop(dragonLabel);
}

function followHero(player, dragon, dt) {
  if (dragon.status === "waiting" && Math.abs(player.x - dragon.x) <= DRAGON_FOLLOW_DISTANCE) {
    setDragonStatus("following");
    announcement.textContent = "The Diamond Dragon is following you. Lead it to the safe base.";
  }
  if (dragon.status === "following") {
    const distance = player.x - dragon.x;
    const gap = Math.max(0, Math.abs(distance) - DRAGON_FOLLOW_DISTANCE);
    dragon.x += Math.sign(distance) * Math.min(gap, PLAYER_SPEED * dt);
  }
}

function updateRound(dt) {
  const { player, fox, dragon, animals } = round;
  const direction = [...held.values()].at(-1) ?? 0;
  const previousX = player.x;
  player.x = Math.max(42, Math.min(1038, player.x + direction * PLAYER_SPEED * dt));
  player.moving = player.x !== previousX;
  if (direction) player.facing = direction;
  followHero(player, dragon, dt);

  if (player.carrying && player.x <= BASE_EDGE) {
    player.carrying.status = "saved";
    player.carrying = null;
    round.saved += 1;
    score.textContent = `${round.saved} / ${animals.length}`;
    pop(scorePanel, .98, 1.15);
  }

  if (!player.carrying) {
    if (fox.carrying && Math.abs(player.x - fox.x) <= CONTACT + 4) {
      pickUp(fox.carrying);
      fox.carrying = null;
      announcement.textContent = "You freed an animal! Bring it to the safe base.";
    } else {
      const waitingAnimal = animals.find((animal) => animal.status === "waiting" && Math.abs(player.x - animal.x) <= CONTACT);
      if (waitingAnimal) pickUp(waitingAnimal);
    }
  }

  const target = animals.reduce((nearest, animal) => {
    if (animal.status !== "waiting") return nearest;
    if (!nearest || Math.abs(fox.x - animal.x) < Math.abs(fox.x - nearest.x)) return animal;
    return nearest;
  }, null);

  const dragonExposed = dragon.status !== "safe";
  const pursueDragon = dragonExposed && (!target || Math.abs(fox.x - dragon.x) < Math.abs(fox.x - target.x));
  const destination = fox.carrying ? DEN_ENTRANCE : (pursueDragon ? dragon.x : target?.x ?? DEN_ENTRANCE);
  const distance = destination - fox.x;
  const speed = fox.carrying ? FOX_CARRY_SPEED : (pursueDragon ? FOX_DRAGON_SPEED : FOX_SPEED);
  const step = Math.sign(distance) * Math.min(Math.abs(distance), speed * dt);
  fox.x += step;
  fox.moving = step !== 0;
  if (step) fox.facing = Math.sign(step);

  if (dragonExposed && Math.abs(fox.x - dragon.x) <= FOX_DRAGON_CONTACT) {
    setDragonStatus("caught");
    finish("dragon");
    return;
  }
  if (dragon.status === "following" && dragon.x <= BASE_EDGE) {
    setDragonStatus("safe");
    announcement.textContent = "The Diamond Dragon is safe at the base.";
  }
  if (round.saved === animals.length && dragon.status === "safe") {
    finish("won");
  } else if (fox.carrying && fox.x >= DEN_ENTRANCE) {
    finish("animal");
  } else if (!fox.carrying && !pursueDragon && target && Math.abs(fox.x - target.x) <= CONTACT - 3) {
    fox.carrying = target;
    target.status = "fox";
    announcement.textContent = "The fox grabbed an animal! Catch it before the den.";
  }
}

function frame(timestamp) {
  const dt = lastFrame === null ? 0 : Math.min((timestamp - lastFrame) / 1000, 0.1);
  lastFrame = timestamp;
  round.time += dt;
  if (round.phase === "countdown") {
    round.remaining -= dt;
    if (round.remaining <= 0) {
      round.phase = "playing";
      overlay.hidden = true;
      for (const button of buttons) button.disabled = false;
      announcement.textContent = "Go! Reach the Diamond Dragon and lead it home.";
    } else {
      updateCountdown();
    }
  } else if (round.phase === "playing") {
    updateRound(dt);
  }
  render(round);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
