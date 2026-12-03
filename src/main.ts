import {
  activeLoci,
  allContracts,
  availablePairs,
  chanceToFinish,
  continueToNextRound,
  contractProgress,
  createNewGame,
  getPair,
  getRound,
  getTurnActions,
  isOpening,
  matchesOpening,
  openingChance,
  openingTargets,
  rollUnheld,
  ROLLS_PER_ROUND,
  roundContracts,
  scoreContract,
  selectPair,
  toggleHeld,
  totalScore,
  type Contract,
  type GameState,
  type Offspring,
  type Pair,
} from "./game";
import {
  allelePairLabel,
  createPunnettBoard,
  geneLabel,
  OUTCOME_LABELS,
  phenotypeFor,
  phenotypeLabel,
  type Genotype,
  type Locus,
  type Phenotype,
  type RoundGenotype,
} from "./genetics";
import { contractArtwork, portrait, traitIcon } from "./monster_art";
import { loadGame, saveGame } from "./save";

const host = document.querySelector<HTMLElement>("#game");
const status = document.querySelector<HTMLElement>("#game-status");
if (host === null || status === null) throw new Error("Game root is missing.");
const gameHost: HTMLElement = host;
const liveStatus: HTMLElement = status;

const theme = document.querySelector<HTMLButtonElement>("#theme");
if (theme !== null) {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const isDark = (): boolean =>
    root.style.colorScheme === "dark" || (!root.style.colorScheme && system.matches);
  const sync = (): void => {
    const label = isDark() ? "Switch to light mode" : "Switch to dark mode";
    theme.title = label;
    theme.setAttribute("aria-label", label);
    theme.classList.toggle("show-sun", isDark());
  };
  sync();
  system.addEventListener("change", sync);
  theme.addEventListener("click", () => {
    root.style.colorScheme = isDark() ? "light" : "dark";
    sync();
    try {
      localStorage.setItem("monster-yahtzee-theme", root.style.colorScheme);
    } catch {
      /* session-only appearance */
    }
  });
}

const loaded = loadGame();
let state: GameState = loaded.kind === "saved" ? loaded.game.state : createNewGame();
let saveNotice = loaded.kind === "unavailable" ? "This browser cannot save progress." : "";
type TurnActions = ReturnType<typeof getTurnActions>;

function slot<T extends HTMLElement>(selector: string): T {
  const element = gameHost.querySelector<T>(selector);
  if (element === null) throw new Error(`Missing game slot ${selector}.`);
  return element;
}

const turnView = slot("[data-turn]");
const header = slot(".game-header");
const roundCompleteView = slot(".round-complete");
const finalView = slot("[data-final]");
const turnHeading = slot("[data-turn-heading]");
const roundCompleteHeading = slot("#round-complete-title");
const finalHeading = slot("[data-final-heading]");
const continueButton = slot<HTMLButtonElement>("[data-continue-round]");
const parentGroup = slot(".pair-picker");
const squares = slot<HTMLDetailsElement>(".squares");
const locusSelect = slot<HTMLSelectElement>("[data-locus]");
const offspringGrid = slot(".offspring-grid");
const rollButton = slot<HTMLButtonElement>("[data-roll]");
const rollHint = slot("#roll-hint");

const profiles = {
  mixed: ["Mixed", "Varied inheritance"],
  recessive: ["Recessive", "More recessive traits"],
  focused: ["Focused", "Two possible sets of traits"],
} as const;

function announce(message: string): void {
  liveStatus.textContent = saveNotice ? `${message} ${saveNotice}` : message;
}

function persist(): void {
  saveNotice = saveGame(state) ? "" : "This browser cannot save progress.";
}

function parentMarkup(
  genotype: Genotype,
  loci: readonly Locus[],
  pairId: Pair["id"],
  side: "left" | "right",
): string {
  const displayed = Object.fromEntries(
    loci.map((locus) => [locus, genotype[locus]]),
  ) as RoundGenotype;
  const alleles = loci
    .map(
      (locus) =>
        `<span><span class="sr-only">${geneLabel(locus)} </span><span>${allelePairLabel(genotype[locus])}</span></span>`,
    )
    .join(" ");
  return `<span>${portrait(phenotypeFor(displayed))}
    <span id="genotype-${pairId}-${side}" class="parent-genotype">
      <span class="sr-only">${side === "left" ? "Left" : "Right"} parent genotype.</span>
      ${alleles}
    </span>
  </span>`;
}

