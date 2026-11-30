"use strict";

const STORAGE_KEY = "roundtable-rummy-v1";
const OUT_AT = 251;
const $ = (id) => document.getElementById(id);
let state = { players: [], rounds: [], started: false };

function totalsFor(players = state.players, rounds = state.rounds) {
  const totals = Object.fromEntries(players.map((player) => [player.id, 0]));
  for (const round of rounds) {
    for (const [id, score] of Object.entries(round)) totals[id] += score;
  }
  return totals;
}

function validRound(scores, activePlayers) {
  const values = Object.values(scores);
  return Object.keys(scores).length === activePlayers.length
    && activePlayers.every((player) => Object.hasOwn(scores, player.id))
    && values.every((score) => Number.isInteger(score) && score >= 0 && score <= 80)
    && values.filter((score) => score === 0).length === 1;
}

function restore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    const candidate = JSON.parse(saved);
    if (!candidate || !Array.isArray(candidate.players) || !Array.isArray(candidate.rounds)
      || typeof candidate.started !== "boolean"
      || candidate.players.some((player) => !player || typeof player.id !== "string"
        || !/^p\d+$/.test(player.id) || typeof player.name !== "string"
        || !player.name.trim() || player.name.length > 30)
      || new Set(candidate.players.map((player) => player.id)).size !== candidate.players.length
      || new Set(candidate.players.map((player) => player.name.toLowerCase())).size !== candidate.players.length
      || (candidate.started && candidate.players.length < 2)
      || (!candidate.started && candidate.rounds.length)) throw new Error("Invalid saved game.");
    const checkedRounds = [];
    for (const round of candidate.rounds) {
      const totals = totalsFor(candidate.players, checkedRounds);
      const active = candidate.players.filter((player) => totals[player.id] < OUT_AT);
      if (active.length < 2 || !round || typeof round !== "object"
        || Array.isArray(round) || !validRound(round, active)) throw new Error("Invalid saved round.");
      checkedRounds.push(round);
    }
    state = candidate;
  } catch (error) {
    console.error("Could not restore the saved game:", error);
    showStorageNotice("Your saved game could not be loaded. You can start a new game here.");
  }
}

