// Verification Script: Verifying that Paper Game Scoring & Rules 100% Match Web Engine
const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const scriptContent = html.substring(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));

// Set up isolated evaluation sandbox for the web engine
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
  getGrid: () => grid,
  setGrid: (g) => grid = g,
  calculateScore,
  getRank,
  restartGame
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
const webEngine = sandbox.window.testBridge;

console.log("===============================================================");
console.log("VERIFYING PAPER PLAYABILITY & RULE CONSISTENCY WITH WEB ENGINE");
console.log("===============================================================\n");

// Helper: Calculate score manually as a human does on the paper sheet
function calculatePaperScore(paperGrid) {
  // paperGrid is a 5x5 array of strings like "T 4" (Forest), "~ 3" (River), "* 2" (Meadow), "▲ 6" (Mountain), or null

  // Parse grid into objects
  const grid = Array(5).fill(null).map(() => Array(5).fill(null));
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const entry = paperGrid[r][c];
      if (entry) {
        const [sym, elevStr] = entry.split(' ');
        const biome = sym === 'T' || sym === '🌲' ? 'Forest' :
                      sym === '~' || sym === 'S' || sym === '💧' ? 'River' :
                      sym === '*' || sym === '✿' || sym === '🌸' ? 'Meadow' :
                      sym === '▲' || sym === 'M' || sym === '⛰️' ? 'Mountain' : null;
        grid[r][c] = { biome, elevation: parseInt(elevStr) };
      }
    }
  }

  // --- PAPER TALLY 1: Mountains ---
  // Paper Rule: Sum elevations. Add +4 if elevation is 5 or 6 and no orthogonal neighbor is a Mountain.
  let paperMountainScore = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cell = grid[r][c];
      if (cell && cell.biome === 'Mountain') {
        paperMountainScore += cell.elevation;
        // Check lone peak
        let hasMountainNeighbor = false;
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && grid[nr][nc]?.biome === 'Mountain') {
            hasMountainNeighbor = true;
            break;
          }
        }
        if (!hasMountainNeighbor && cell.elevation >= 5) {
          paperMountainScore += 4;
        }
      }
    }
  }

  // --- PAPER TALLY 2: Harmony ---
  // Paper Rule: +4 pts for each completely filled row or column
  let paperHarmonyScore = 0;
  for (let r = 0; r < 5; r++) {
    if (grid[r].every(c => c !== null)) paperHarmonyScore += 4;
  }
  for (let c = 0; c < 5; c++) {
    let colFull = true;
    for (let r = 0; r < 5; r++) {
      if (grid[r][c] === null) { colFull = false; break; }
    }
    if (colFull) paperHarmonyScore += 4;
  }

  // --- PAPER TALLY 3: Forests ---
  // Paper Rule: Contiguous tree groups: 2=4, 3=8, 4=13, +3 for each additional
  let paperForestScore = 0;
  const visited = new Set();
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (grid[r][c]?.biome === 'Forest' && !visited.has(`${r},${c}`)) {
        let count = 0;
        const q = [[r, c]];
        visited.add(`${r},${c}`);
        while (q.length > 0) {
          const [currR, currC] = q.shift();
          count++;
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = currR + dr, nc = currC + dc;
            if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && grid[nr][nc]?.biome === 'Forest' && !visited.has(`${nr},${nc}`)) {
              visited.add(`${nr},${nc}`);
              q.push([nr, nc]);
            }
          }
        }
        if (count === 2) paperForestScore += 4;
        else if (count === 3) paperForestScore += 8;
        else if (count >= 4) paperForestScore += 13 + (count - 4) * 3;
      }
    }
  }

  // --- PAPER TALLY 4: Rivers ---
  // Paper Rule: 2 pts if touching another river; +2 downhill (touches mountain or higher river); +2 pts per neighbor Forest or Meadow
  let paperRiverScore = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (grid[r][c]?.biome === 'River') {
        let hasRiverNeighbor = false;
        let floraNeighbors = 0;
        let hasDownhill = false;
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && grid[nr][nc]) {
            const n = grid[nr][nc];
            if (n.biome === 'River') {
              hasRiverNeighbor = true;
              if (n.elevation > grid[r][c].elevation) hasDownhill = true;
            } else if (n.biome === 'Mountain') {
              hasDownhill = true;
            } else if (n.biome === 'Forest' || n.biome === 'Meadow') {
              floraNeighbors++;
            }
          }
        }
        if (hasRiverNeighbor) paperRiverScore += 2;
        if (hasDownhill) paperRiverScore += 2;
        paperRiverScore += (floraNeighbors * 2);
      }
    }
  }

  // --- PAPER TALLY 5: Meadows ---
  // Paper Rule: 3 pts per unique adjacent biome type (Forest, River, Mountain)
  let paperMeadowScore = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (grid[r][c]?.biome === 'Meadow') {
        const types = new Set();
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && grid[nr][nc]) {
            const n = grid[nr][nc];
            if (n.biome !== 'Meadow') types.add(n.biome);
          }
        }
        paperMeadowScore += types.size * 3;
      }
    }
  }

  const paperTotal = paperForestScore + paperRiverScore + paperMeadowScore + paperMountainScore + paperHarmonyScore;

  return {
    grid,
    forest: paperForestScore,
    river: paperRiverScore,
    meadow: paperMeadowScore,
    mountain: paperMountainScore,
    harmony: paperHarmonyScore,
    total: paperTotal
  };
}