function pairMarkup(pair: Pair): string {
  const [name] = profiles[pair.id];
  return `<label class="pair">
    <input data-pair="${pair.id}" type="radio" name="parent-pair" value="${pair.id}" aria-labelledby="pair-${pair.id}" aria-describedby="odds-${pair.id} genotype-${pair.id}-left genotype-${pair.id}-right">
    <span class="pair-monsters"></span>
    <span class="pair-label"><strong id="pair-${pair.id}">${name}</strong><small id="odds-${pair.id}"></small></span>
  </label>`;
}

function selectedPair(): Pair | undefined {
  const { turn } = state;
  return turn.kind === "ready" || turn.kind === "rolled" ? getPair(state, turn.pairId) : undefined;
}

function updatePairPortraits(): void {
  const loci = activeLoci(state);
  for (const pair of availablePairs(state)) {
    const portraits = parentGroup.querySelector<HTMLElement>(
      `[data-pair="${pair.id}"] + .pair-monsters`,
    );
    if (portraits) {
      portraits.innerHTML = `${parentMarkup(pair.left, loci, pair.id, "left")}${parentMarkup(pair.right, loci, pair.id, "right")}`;
    }
  }
}

function updateLocusPicker(): void {
  const loci = activeLoci(state);
  const selected = loci.includes(locusSelect.value as Locus) ? locusSelect.value : loci[0];
  locusSelect.innerHTML = loci
    .map((locus) => `<option value="${locus}">${geneLabel(locus)}</option>`)
    .join("");
  if (selected) locusSelect.value = selected;
}

function updateSquares(pair: Pair): void {
  const locus = activeLoci(state).find((item) => item === locusSelect.value);
  if (locus === undefined) throw new Error("Choose a displayed trait family.");
  const board = createPunnettBoard(locus, pair.left, pair.right);
  const rows = board.rows
    .map(
      (row, index) =>
        `<tr><th scope="row">${row}</th>${board.cells
          .filter((cell) => cell.row === index)
          .map(
            (cell) =>
              `<td>${allelePairLabel(cell.genotype)}<br><small>${OUTCOME_LABELS[cell.outcome]}</small></td>`,
          )
          .join("")}</tr>`,
    )
    .join("");
  slot("[data-square-table]").innerHTML = `<table>
    <caption>${geneLabel(locus)} outcomes</caption>
    <thead><tr><td></td>${board.columns.map((column) => `<th scope="col">${column}</th>`).join("")}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function updateParents(actions: TurnActions): void {
  turnView.dataset.turn = state.turn.kind;
  turnView.toggleAttribute("data-last-hatch", actions.rollCount === ROLLS_PER_ROUND);
  const pair = selectedPair();
  parentGroup.toggleAttribute("data-locked", !actions.canSelectPair);
  for (const radio of parentGroup.querySelectorAll<HTMLInputElement>("[data-pair]")) {
    radio.checked = radio.value === pair?.id;
    radio.disabled = !actions.canSelectPair;
    radio.closest(".pair")?.classList.toggle("selected", radio.checked);
  }
  squares.hidden = pair === undefined;
}

function updateParentDescriptions(opening: boolean): void {
  const targets = openingTargets(state);
  for (const pair of availablePairs(state)) {
    const [, description] = profiles[pair.id];
    const chance = Math.round(openingChance(pair, targets) * 100);
    slot(`#odds-${pair.id}`).textContent = opening
      ? `${chance}% to match per hatchling`
      : description;
  }
}

function offspringMarkup(index: number): string {
  return `<article class="offspring">
    <button data-hold="${index}" type="button" aria-label="Hold offspring ${index + 1}" aria-pressed="false">
      <span data-portrait></span><strong>Hold</strong>
    </button>
    <span class="hold-state" data-hold-state hidden>Held</span>
    <span class="match" id="goal-match-${index}" hidden>Opening goal match</span>
    <p class="trait-summary" data-trait-summary></p>
    <details><summary>Inheritance details</summary><ul></ul></details>
  </article>`;
}

