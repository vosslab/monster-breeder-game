import {
  CONTRACTS,
  coreForRound,
  openingMatch,
  openingTraits,
  spotlightCount,
  totalScore,
  ROUNDS_PER_GAME,
  phenotypeKey,
  availablePairs,
  boardsForPair,
  createNewGame,
  meetsContract,
  rollUnheld,
  scoreContract,
  selectPair,
  toggleHeld,
  type Contract,
  type Offspring,
  type GameState,
  type Pair,
} from "./game";
import {
  genotypeLabel,
  type RoundGenotype,
  EXTRA_TRAITS,
  genome,
  CORE_LOCI,
  phenotypeFor,
  createPunnettBoard,
  type Genotype,
  type Locus,
} from "./genetics";
import { clearGame, loadGame, saveGame } from "./save";

const theme = document.querySelector("#theme");
if (theme instanceof HTMLButtonElement) {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const isDark = (): boolean =>
    root.style.colorScheme === "dark" || (!root.style.colorScheme && system.matches);
  const syncThemeButton = (): void => {
    const label = isDark() ? "Switch to light mode" : "Switch to dark mode";
    theme.title = label;
    theme.setAttribute("aria-label", label);
    theme.classList.toggle("show-sun", isDark());
  };
  syncThemeButton();
  system.addEventListener("change", syncThemeButton);
  theme.addEventListener("click", () => {
    const scheme = isDark() ? "light" : "dark";
    root.style.colorScheme = scheme;
    syncThemeButton();
    try {
      localStorage.setItem("monster-yahtzee-theme", scheme);
    } catch {
      // Keep the selected appearance for this session.
    }
  });
}

const resetDialog = document.querySelector("#reset-confirmation");
if (resetDialog instanceof HTMLDialogElement) {
  document.querySelector("#reset-game")?.addEventListener("click", () => resetDialog.showModal());
  document.querySelector("#confirm-reset")?.addEventListener("click", restartGame);
}

function restartGame(): void {
  clearGame();
  apply(createNewGame(), "A fresh scorecard is waiting.");
}

const loaded = loadGame();
let state: GameState = loaded.kind === "saved" ? loaded.game.state : createNewGame();
let message =
  loaded.kind === "invalid"
    ? "This saved game is not usable. Start a fresh scorecard."
    : loaded.kind === "empty"
      ? "Choose a pair to set the odds for this round."
      : "Your saved scorecard is ready.";
if (loaded.kind === "empty") save();
let newDieIndexes = new Set<number>();
let focusTarget: string | undefined;

const traitMarks = {
  E: "🌀",
  F: "🧶",
  G: "💧",
  H: "💪",
  I: "❄️",
  J: "⚡",
  K: "🌙",
  L: "🍃",
  M: "🫧",
  N: "👀",
  O: "🌱",
  P: "🌵",
  Q: "🎵",
  R: "🍂",
  S: "🌶️",
  T: "〰️",
  U: "🎨",
  V: "🐚",
  W: "🍯",
  X: "✨",
  Y: "💨",
  Z: "💫",
} satisfies Record<keyof typeof EXTRA_TRAITS, string>;
function phenotypeIcon(die: Offspring): string {
  const active = coreForRound(state.round, state.opening);
  const body = active.includes("A") ? die.phenotype.color : "purple";
  const horns = active.includes("B") && die.phenotype.horns ? "-horns" : "";
  const wings = active.includes("C") && die.phenotype.wings ? "-wings" : "";
  const marks = state.extras
    .filter((locus) => die.genotype[locus] === locus.toLowerCase().repeat(2))
    .map(
      (locus, index) =>
        `<text x="${14 + index * 29}" y="122" font-size="21" text-anchor="middle">${traitMarks[locus]}</text>`,
    )
    .join("");
  return `<svg class="monster" viewBox="0 0 128 128" aria-hidden="true"><use href="monsters.svg#${body}${horns}${wings}"></use>${active.includes("D") && die.phenotype.bumpy ? '<use href="monsters.svg#bumps"></use>' : ""}${marks}</svg>`;
}

function monsterIcon(genotype: Genotype): string {
  return phenotypeIcon({ genotype, phenotype: phenotypeFor(genotype), held: false });
}

