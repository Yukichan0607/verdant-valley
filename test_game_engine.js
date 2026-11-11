// Automated Test Suite for Verdant Valley Board Game Engine

const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

// Extract the script logic
const scriptContent = html.substring(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));

console.log("Analyzing game script integrity...");

// Mock DOM & Web Audio for headless testing
class MockElement {
  constructor(id = '') {
    this.id = id;
    this.classList = new Set();
    this.classList.add = (c) => this.classList[c] = true;
    this.classList.remove = (c) => delete this.classList[c];
    this.classList.toggle = (c, val) => val ? this.classList[c] = true : delete this.classList[c];
    this.dataset = {};
    this.style = {};
    this.innerText = '';
    this.innerHTML = '';
    this.children = [];
    this.disabled = false;
    this.attributes = {};
  }
  setAttribute(k, v) { this.attributes[k] = v; }
  removeAttribute(k) { delete this.attributes[k]; }
  appendChild(child) { this.children.push(child); child.parentNode = this; }
  removeChild(child) { this.children = this.children.filter(c => c !== child); }
  addEventListener() {}
}

const elements = {};
function getMock(id) {
  if (!elements[id]) elements[id] = new MockElement(id);
  return elements[id];
}

const mockDocument = {
  getElementById: (id) => getMock(id),
  querySelectorAll: () => [],
  createElement: (tag) => new MockElement()
};

const mockWindow = {
  addEventListener: () => {},
  AudioContext: class {
    constructor() { this.currentTime = 0; }
    createOscillator() { return { type: '', frequency: { setValueAtTime: ()=>{}, exponentialRampToValueAtTime: ()=>{} }, connect: ()=>{}, start: ()=>{}, stop: ()=>{} }; }
    createGain() { return { gain: { setValueAtTime: ()=>{}, exponentialRampToValueAtTime: ()=>{} }, connect: ()=>{} }; }
  }
};

let alertHistory = [];
const mockAlert = (msg) => { alertHistory.push(msg); };

// To access top-level let/const declarations in Node vm, append export/inspection bridge
const bridgeCode = `
;window.testBridge = {
  getRound: () => round,
  setRound: (v) => round = v,
  getHistory: () => history,
  setHistory: (v) => history = v,
  getGrid: () => grid,
  setGrid: (v) => grid = v,
  getHasRolled: () => hasRolled,
  setHasRolled: (v) => hasRolled = v,
  getDieValA: () => dieValA,
  setDieValA: (v) => dieValA = v,
  getDieValB: () => dieValB,
  setDieValB: (v) => dieValB = v,
  getGameEnded: () => gameEnded,
  getBtnUndo: () => btnUndo,
  getGameMode: () => gameMode,
  getBreezeTokens: () => breezeTokens,
  getTutorialActive: () => tutorialActive,
  getTutorialStep: () => tutorialStep,
  rollDice,
  handleCellClick,
  undoMove,
  showHint,
  calculateScore,
  getRank,
  restartGame,
  getValidSpots,
  simulatePlacementDelta,
  getCellSynergyBadge,
  setGameMode,
  adjustDieWithBreeze,
  openTutorial,
  closeTutorial
};
`;

const vm = require('vm');
const sandbox = {
  document: mockDocument,
  window: mockWindow,
  alert: mockAlert,
  confirm: () => true,
  setTimeout: (fn) => fn(),
  console
};

const context = vm.createContext(sandbox);
vm.runInContext(scriptContent + bridgeCode, context);

const bridge = sandbox.window.testBridge;
console.log("Script loaded and test bridge connected successfully!");

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    testsPassed++;
  } else {
    console.error(`  [FAIL] ${testName}`);
    testsFailed++;
  }
}

console.log("\n--- TEST 1: Initial State & First Round Placements ---");
assert(bridge.getRound() === 1, "Initial round is 1");
assert(bridge.getHistory().length === 0, "History is empty");
let validSpots = bridge.getValidSpots();
assert(validSpots.length === 25, "Round 1 allows all 25 grid plots");

console.log("\n--- TEST 2: Turn 1 Placement & Turn 2 Adjacency Restrictions ---");
bridge.rollDice();
assert(bridge.getHasRolled() === true, "hasRolled is true after roll");
assert(bridge.getDieValA() >= 1 && bridge.getDieValA() <= 6, "Die A is 1-6");
assert(bridge.getDieValB() >= 1 && bridge.getDieValB() <= 6, "Die B is 1-6");