function traitSummary(phenotype: Partial<Phenotype>): string {
  return activeLoci(state)
    .map((locus) => {
      const outcome = phenotype[locus];
      return outcome === undefined ? "" : phenotypeLabel(locus, outcome);
    })
    .filter(Boolean)
    .join(" / ");
}

function updateOffspring(
  actions: TurnActions,
  before: readonly Offspring[],
  animate: boolean,
): void {
  const offspring = state.turn.kind === "rolled" ? state.turn.offspring : [];
  if (offspring.length === 0) {
    offspringGrid.replaceChildren();
    return;
  }
  if (offspringGrid.childElementCount === 0) {
    offspringGrid.innerHTML = offspring.map((_, index) => offspringMarkup(index)).join("");
  }
  const opening = isOpening(state);
  offspring.forEach((die, index) => {
    const button = slot<HTMLButtonElement>(`[data-hold="${index}"]`);
    const card = button.closest<HTMLElement>(".offspring")!;
    if (die.genotype !== before[index]?.genotype) {
      const phenotype = phenotypeFor(die.genotype);
      button.querySelector("[data-portrait]")!.innerHTML = animate
        ? `<span class="hatch-egg" aria-hidden="true"></span>${portrait(phenotype, "monster monster-hatching")}`
        : portrait(phenotype);
      card.querySelector("[data-trait-summary]")!.textContent = traitSummary(phenotype);
      card.querySelector("ul")!.innerHTML = activeLoci(state)
        .map((locus) => {
          const outcome = phenotype[locus];
          const genotype = die.genotype[locus];
          return outcome === undefined || genotype === undefined
            ? ""
            : `<li><strong>${geneLabel(locus)}</strong> \u00b7 ${allelePairLabel(genotype)} \u2192 ${OUTCOME_LABELS[outcome]}</li>`;
        })
        .join("");
    }
    button.disabled = !actions.canHold;
    const label = `Offspring ${index + 1}`;
    const action = die.held ? "Release" : "Hold";
    button.querySelector("strong")!.textContent = actions.canHold ? action : `#${index + 1}`;
    card.querySelector("summary")!.textContent = actions.canHold ? "Inheritance details" : "Traits";
    button.setAttribute("aria-label", actions.canHold ? `${action} offspring ${index + 1}` : label);
    button.setAttribute("aria-pressed", String(die.held));
    card.classList.toggle("held", die.held);
    card.querySelector<HTMLElement>("[data-hold-state]")!.hidden = !die.held;
    const badge = slot(`#goal-match-${index}`);
    badge.hidden = !opening || !matchesOpening(die, openingTargets(state));
    if (badge.hidden) {
      button.removeAttribute("aria-describedby");
    } else {
      button.setAttribute("aria-describedby", badge.id);
    }
  });
}

function selectedHeading(actions: TurnActions): string {
  if (state.turn.kind === "choosing") return "Choose parents";
  if (state.turn.kind === "ready") return "Ready to hatch";
  if (actions.canHold) return `Hatch ${actions.rollCount} of ${ROLLS_PER_ROUND}`;
  return "Choose a score";
}

function updateIntro(actions: TurnActions): void {
  const opening = isOpening(state);
  const loci = activeLoci(state);
  const offspring = state.turn.kind === "rolled" ? state.turn.offspring : [];
  const openingContract = roundContracts(state).find(({ id }) => id === "opening-challenge");
  const [matches, needed] = openingContract ? contractProgress(openingContract, offspring) : [0, 0];
  slot("[data-opening-goal]").hidden = !opening;
  if (opening) {
    const targets = openingTargets(state).map(({ locus, outcome }) =>
      phenotypeLabel(locus, outcome),
    );
    slot("[data-intro-title]").textContent = `${needed} hatchlings with ${targets.join(" + ")}`;
  }
  const progress = slot("[data-intro-progress]");
  progress.hidden = !opening || offspring.length === 0;
  progress.textContent = progress.hidden ? "" : `${matches}/${needed} opening matches`;
  slot("[data-active-families]").textContent = `Trait families: ${loci.map(geneLabel).join(" / ")}`;
  turnHeading.textContent = selectedHeading(actions);
}