function genotypeText(genotype: RoundGenotype): string {
  return genotypeLabel(genotype);
}

function save(): void {
  if (!saveGame(state)) message = "This browser cannot save the scorecard.";
}

function apply(next: GameState, note: string, nextFocus?: string): void {
  newDieIndexes =
    next.rollNumber > state.rollNumber
      ? new Set(
          next.offspring.flatMap((die, index) =>
            state.offspring[index]?.held || state.offspring[index] === die ? [] : [index],
          ),
        )
      : new Set();
  state = next;
  message = note;
  focusTarget = nextFocus;
  save();
  render();
}

function genomeDetails(pair: Pair): string {
  if (!state.extras.length) return "";
  return `<details><summary>This round’s extra features</summary><p>Two recessive alleles express each listed trait. Hatchlings appear in roll order.</p><ul>${state.extras
    .map((locus) => {
      const calls = state.offspring.map((die) => die.genotype[locus]);
      return `<li><strong>${EXTRA_TRAITS[locus]}</strong> · ${pair.left[locus]} × ${pair.right[locus]} · ${createPunnettBoard(locus, pair.left[locus], pair.right[locus]).cells.filter((cell) => cell.genotype === locus.toLowerCase().repeat(2)).length * 25}%${calls.length ? " · " + calls.join(" / ") : ""}</li>`;
    })
    .join("")}</ul></details>`;
}

function coreLabel(genotype: RoundGenotype): string {
  return coreForRound(state.round, state.opening)
    .map((locus) => genotype[locus])
    .join(" ");
}