function showStorageNotice(message) {
  $("storage-notice").textContent = message;
  $("storage-notice").hidden = false;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $("storage-notice").hidden = true;
  } catch (error) {
    console.error("Could not save the game:", error);
    showStorageNotice("This browser couldn't save your game. You can keep playing, but leave this tab open to keep your scores.");
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function avatar(player) {
  const node = element("span", "avatar", Array.from(player.name)[0].toUpperCase());
  node.setAttribute("aria-hidden", "true");
  return node;
}

function announce(message) {
  $("announcement").textContent = message;
}

function renderSetup() {
  $("player-list").replaceChildren();
  for (const player of state.players) {
    const item = element("li");
    const remove = element("button", "remove-player", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${player.name}`);
    remove.addEventListener("click", () => {
      state.players = state.players.filter((entry) => entry.id !== player.id);
      save();
      renderSetup();
      $("player-name").focus();
    });
    item.append(avatar(player), element("span", "player-name", player.name), remove);
    $("player-list").append(item);
  }
  $("empty-table").hidden = state.players.length > 0;
  $("start-game").disabled = state.players.length < 2;
}

function renderStandings(totals, champion) {
  $("standings").replaceChildren();
  const ranked = [...state.players].sort((a, b) => totals[a.id] - totals[b.id]);
  for (const player of ranked) {
    const out = totals[player.id] >= OUT_AT;
    const item = element("li", `standing${out ? " eliminated" : ""}`);
    const info = element("div", "standing-info");
    const status = out ? "Out of the game" : champion?.id === player.id ? "Table champion" : "Still in the game";
    const progress = element("div", "progress-track");
    const fill = element("div", "progress-fill");
    fill.style.width = `${Math.min(totals[player.id] / OUT_AT * 100, 100)}%`;
    progress.setAttribute("aria-hidden", "true");
    progress.append(fill);
    info.append(element("div", "standing-name", player.name), element("p", "standing-status", status), progress);
    const total = element("div", "total", String(totals[player.id]));
    total.append(element("small", "", "POINTS"));
    item.append(avatar(player), info, total);
    $("standings").append(item);
  }
}

function renderRound(active) {
  $("round-title").textContent = `Round ${state.rounds.length + 1}`;
  $("round-error").textContent = "";
  $("score-inputs").replaceChildren();
  for (const player of active) {
    const row = element("div", "score-entry");
    const name = element("label", "", player.name);
    name.htmlFor = `score-${player.id}`;
    const winnerLabel = element("label", "winner-control");
    const radio = element("input");
    radio.type = "radio";
    radio.name = "winner";
    radio.value = player.id;
    radio.required = true;
    radio.setAttribute("aria-label", `${player.name} won this round`);
    winnerLabel.append(radio);
    const score = element("input");
    score.id = `score-${player.id}`;
    score.name = player.id;
    score.type = "number";
    score.inputMode = "numeric";
    score.min = "1";
    score.max = "80";
    score.step = "1";
    score.required = true;
    score.placeholder = "—";
    score.setAttribute("aria-label", `${player.name}'s points`);
    row.append(name, winnerLabel, score);
    $("score-inputs").append(row);
  }
}

function renderHistory() {
  $("history-empty").hidden = state.rounds.length > 0;
  $("history-scroll").hidden = state.rounds.length === 0;
  $("undo-round").disabled = state.rounds.length === 0;
  const head = element("thead");
  const headings = element("tr");
  for (const name of ["Round", ...state.players.map((player) => player.name)]) {
    const cell = element("th", "", name);
    cell.scope = "col";
    headings.append(cell);
  }
  head.append(headings);
  const body = element("tbody");
  state.rounds.forEach((round, index) => {
    const row = element("tr");
    const label = element("th", "", String(index + 1));
    label.scope = "row";
    row.append(label);
    for (const player of state.players) {
      const score = round[player.id];
      const cell = element("td", score === 0 ? "winning-score" : "", score === undefined ? "—" : String(score));
      if (score === undefined) cell.setAttribute("aria-label", "Already out");
      if (score === 0) cell.setAttribute("aria-label", "Winner: 0 points");
      row.append(cell);
    }
    body.append(row);
  });
  $("history-table").replaceChildren(head, body);
}

function render() {
  $("setup").hidden = state.started;
  $("game").hidden = !state.started;
  if (!state.started) {
    renderSetup();
    return;
  }
  const totals = totalsFor();
  const active = state.players.filter((player) => totals[player.id] < OUT_AT);
  const champion = active.length === 1 ? active[0] : null;
  $("champion").hidden = !champion;
  $("champion-title").textContent = champion ? `${champion.name} wins!` : "";
  $("game-status").textContent = champion ? "GAME COMPLETE" : `${active.length} PLAYERS STILL IN`;
  $("round-panel").hidden = Boolean(champion);
  $("enter-scores-link").hidden = Boolean(champion);
  renderStandings(totals, champion);
  renderRound(active);
  renderHistory();
}

$("player-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("player-name");
  const name = input.value.trim();
  $("setup-error").textContent = "";
  if (!name) {
    $("setup-error").textContent = "Please enter a player's name.";
    input.focus();
    return;
  }
  if (state.players.some((player) => player.name.toLowerCase() === name.toLowerCase())) {
    $("setup-error").textContent = "That name is already at the table. Try a nickname.";
    input.focus();
    return;
  }
  const nextId = Math.max(0, ...state.players.map((player) => Number(player.id.slice(1)))) + 1;
  state.players.push({ id: `p${nextId}`, name });
  input.value = "";
  save();
  renderSetup();
  input.focus();
});

$("start-game").addEventListener("click", () => {
  if (state.players.length < 2) return;
  state.started = true;
  save();
  render();
  $("score-inputs").querySelector("input").focus();
  announce("Game started. Select the round winner and enter the other players' points.");
});

$("round-form").addEventListener("change", (event) => {
  if (event.target.name !== "winner") return;
  for (const input of $("score-inputs").querySelectorAll('input[type="number"]')) {
    const isWinner = input.name === event.target.value;
    if (isWinner) {
      input.dataset.previous = input.value;
      input.value = "0";
    } else if (input.disabled) {
      input.value = input.dataset.previous || "";
    }
    input.disabled = isWinner;
  }
  $("round-error").textContent = "";
});

$("round-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const totals = totalsFor();
  const active = state.players.filter((player) => totals[player.id] < OUT_AT);
  const winner = new FormData(event.currentTarget).get("winner");
  const scores = Object.fromEntries(active.map((player) => {
    const input = $(`score-${player.id}`);
    return [player.id, player.id === winner ? 0 : input.value === "" ? NaN : Number(input.value)];
  }));
  if (active.length < 2 || !validRound(scores, active)) {
    $("round-error").textContent = "Choose one winner and enter a whole number from 1 to 80 for every other player.";
    return;
  }
  state.rounds.push(scores);
  save();
  render();
  const updatedTotals = totalsFor();
  const remaining = active.filter((player) => updatedTotals[player.id] < OUT_AT);
  const eliminated = active.filter((player) => updatedTotals[player.id] >= OUT_AT);
  announce(`Round ${state.rounds.length} saved.${eliminated.length ? ` ${eliminated.map((player) => player.name).join(", ")} out.` : ""}${remaining.length === 1 ? ` ${remaining[0].name} wins the game!` : " Enter the next round."}`);
  if (remaining.length > 1) $("score-inputs").querySelector("input").focus();
});

$("undo-round").addEventListener("click", () => {
  if (!state.rounds.length || !confirm("Undo the last round? Its scores will be removed and any players eliminated that round will return.")) return;
  state.rounds.pop();
  save();
  render();
  announce("Last round undone. Enter the corrected round scores.");
});

$("new-game").addEventListener("click", () => {
  if (!confirm("Start a new game? This will clear all players and round scores.")) return;
  state = { players: [], rounds: [], started: false };
  $("setup-error").textContent = "";
  save();
  render();
  $("player-name").focus();
  announce("New table ready. Add your players.");
});

restore();
render();