function updateRollAction(actions: TurnActions): void {
  const { turn } = state;
  rollButton.hidden = turn.kind !== "ready" && !actions.canHold;
  rollButton.disabled = !actions.canRoll;
  rollButton.textContent =
    turn.kind === "ready" ? "Hatch five offspring" : "Reroll unheld offspring";

  let hint = "";
  if (turn.kind === "rolled") {
    const scoreable = actions.scoreable
      .map((id) => roundContracts(state).find((contract) => contract.id === id))
      .filter((contract): contract is Contract => contract !== undefined);
    const earned = scoreable.filter((contract) => {
      const [matched, needed] = contractProgress(contract, turn.offspring);
      return matched >= needed;
    });
    if (!actions.canHold) {
      hint = earned.length
        ? "No rerolls remain. Score a completed contract or scratch a contract to continue."
        : "No rerolls remain. Scratch a contract to continue.";
    } else if (!actions.canRoll) {
      const [onlyEarned] = earned;
      hint =
        onlyEarned !== undefined && earned.length === 1
          ? `${onlyEarned.name} is ready to score. Release an offspring to reroll.`
          : earned.length > 1
            ? "Completed contracts are ready to score. Release an offspring to reroll."
            : "Release an offspring to reroll.";
    } else {
      hint = "Hold the offspring you want to keep.";
      if (isOpening(state)) {
        const heldMatches = turn.offspring.filter(
          (die) => die.held && matchesOpening(die, openingTargets(state)),
        ).length;
        const openSlots = turn.offspring.filter((die) => !die.held).length;
        const chance = openingChance(getPair(state, turn.pairId), openingTargets(state));
        const forecast = Math.round(chanceToFinish(3 - heldMatches, openSlots, chance) * 100);
        hint += ` Next hatch: ${forecast}% chance to finish.`;
      }
    }
  }
  rollHint.textContent = hint;
  rollHint.hidden = hint === "";
  const shortcut = slot<HTMLButtonElement>("[data-score-shortcut]");
  const scoreable = actions.scoreable
    .map((id) => roundContracts(state).find((contract) => contract.id === id))
    .filter((contract): contract is Contract => contract !== undefined);
  const earned =
    turn.kind === "rolled"
      ? scoreable.filter((contract) => {
          const [matched, needed] = contractProgress(contract, turn.offspring);
          return matched >= needed;
        })
      : [];
  const [onlyEarned] = earned;
  shortcut.hidden = scoreable.length === 0;
  shortcut.dataset.scoreShortcut = earned.length === 1 ? (onlyEarned?.id ?? "") : "";
  shortcut.textContent =
    earned.length === 1 && onlyEarned !== undefined
      ? `Score ${onlyEarned.name} \u00b7 ${onlyEarned.points} points`
      : "View scorecard";
}

function outcomeLabel(contract: Contract): string {
  return state.results[contract.id] === "fulfilled"
    ? `Scored ${contract.points} points`
    : "Scratched (0)";
}

function updateRoundHeader(round: number, contracts: readonly Contract[]): void {
  const resolved = contracts.filter(({ id }) => state.results[id] !== undefined).length;
  slot("[data-round]").textContent =
    `Round ${round} \u00b7 ${activeLoci(state, round).length} genes tested \u00b7 ${totalScore(state)} points`;
  slot("[data-round-progress-label]").textContent =
    `${resolved} of ${contracts.length} contracts resolved`;
  const progress = slot<HTMLProgressElement>("#round-progress");
  progress.max = contracts.length;
  progress.value = resolved;
}