function geneBoard(pair: Pair, gene: Locus): string {
  const board = createPunnettBoard(gene, pair.left[gene], pair.right[gene]);
  const rows = board.rows
    .map(
      (allele, index) =>
        `<tr><th>${allele}</th>${board.cells
          .filter((cell) => cell.row === index)
          .map((cell) => `<td>${cell.genotype}</td>`)
          .join("")}</tr>`,
    )
    .join("");
  const name =
    gene === "A" ? "Body color" : gene === "B" ? "Horns" : gene === "C" ? "Wings" : "Coat";
  const label =
    gene === "A" ? "Purple" : gene === "B" ? "Horns" : gene === "C" ? "Wings" : "Smooth coat";
  return `<section class="gene-board"><h3>${name}</h3><table><caption>${label} is dominant</caption><thead><tr><th></th>${board.columns.map((allele) => `<th>${allele}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></section>`;
}

function pairCard(pair: Pair): string {
  const selected = state.selectedPairId === pair.id ? " selected" : "";
  const selectable = state.rollNumber === 0;
  const recessiveTraits = { A: "green", B: "hornless", C: "wingless", D: "bumpy" };
  const boards = boardsForPair(pair.id);
  const odds = coreForRound(state.round, state.opening).map((locus) => {
    const board = boards[CORE_LOCI.indexOf(locus)]!;
    const recessive = board.locus.toLowerCase().repeat(2);
    const matches = board.cells.filter((cell) => cell.genotype === recessive).length;
    return `${matches * 25}% ${recessiveTraits[locus]}`;
  });
  if (state.round === 1) {
    odds.splice(0, odds.length, `${openingChance(pair) * 100}% chance of matching both traits`);
  }
  return `<button class="pair${selected}" data-pair="${pair.id}" type="button" ${selectable ? "" : "disabled"}><span class="pair-monsters">${monsterIcon(pair.left)}${monsterIcon(pair.right)}</span><span>Breeding pair</span><strong>${coreLabel(pair.left)} x ${coreLabel(pair.right)}</strong><small>${odds.join(" / ")}</small></button>`;
}

function dieCard(die: Offspring, index: number): string {
  const held = die.held ? " held" : "";
  const fresh = newDieIndexes.has(index) ? " new" : "";
  const canHold = state.phase === "rolling" && state.rollNumber < 3;
  const phenotype = [
    ...(die.genotype.A ? [die.phenotype.color] : []),
    ...(die.genotype.B ? [die.phenotype.horns ? "horned" : "no horns"] : []),
    ...(die.genotype.C ? [die.phenotype.wings ? "winged" : "no wings"] : []),
    ...(die.genotype.D ? [die.phenotype.bumpy ? "bumpy" : "smooth"] : []),
  ].join(", ");
  return `<button class="offspring${held}${fresh}" data-die="${index}" type="button" aria-pressed="${die.held}" ${canHold ? "" : "disabled"}><span class="sr-only">${die.held ? "Release" : "Hold"} ${genotypeText(die.genotype)}</span>${phenotypeIcon(die)}<strong>${[phenotype, ...state.extras.filter((locus) => die.genotype[locus] === locus.toLowerCase().repeat(2)).map((locus) => EXTRA_TRAITS[locus])].join(", ")}</strong><small>${coreLabel(die.genotype)}</small>${state.round === 1 && matchesChallenge(die) ? "<b class=match>Goal match</b>" : ""}<em>${die.held ? "Held" : "Reroll"}</em></button>`;
}

function contractProgress(contract: Contract): string {
  const dice = state.offspring;
  if (dice.length !== 5) return `Worth ${contract.points} points`;
  const count = (matches: (die: Offspring) => boolean): number => dice.filter(matches).length;
  const genotypes = dice.map((die) => genotypeText(die.genotype));
  const phenotypes = dice.map(phenotypeKey);
  switch (contract.id) {
    case "feature-trio":
    case "feature-herd":
    case "green-specialists":
      return `${spotlightCount(dice, state.extras[0]!, contract.id === "green-specialists")}/${contract.id === "feature-herd" ? 5 : 3} matching`;
    case "purple-parade":
      return `${count((die) => die.phenotype.color === "purple")}/5 purple`;
    case "horn-club":
      return `${count((die) => die.phenotype.horns)}/5 horned`;
    case "green-trio":
      return `${count((die) => die.phenotype.color === "green")}/3 green`;
    case "flying-greens":
      return `${count((die) => die.phenotype.color === "green" && die.phenotype.wings)}/3 flying green`;
    case "flightless-herd":
      return `${count((die) => die.genotype.C === "cc")}/5 wingless`;
    case "full-house":
      return `${new Set(phenotypes).size} phenotype groups`;
    case "monster-zoo":
      return `${new Set(phenotypes).size}/5 distinct phenotypes`;
    case "identical-quintuplets":
      return `${Math.max(...genotypes.map((genotype) => count((die) => genotypeText(die.genotype) === genotype)))}/5 matching genotypes`;
    case "triple-recessive":
      return dice.some(
        ({ genotype }) => genotype.A === "aa" && genotype.B === "bb" && genotype.C === "cc",
      )
        ? "Triple recessive found"
        : "Need one aabbcc";
    case "opening-challenge":
      return `${count(matchesChallenge)}/3 matching`;
  }
}

function scorecard(): string {
  return CONTRACTS.filter(
    (contract) =>
      state.round >= 3 ||
      !["flightless-herd", "flying-greens", "triple-recessive"].includes(contract.id),
  )
    .sort((left, right) => left.points - right.points)
    .map((contract) => {
      const result = state.results[contract.id];
      const earned = result === "fulfilled" ? contract.points : 0;
      const used = result !== undefined;
      const possible =
        state.offspring.length === 5 &&
        meetsContract(contract.id, state.offspring, state.extras[0], state.opening);
      const enabled = state.offspring.length === 5 && !used;
      return `<li class="contract${used ? " used" : ""}"><div><strong>${contract.name}</strong><span>${contract.description}</span><small>${used ? `Scored ${earned} points` : contractProgress(contract)}</small></div><button data-score="${contract.id}" type="button" ${enabled ? "" : "disabled"}>${used ? `${earned} points` : possible ? `${contract.points} points` : "Scratch 0"}</button></li>`;
    })
    .join("");
}

function bind(root: HTMLElement): void {
  root
    .querySelectorAll<HTMLButtonElement>("[data-pair]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        apply(
          selectPair(state, button.dataset.pair!),
          "Pair chosen. The Punnett squares show the odds.",
          `[data-pair="${button.dataset.pair}"]`,
        ),
      ),
    );
  root
    .querySelectorAll<HTMLButtonElement>("[data-die]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        apply(
          toggleHeld(state, Number(button.dataset.die)),
          button.getAttribute("aria-pressed") === "true"
            ? "Monster released for replacement."
            : "Monster held for the next roll.",
          `[data-die="${button.dataset.die}"]`,
        ),
      ),
    );
  root
    .querySelector<HTMLButtonElement>("[data-roll]")
    ?.addEventListener("click", () =>
      apply(
        rollUnheld(state),
        state.rollNumber === 0
          ? "Five offspring hatched. Hold the ones you want to keep."
          : state.rollNumber === 2
            ? "Final roll complete. Choose a matching contract."
            : "Unheld monsters were replaced.",
      ),
    );
  root.querySelectorAll<HTMLButtonElement>("[data-score]").forEach((button) =>
    button.addEventListener("click", () => {
      const contract = CONTRACTS.find((item) => item.id === button.dataset.score)!;
      apply(
        scoreContract(state, contract.id),
        `${contract.name} scored for ${meetsContract(contract.id, state.offspring, state.extras[0], state.opening) ? contract.points : 0} points.`,
      );
    }),
  );
  root.querySelector<HTMLButtonElement>("[data-restart]")?.addEventListener("click", restartGame);
}

function matchesChallenge(die: Offspring): boolean {
  return state.opening.every((locus) => openingMatch(locus, die.genotype));
}

function openingChance(pair: Pair): number {
  return state.opening.reduce((chance, locus) => {
    const board = createPunnettBoard(locus, pair.left[locus], pair.right[locus]);
    return (
      (chance *
        board.cells.filter((cell) => openingMatch(locus, { [locus]: cell.genotype })).length) /
      4
    );
  }, 1);
}

function chanceToFinish(needed: number, dice: number, matchChance: number): number {
  if (needed <= 0) return 1;
  if (needed > dice) return 0;
  return (
    matchChance * chanceToFinish(needed - 1, dice - 1, matchChance) +
    (1 - matchChance) * chanceToFinish(needed, dice - 1, matchChance)
  );
}

function featuredTraits(): string {
  const genes = coreForRound(state.round, state.opening).map(
    (locus) => ({ A: "Body color", B: "horns", C: "wings", D: "coat" })[locus],
  );
  if (state.extras[0]) genes.push("spotlight: " + EXTRA_TRAITS[state.extras[0]]);
  return `${genes.length} genes · ${genes.join(", ")}`;
}
function guidedRound(pairs: readonly Pair[], pair?: Pair): string {
  const rolled = state.rollNumber > 0;
  const matches = state.offspring.filter(matchesChallenge).length;
  const remaining = 3 - state.rollNumber;
  const replacements = state.offspring.filter((die) => !die.held).length;
  const success = matches >= 3;
  const goal = monsterIcon(genome({ A: "aa", B: "Bb", C: "CC", D: "dd" }));
  const heldMatches = state.offspring.filter((die) => die.held && matchesChallenge(die));
  const lineup = success ? state.offspring.filter(matchesChallenge).slice(0, 3) : heldMatches;
  const clutch = rolled
    ? `<div class="clutch"><strong>${success ? "Opening challenge complete" : "Held for the next roll"}</strong>
    <div aria-hidden="true">${Array.from({ length: 3 }, (_, index) => {
      const die = lineup[index];
      return die ? phenotypeIcon(die) : '<i class="egg"></i>';
    }).join("")}</div></div>`
    : "";
  const forecast =
    pair && rolled && remaining && !success && replacements
      ? `<span>Chance to finish on this reroll: <strong>${Number((100 * chanceToFinish(3 - heldMatches.length, replacements, openingChance(pair))).toFixed(1))}%</strong></span>`
      : "";
  const instruction = !rolled
    ? "Choose the pair most likely to produce both target traits."
    : success
      ? "Your monsters meet the challenge. Collect your points to open the scorecard."
      : remaining === 0
        ? "The last roll is in. Continue to choose your own contracts next round."
        : !replacements
          ? "Release a monster to roll again."
          : "Click matching monsters to hold them, then reroll the others.";
  const pairsView = !rolled
    ? `<section class="pair-picker"><h3>Choose parents</h3><div>${pairs.map(pairCard).join("")}</div></section>`
    : "";
  const boards =
    !rolled && pair
      ? `<details class="squares"><summary>Compare the Punnett squares</summary><div>${coreForRound(
          state.round,
          state.opening,
        )
          .map((gene) => geneBoard(pair, gene))
          .join("")}</div>${genomeDetails(pair)}</details>`
      : "";
  const action =
    success || remaining === 0
      ? `<button class="roll" data-score="opening-challenge">${success ? `Collect ${CONTRACTS.find((contract) => contract.id === "opening-challenge")!.points} points` : "Continue with 0 points"}</button>`
      : pair
        ? `<button data-roll class="roll" ${rolled && !replacements ? "disabled" : ""}>${rolled ? `Reroll ${replacements} monster${replacements === 1 ? "" : "s"}` : "Roll five offspring"}</button>`
        : "";
  return `<header><h1>Monster <span>Yahtzee</span></h1><strong>Round 1 of ${ROUNDS_PER_GAME}</strong></header>
    <section class="play guide"><div class="goal">${goal}<div><p>First breeding challenge</p><h2>Breed 3 monsters: ${state.opening.map((locus) => openingTraits[locus]).join(" and ")}</h2></div></div>
    <div class="guide-status" aria-live="polite"><strong>${matches} of 3 matching</strong> &middot; ${rolled ? `${remaining} rerolls remaining` : "3 rolls available"}</div>

    <p>${featuredTraits()}</p><p class="guide-hint">${instruction}</p>${pairsView}${boards}${clutch}
    ${rolled ? `<div class="offspring-grid">${state.offspring.map(dieCard).join("")}</div>` : ""}
    ${action ? `<div class="actions">${action}${forecast}</div>` : ""}</section>`;
}

function render(): void {
  const root = document.querySelector<HTMLElement>("#game");
  if (root === null) throw new Error("Game root is missing.");
  if (state.phase === "game-over") {
    root.innerHTML = `<main class="end"><p class="eyebrow">Final score</p><h1>${totalScore(state)} points</h1><p>You filled every genetics contract in ${ROUNDS_PER_GAME} rounds.</p><ol class="final-scorecard">${scorecard()}</ol><button data-restart type="button">Play again</button></main>`;
    bind(root);
    return;
  }
  const pairs = availablePairs(state);
  const pair = pairs.find((candidate) => candidate.id === state.selectedPairId);
  const scoring = state.phase === "score";
  const start = state.phase === "choose-pair";
  root.innerHTML =
    state.round === 1
      ? guidedRound(pairs, pair)
      : `<header><div><p class="eyebrow">Mendelian monster dice</p><h1>Monster <span>Yahtzee</span></h1></div><div class="round"><strong>Round ${state.round} of ${ROUNDS_PER_GAME}</strong><span>${totalScore(state)} points</span></div></header><main class="layout"><aside class="scorecard"><h2>Contract scorecard</h2><p>After any roll, score a matching contract or take zero points.</p><ol>${scorecard()}</ol></aside><section class="play"><div class="intro"><h2>${scoring ? "Choose a contract" : `Roll ${state.rollNumber} of 3`}</h2><p>${message}</p></div><section class="pair-picker"><h3>Choose this round's parents</h3><p>${featuredTraits()}</p><div>${pairs.map(pairCard).join("")}</div></section><section class="offspring-grid" aria-label="Five potential offspring">${state.offspring.map(dieCard).join("")}</section><div class="actions"><button class="roll" data-roll type="button" ${state.phase !== "rolling" || scoring ? "disabled" : ""}>${state.rollNumber === 0 ? "Roll five offspring" : state.rollNumber < 3 ? `Reroll unheld (${3 - state.rollNumber} remaining)` : "Choose a contract"}</button>${start ? "<span>Choose a pair to begin this round.</span>" : scoring ? "<span>Score a category to start the next round.</span>" : "<span>Click a monster to hold or release it. Rerolls generate replacement offspring.</span>"}</div>${
          pair === undefined
            ? ""
            : `<section class="squares"><h2>Punnett squares</h2><p>Each replacement samples one cell from every independently assorted gene.</p><div>${coreForRound(
                state.round,
                state.opening,
              )
                .map((gene) => geneBoard(pair, gene))
                .join("")}</div>${genomeDetails(pair)}</section>`
        }</section></main>`;
  bind(root);
  if (focusTarget !== undefined) {
    root.querySelector<HTMLElement>(focusTarget)?.focus();
    focusTarget = undefined;
  }
}

render();