// Place in center (2, 2)
bridge.handleCellClick(2, 2);
assert(bridge.getGrid()[2][2] !== null, "Center cell (2,2) successfully placed");
assert(bridge.getRound() === 2, "Advanced to round 2");
assert(bridge.getHistory().length === 1, "History has 1 item");

// For round 2, test valid spots
validSpots = bridge.getValidSpots();
// Neighbors of (2,2) are (1,2), (3,2), (2,1), (2,3) -> exactly 4 spots!
assert(validSpots.length === 4, `Round 2 allows exactly 4 adjacent spots, got ${validSpots.length}`);

// Test clicking an invalid spot (e.g. corner 0,0)
bridge.rollDice();
bridge.handleCellClick(0, 0); // Should be rejected!
assert(bridge.getGrid()[0][0] === null, "Invalid placement at (0,0) properly rejected");
assert(bridge.getRound() === 2, "Round remains 2 after rejected move");

console.log("\n--- TEST 3: Undo Move Functionality ---");
assert(bridge.getBtnUndo().disabled === false, "Undo button is enabled");
bridge.undoMove();
assert(bridge.getRound() === 1, "Undo returned to round 1");
assert(bridge.getGrid()[2][2] === null, "Undone cell is now empty");
assert(bridge.getHistory().length === 0, "History reverted to 0");
assert(bridge.getBtnUndo().disabled === true, "Undo button disabled when history is empty");

console.log("\n--- TEST 4: Scoring Engine Accuracy ---");
bridge.restartGame();

// Place 3 connected Forests at (0,0), (0,1), (0,2)
const testGrid = bridge.getGrid();
testGrid[0][0] = { biome: 'Forest', elevation: 2 };
testGrid[0][1] = { biome: 'Forest', elevation: 3 };
testGrid[0][2] = { biome: 'Forest', elevation: 4 };

// Place 2 Rivers next to each other and next to the Forest: (1,0) and (1,1)
testGrid[1][0] = { biome: 'River', elevation: 1 };
testGrid[1][1] = { biome: 'River', elevation: 1 };

// Place 1 Meadow at (1,2)
testGrid[1][2] = { biome: 'Meadow', elevation: 2 };

// Place 1 Lonely Mountain at (4,4) with elevation 6 (no mountain neighbors)
testGrid[4][4] = { biome: 'Mountain', elevation: 6 };

const score = bridge.calculateScore();
console.log("Calculated test scenario score:", score);

// Forest: 3 in cluster = 8 pts
assert(score.forest === 8, `Forest cluster of 3 gives 8 pts (got ${score.forest})`);

// River:
// (1,0): has river neighbor (+2), touches Forest(0,0) (+2) = 4 pts
// (1,1): has river neighbor (+2), touches Forest(0,1) (+2) + touches Meadow(1,2) (+2) = 6 pts
// Total River = 10 pts
assert(score.river === 10, `River network gives 10 pts (got ${score.river})`);

// Meadow at (1,2): touches Forest and River = 2 types * 3 pts = 6 pts
assert(score.meadow === 6, `Meadow with 2 unique neighbor biomes gives 6 pts (got ${score.meadow})`);

// Mountain at (4,4): elev 6 + lonely peak bonus 4 = 10 pts
assert(score.mountain === 10, `Lonely mountain with elev 6 gives 10 pts (got ${score.mountain})`);

// Harmony: No full row or column yet = 0 pts
assert(score.harmony === 0, `Harmony gives 0 pts (got ${score.harmony})`);

// Total = 8 + 10 + 6 + 10 + 0 = 34 pts
assert(score.total === 34, `Total score is exactly 34 pts (got ${score.total})`);

console.log("\n--- TEST 5: Full 16-Round Game Simulation with AI Hints ---");
bridge.restartGame();
for (let r = 1; r <= 16; r++) {
  bridge.rollDice();
  // Request AI hint
  bridge.showHint();
  // Get valid spots
  const valid = bridge.getValidSpots();
  assert(valid.length > 0, `Round ${r}: Valid spots available (${valid.length} spots)`);
  
  // Pick first valid spot
  const [targetR, targetC] = valid[0];
  bridge.handleCellClick(targetR, targetC);
}