function updateScorecard(actions: TurnActions): void {
  const offspring = state.turn.kind === "rolled" ? state.turn.offspring : [];
  slot("[data-scorecard]").innerHTML = [...roundContracts(state)]
    .sort((left, right) => left.points - right.points)
    .map((contract) => {
      const { id, name, description, points, rule } = contract;
      const targets = rule.kind === "all" ? [rule.target] : "targets" in rule ? rule.targets : [];
      const requirements = targets
        .map(
          (target) =>
            `<span class="contract-trait">${traitIcon(target)}${phenotypeLabel(target.locus, target.outcome)}</span>`,
        )
        .join(targets.length === 2 ? " and " : ", ");
      const result = state.results[id];
      const [matched, needed] = contractProgress(contract, offspring);
      const complete = matched >= needed;
      const status = result ?? (complete ? "ready" : "open");
      const label = result
        ? outcomeLabel(contract)
        : complete
          ? "Ready to score"
          : `Open \u00b7 ${points} points`;
      const progress =
        !result && offspring.length > 0
          ? `<small class="contract-progress">${matched}/${needed} matched</small>`
          : "";
      const verb = complete ? "Score" : "Scratch";
      const pointsLabel = `${complete ? points : 0} points`;
      const actionLabel =
        actions.rollCount === ROLLS_PER_ROUND
          ? `${verb} \u00b7 ${pointsLabel}<span class="sr-only"> for ${name}</span>`
          : `${verb} ${name} \u00b7 ${pointsLabel}`;
      const scoreButton = actions.scoreable.includes(id)
        ? `<button data-score="${id}" type="button" aria-describedby="contract-${id}">${actionLabel}</button>`
        : "";
      return `<li class="contract" data-status="${status}">
        ${contractArtwork(rule, activeLoci(state, contract.round))}
        <div class="contract-copy">
          <strong id="contract-${id}">${name}</strong>
          <small class="contract-status">${label}</small>
          <span>${description} ${requirements}</span>${progress}
        </div>
        ${scoreButton}</li>`;
    })
    .join("");
}

function preferredContractButton(): HTMLButtonElement | null {
  return (
    gameHost.querySelector<HTMLButtonElement>('[data-status="ready"] [data-score]') ??
    gameHost.querySelector<HTMLButtonElement>("[data-score]")
  );
}

function showCurrentTurn(): HTMLElement {
  const finished = state.turn.kind === "finished";
  const roundComplete = state.turn.kind === "round-complete";
  header.hidden = finished;
  turnView.hidden = finished || roundComplete;
  roundCompleteView.hidden = !roundComplete;
  finalView.hidden = !finished;
  if (finished) {
    finalHeading.textContent = `${totalScore(state)} points`;
    slot("[data-final-scorecard]").innerHTML = [...allContracts(state)]
      .sort((left, right) => left.round - right.round || left.points - right.points)
      .map(
        (contract) =>
          `<li class="contract" data-status="${state.results[contract.id]}">
            ${contractArtwork(contract.rule, activeLoci(state, contract.round))}
            <div class="contract-copy"><strong>${contract.name}</strong><small class="contract-status">${outcomeLabel(contract)}</small></div>
          </li>`,
      )
      .join("");
    return finalHeading;
  }

  const nextRound = getRound(state);
  const shownRound = roundComplete ? nextRound - 1 : nextRound;
  const contracts = roundContracts(state, shownRound);
  updateRoundHeader(shownRound, contracts);
  if (roundComplete) {
    const points = contracts
      .filter(({ id }) => state.results[id] === "fulfilled")
      .reduce((sum, { points }) => sum + points, 0);
    roundCompleteHeading.textContent = `Round ${shownRound} complete!`;
    slot("[data-round-points]").textContent = `${points} points this round`;
    slot("[data-next-round-genes]").textContent =
      `Next round tests ${activeLoci(state).length} genes.`;
    continueButton.textContent = `Continue to round ${nextRound}`;
    return roundCompleteHeading;
  }

  const actions = getTurnActions(state);
  updateRollAction(actions);
  updateLocusPicker();
  updatePairPortraits();
  updateParentDescriptions(isOpening(state));
  updateParents(actions);
  const pair = selectedPair();
  if (pair) updateSquares(pair);
  updateOffspring(actions, [], false);
  updateIntro(actions);
  updateScorecard(actions);
  return turnHeading;
}