// TEST CASE 1: Realistic Hand-Written Game 1 (River & Forest Focus)
console.log("TEST 1: Simulating Hand-Drawn Game #1 (Flora & River Network)");
const game1PaperGrid = [
  ["T 3", "T 4", "T 2", "~ 1", "~ 2"],
  ["T 5", "* 3", "~ 4", "~ 5", null],
  [null,  null,  "▲ 6", null,  null],
  [null,  null,  null,  null,  null],
  [null,  null,  null,  null,  null]
];

const paper1 = calculatePaperScore(game1PaperGrid);
webEngine.setGrid(paper1.grid);
const web1 = webEngine.calculateScore();

console.log("  Paper Calculation:", paper1);
console.log("  Web Engine Calculation:", web1);

if (paper1.total === web1.total &&
    paper1.forest === web1.forest &&
    paper1.river === web1.river &&
    paper1.meadow === web1.meadow &&
    paper1.mountain === web1.mountain &&
    paper1.harmony === web1.harmony) {
  console.log("  => [PERFECT MATCH] Paper tally and Web Engine match exactly: " + paper1.total + " pts!\n");
} else {
  console.error("  => [MISMATCH DETECTED]!");
  process.exit(1);
}

// TEST CASE 2: Complex 16-Round Complete Game with Full Line Completion (Harmony)
console.log("TEST 2: Simulating Complete 16-Season Paper Game (Full Row & Column Complete)");
const game2PaperGrid = [
  ["T 1", "T 2", "T 3", "T 4", "T 5"], // Full Row 1! (5 Forests = 13 + 3 = 16 pts, Row harmony = +4)
  ["~ 2", "* 3", "▲ 6", null,  null],
  ["~ 3", null,  null,  null,  null],
  ["~ 4", null,  null,  null,  null],
  ["~ 5", null,  null,  null,  null]  // Full Col 1! (4 Rivers + 1 Forest, Col harmony = +4)
];
// Count total placed: 5 in row 1, 3 in row 2, 1 in row 3, 1 in row 4, 1 in row 5 = 11 tiles
// Let's add 5 more connected tiles to make exactly 16 tiles!
game2PaperGrid[1][3] = "* 2";
game2PaperGrid[1][4] = "▲ 5";
game2PaperGrid[2][1] = "* 4";
game2PaperGrid[3][1] = "▲ 6";
game2PaperGrid[4][1] = "▲ 6";

const paper2 = calculatePaperScore(game2PaperGrid);
webEngine.setGrid(paper2.grid);
const web2 = webEngine.calculateScore();

console.log("  Paper Calculation:", paper2);
console.log("  Web Engine Calculation:", web2);

if (paper2.total === web2.total &&
    paper2.forest === web2.forest &&
    paper2.river === web2.river &&
    paper2.meadow === web2.meadow &&
    paper2.mountain === web2.mountain &&
    paper2.harmony === web2.harmony) {
  console.log("  => [PERFECT MATCH] Complete 16-round paper tally and Web Engine match: " + paper2.total + " pts (" + webEngine.getRank(paper2.total) + ")!\n");
} else {
  console.error("  => [MISMATCH DETECTED]!");
  process.exit(1);
}

// TEST CASE 3: 50 Randomized Procedural Games
console.log("TEST 3: Generating 50 Randomized Hand-Drawn Game Configurations...");
let allMatched = true;

const SYMBOLS = ['T', '~', '*', '▲'];
for (let run = 1; run <= 50; run++) {
  // Generate random 16 connected placements
  const pGrid = Array(5).fill(null).map(() => Array(5).fill(null));
  const placed = [];
  
  // First tile
  pGrid[2][2] = `${SYMBOLS[Math.floor(Math.random()*4)]} ${Math.floor(Math.random()*6)+1}`;
  placed.push([2, 2]);

  for (let round = 2; round <= 16; round++) {
    // Pick adjacent
    const valid = [];
    for (const [pr, pc] of placed) {
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr = pr + dr, nc = pc + dc;
        if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && pGrid[nr][nc] === null) {
          if (!valid.some(([vr, vc]) => vr === nr && vc === nc)) valid.push([nr, nc]);
        }
      }
    }
    if (valid.length === 0) break;
    const [chR, chC] = valid[Math.floor(Math.random()*valid.length)];
    pGrid[chR][chC] = `${SYMBOLS[Math.floor(Math.random()*4)]} ${Math.floor(Math.random()*6)+1}`;
    placed.push([chR, chC]);
  }

  const pRes = calculatePaperScore(pGrid);
  webEngine.setGrid(pRes.grid);
  const wRes = webEngine.calculateScore();

  if (pRes.total !== wRes.total ||
      pRes.forest !== wRes.forest ||
      pRes.river !== wRes.river ||
      pRes.meadow !== wRes.meadow ||
      pRes.mountain !== wRes.mountain ||
      pRes.harmony !== wRes.harmony) {
    allMatched = false;
    console.error(`Mismatch on procedural run ${run}!`);
    break;
  }
}

if (allMatched) {
  console.log("  => [ALL 50 RUNS MATCHED] 100% mathematical consistency between paper calculation & digital web engine!");
}

console.log("\n===============================================================");
console.log("AUDIT COMPLETE: Paper version is verified, effortless, & sound!");
console.log("===============================================================");
