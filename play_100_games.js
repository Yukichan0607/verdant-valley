// Play 100 complete simulated games through the exact browser engine
const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const scriptContent = html.substring(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));

class MockElement {
  constructor(id = '') {
    this.id = id;
    this.classList = new Set();
    this.classList.add = (c) => this.classList[c] = true;
    this.classList.remove = (c) => delete this.classList[c];
    this.classList.toggle = (c, val) => val ? this.classList[c] = true : delete this.classList[c];
    this.classList.contains = (c) => !!this.classList[c];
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
  appendChild(child) { this.children.push(child); }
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
  createElement: () => new MockElement()
};

const mockWindow = {
  addEventListener: () => {},
  AudioContext: class {
    constructor() { this.currentTime = 0; }
    createOscillator() { return { type: '', frequency: { setValueAtTime: ()=>{}, exponentialRampToValueAtTime: ()=>{} }, connect: ()=>{}, start: ()=>{}, stop: ()=>{} }; }
    createGain() { return { gain: { setValueAtTime: ()=>{}, exponentialRampToValueAtTime: ()=>{} }, connect: ()=>{} }; }
  }
};

const bridgeCode = `
;window.testBridge = {
  getRound: () => round,
  getHistory: () => history,
  getGrid: () => grid,
  getGameEnded: () => gameEnded,
  rollDice,
  handleCellClick,
  showHint,
  calculateScore,
  getRank,
  restartGame,
  getValidSpots,
  getOptions,
  selectOption
};
`;

const vm = require('vm');
const sandbox = {
  document: mockDocument,
  window: mockWindow,
  alert: () => {},
  confirm: () => true,
  setTimeout: (fn) => fn(),
  console
};

const context = vm.createContext(sandbox);
vm.runInContext(scriptContent + bridgeCode, context);
const bridge = sandbox.window.testBridge;

console.log("Starting 100 full autonomous playthroughs using AI Hint system...");

const scores = [];
const ranks = {};

for (let g = 1; g <= 100; g++) {
  bridge.restartGame();

  for (let r = 1; r <= 16; r++) {
    bridge.rollDice();
    
    // Choose optimal move using the internal hint logic
    const validSpots = bridge.getValidSpots();
    if (validSpots.length === 0) {
      throw new Error(`Game ${g}, round ${r}: No valid spots available!`);
    }

    const opts = bridge.getOptions();
    let bestVal = -99999;
    let bestMove = null;

    for (let optIdx = 0; optIdx < opts.length; optIdx++) {
      const { biome, elevation } = opts[optIdx];
      for (const [row, col] of validSpots) {
        bridge.getGrid()[row][col] = { biome, elevation };
        const sc = bridge.calculateScore().total;
        const distToCenter = Math.abs(row - 2) + Math.abs(col - 2);
        let score = sc * 10 - distToCenter;
        if (biome === 'Mountain' && elevation >= 5) score += 5;

        if (score > bestVal) {
          bestVal = score;
          bestMove = { row, col, optIdx };
        }
        bridge.getGrid()[row][col] = null;
      }
    }

    bridge.selectOption(bestMove.optIdx);
    bridge.handleCellClick(bestMove.row, bestMove.col);
  }

  if (!bridge.getGameEnded()) {
    throw new Error(`Game ${g} did not properly end after 16 rounds!`);
  }

  const finalScore = bridge.calculateScore();
  scores.push(finalScore.total);
  const rank = bridge.getRank(finalScore.total);
  ranks[rank] = (ranks[rank] || 0) + 1;
}

const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
const min = Math.min(...scores);
const max = Math.max(...scores);

console.log("\n================ 100 GAMES SIMULATION RESULTS ================");
console.log(`Games Completed: 100/100 (100% success rate, 0 errors)`);
console.log(`Score Range: Min ${min} | Average ${avg.toFixed(1)} | Max ${max}`);
console.log("\nRank Distribution:");
for (const [rank, count] of Object.entries(ranks)) {
  console.log(`  • ${rank}: ${count}%`);
}
console.log("==============================================================");