assert(bridge.getGameEnded() === true, "Game successfully marked ended after 16 rounds");
assert(bridge.getHistory().length === 16, "Exactly 16 moves recorded in history");
const finalScore = bridge.calculateScore();
assert(finalScore.total > 0, `Final game score is positive: ${finalScore.total} pts`);
console.log(`Finished full game with score: ${finalScore.total} (${bridge.getRank(finalScore.total)})`);

console.log("\n--- TEST 6: Undo on Round 16 (After Game Ended) ---");
bridge.undoMove();
assert(bridge.getGameEnded() === false, "Undoing after Round 16 resets gameEnded to false");
assert(bridge.getRound() === 16, "Undoing after Round 16 returns to Round 16");
assert(bridge.getHistory().length === 15, "History has 15 moves after undoing Round 16");

console.log("\n--- TEST 7: Live Hover Delta Preview & Synergy Badges ---");
bridge.restartGame(true);
const g7 = bridge.getGrid();
g7[0][0] = { biome: 'Mountain', elevation: 6 };
g7[0][1] = { biome: 'River', elevation: 3 };
// Check synergy badges: Mountain(6) with no adjacent mountain -> 👑; River(3) touching Mountain -> 🌊
assert(bridge.getCellSynergyBadge(0, 0) === '👑', "Lonely Peak Mountain(6) displays 👑 badge");
assert(bridge.getCellSynergyBadge(0, 1) === '🌊', "River touching Mountain displays 🌊 downhill badge");
// Simulate placing another River(1) at (0,2): links (0,1) (+2) + (0,2) gets link(+2) & downhill from (0,1)(+2) = +6 total delta
const simRiver = bridge.simulatePlacementDelta(0, 2, 'River', 1);
assert(simRiver.delta === 6, `Hover delta preview for River(1) at (0,2) is +6 pts (got ${simRiver.delta})`);

console.log("\n--- TEST 8: Wild Breeze Variant (±1 Die Adjustment & Undo Restore) ---");
bridge.setGameMode('breeze');
bridge.restartGame(true);
assert(bridge.getBreezeTokens() === 1, "Wild Breeze mode starts with 1 Breeze token");
bridge.rollDice();
bridge.setDieValA(4);
bridge.adjustDieWithBreeze('A', 1);
assert(bridge.getDieValA() === 5, "Wild Breeze +1 adjusted Die A from 4 to 5");
assert(bridge.getBreezeTokens() === 0, "Breeze token consumed (0 remaining)");
bridge.handleCellClick(2, 2);
bridge.undoMove();
assert(bridge.getBreezeTokens() === 1, "Undoing turn restores the Wild Breeze token");

console.log("\n--- TEST 9: Harsh Winter Variant (Round 8 Frozen Obstacle Spawn) ---");
bridge.setGameMode('winter');
bridge.restartGame(true);
for (let r = 1; r <= 8; r++) {
  bridge.rollDice();
  const vSpots = bridge.getValidSpots();
  bridge.handleCellClick(vSpots[0][0], vSpots[0][1]);
}
let frozenCount = 0;
for (let r = 0; r < 5; r++) {
  for (let c = 0; c < 5; c++) {
    if (bridge.getGrid()[r][c]?.biome === 'Frozen') frozenCount++;
  }
}
assert(frozenCount === 1, `Harsh Winter spawns exactly 1 Frozen obstacle after Round 8 (got ${frozenCount})`);
bridge.undoMove();
frozenCount = 0;
for (let r = 0; r < 5; r++) {
  for (let c = 0; c < 5; c++) {
    if (bridge.getGrid()[r][c]?.biome === 'Frozen') frozenCount++;
  }
}
assert(frozenCount === 0, "Undoing Round 8 cleanly removes the Harsh Winter Frozen obstacle");
bridge.setGameMode('standard');

console.log("\n--- TEST 10: Interactive Tutorial Flow ---");
bridge.restartGame(true);
bridge.openTutorial(1);
assert(bridge.getTutorialActive() === true && bridge.getTutorialStep() === 1, "Tutorial opens at Step 1");
bridge.rollDice();
assert(bridge.getTutorialStep() === 2, "Rolling dice automatically advances Tutorial to Step 2");
bridge.closeTutorial();
assert(bridge.getTutorialActive() === false, "Tutorial closes cleanly");

console.log(`\n================================`);
console.log(`TEST SUMMARY: ${testsPassed} PASSED, ${testsFailed} FAILED`);
console.log(`================================`);

if (testsFailed > 0) process.exit(1);