function handleGameChange(event: Event): void {
  const { target } = event;
  if (target instanceof HTMLInputElement && target.matches("[data-pair]") && target.checked) {
    state = selectPair(state, target.value);
    const actions = getTurnActions(state);
    updateParents(actions);
    updateSquares(getPair(state, target.value));
    updateIntro(actions);
    updateRollAction(actions);
    persist();
    announce("Parents selected. Compare their inheritance or hatch offspring.");
  } else if (target === locusSelect) {
    const pair = selectedPair();
    if (pair) updateSquares(pair);
  }
}

function hatch(): void {
  const before = state.turn.kind === "rolled" ? state.turn.offspring : [];
  state = rollUnheld(state);
  const actions = getTurnActions(state);
  updateParents(actions);
  updateOffspring(actions, before, true);
  updateRollAction(actions);
  updateIntro(actions);
  updateScorecard(actions);
  persist();
  const next = actions.canHold
    ? gameHost.querySelector<HTMLButtonElement>('[data-hold]:not(:disabled)[aria-pressed="false"]')
    : preferredContractButton();
  (next ?? turnHeading).focus();
  const progress = isOpening(state) ? ` ${slot("[data-intro-progress]").textContent}.` : "";
  announce(`Hatch ${actions.rollCount} of ${ROLLS_PER_ROUND}.${progress}`);
}

function collectScore(id: string): void {
  const contract = allContracts(state).find((candidate) => candidate.id === id);
  if (contract === undefined) throw new Error("Choose a displayed contract.");
  state = scoreContract(state, contract.id);
  const heading = showCurrentTurn();
  persist();
  heading.focus();
  announce(`${contract.name}. ${outcomeLabel(contract)}.`);
}

function handleGameClick(event: MouseEvent): void {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (button === null || button.disabled) return;
  if (button === rollButton) {
    hatch();
  } else if (button.dataset.hold !== undefined && state.turn.kind === "rolled") {
    const before = state.turn.offspring;
    const index = Number(button.dataset.hold);
    state = toggleHeld(state, index);
    const actions = getTurnActions(state);
    updateOffspring(actions, before, false);
    updateRollAction(actions);
    persist();
    button.focus();
    announce(`Offspring ${index + 1} ${before[index]?.held ? "released" : "held"}.`);
  } else if (button.dataset.score !== undefined) {
    collectScore(button.dataset.score);
  } else if (button.matches("[data-score-shortcut]")) {
    const id = button.dataset.scoreShortcut;
    if (id) collectScore(id);
    else preferredContractButton()?.focus();
  } else if (button === continueButton) {
    state = continueToNextRound(state);
    showCurrentTurn().focus();
    persist();
    announce(`Round ${getRound(state)}. ${activeLoci(state).length} genes tested.`);
  } else if (button.matches("[data-new-game]")) {
    restartGame();
  }
}

function restartGame(): void {
  state = createNewGame();
  showCurrentTurn();
  persist();
  turnHeading.focus();
  announce("A new game is ready.");
}

parentGroup.insertAdjacentHTML("beforeend", availablePairs(state).map(pairMarkup).join(""));
slot(".celebration-art").innerHTML = [
  portrait({ A: "purple", C: "winged", L: "leafy" }),
  portrait({ A: "green", B: "horned", X: "yellow-glow" }),
  portrait({ A: "purple", Q: "quacking", F: "fuzzy" }),
].join("");
gameHost.addEventListener("change", handleGameChange);
gameHost.addEventListener("click", handleGameClick);

const resetDialog = document.querySelector("#reset-confirmation");
if (resetDialog instanceof HTMLDialogElement) {
  document.querySelector("#reset-game")?.addEventListener("click", () => resetDialog.showModal());
  document.querySelector("#confirm-reset")?.addEventListener("click", () => {
    resetDialog.close();
    restartGame();
  });
}

if (loaded.kind !== "saved") persist();
showCurrentTurn();
announce(
  loaded.kind === "invalid" || loaded.kind === "outdated"
    ? "Saved game could not be used. A fresh game is ready."
    : loaded.kind === "saved"
      ? "Saved game restored."
      : "",
);
