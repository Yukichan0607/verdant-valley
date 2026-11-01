"""
Simulation and Balance Testing for Verdant Valley Roll-and-Write Game
Simulates thousands of games to evaluate score distribution, strategy differentiation, and balance.
"""

import random
from collections import deque

GRID_SIZE = 5
TOTAL_ROUNDS = 16

# Biome definitions
# 1, 2: Forest
# 3, 4: River
# 5: Meadow
# 6: Mountain
BIOME_NAMES = {1: 'Forest', 2: 'River', 3: 'Meadow', 4: 'Mountain'}
BIOME_SYMBOLS = {'Forest': '🌲', 'River': '💧', 'Meadow': '🌸', 'Mountain': '⛰️'}

def dice_to_biome(die_val):
    if die_val in (1, 2):
        return 'Forest'
    elif die_val in (3, 4):
        return 'River'
    elif die_val == 5:
        return 'Meadow'
    else: # 6
        return 'Mountain'

class VerdantValleyBoard:
    def __init__(self):
        self.grid = [[None for _ in range(GRID_SIZE)] for _ in range(GRID_SIZE)]
        self.history = []

    def get_neighbors(self, r, c):
        neighbors = []
        for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < GRID_SIZE and 0 <= nc < GRID_SIZE:
                neighbors.append((nr, nc))
        return neighbors

    def valid_placements(self):
        # Round 1: Any spot
        empty_spots = [(r, c) for r in range(GRID_SIZE) for c in range(GRID_SIZE) if self.grid[r][c] is None]
        if not self.history:
            return empty_spots
        
        # Subsequent rounds: Must be adjacent to an existing placement
        valid = set()
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE):
                if self.grid[r][c] is not None:
                    for nr, nc in self.get_neighbors(r, c):
                        if self.grid[nr][nc] is None:
                            valid.add((nr, nc))
        return list(valid)

    def place(self, r, c, biome, elevation):
        assert self.grid[r][c] is None
        self.grid[r][c] = {'biome': biome, 'elevation': elevation}
        self.history.append((r, c, biome, elevation))

    def calculate_score(self):
        score_breakdown = {
            'forest': 0,
            'river': 0,
            'meadow': 0,
            'mountain': 0,
            'harmony': 0,
            'total': 0
        }

        # 1. Forest clusters
        # Connected components of Forests
        visited = set()
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE):
                cell = self.grid[r][c]
                if cell and cell['biome'] == 'Forest' and (r, c) not in visited:
                    cluster_size = 0
                    q = deque([(r, c)])
                    visited.add((r, c))
                    while q:
                        curr_r, curr_c = q.popleft()
                        cluster_size += 1
                        for nr, nc in self.get_neighbors(curr_r, curr_c):
                            n_cell = self.grid[nr][nc]
                            if n_cell and n_cell['biome'] == 'Forest' and (nr, nc) not in visited:
                                visited.add((nr, nc))
                                q.append((nr, nc))
                    # Score cluster:
                    # 1: 0 pts, 2: 4 pts, 3: 8 pts, 4+: 13 pts per 4, extra 3 per additional
                    if cluster_size == 2:
                        score_breakdown['forest'] += 4
                    elif cluster_size == 3:
                        score_breakdown['forest'] += 8
                    elif cluster_size >= 4:
                        score_breakdown['forest'] += 13 + (cluster_size - 4) * 3

        # 2. Rivers:
        # River tiles score:
        # - 2 pts if connected to another River
        # - 2 bonus pts for each neighboring Forest or Meadow (water fertilizing flora!)
        # - 2 bonus pts for Downhill Flow (adjacent to a Mountain or higher-elevation River)
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE):
                cell = self.grid[r][c]
                if cell and cell['biome'] == 'River':
                    has_river_neighbor = False
                    flora_neighbors = 0
                    has_downhill_flow = False

                    for nr, nc in self.get_neighbors(r, c):
                        n_cell = self.grid[nr][nc]
                        if n_cell:
                            if n_cell['biome'] == 'River':
                                has_river_neighbor = True
                                if n_cell['elevation'] > cell['elevation']:
                                    has_downhill_flow = True
                            elif n_cell['biome'] == 'Mountain':
                                has_downhill_flow = True
                            elif n_cell['biome'] in ('Forest', 'Meadow'):
                                flora_neighbors += 1

                    tile_score = 0
                    if has_river_neighbor:
                        tile_score += 2
                    if has_downhill_flow:
                        tile_score += 2
                    tile_score += (flora_neighbors * 2)
                    score_breakdown['river'] += tile_score

        # 3. Meadows:
        # Meadows reward biodiversity!
        # Scores 2 pts per unique adjacent biome type (Forest, River, Mountain)
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE):
                cell = self.grid[r][c]
                if cell and cell['biome'] == 'Meadow':
                    adjacent_biomes = set()
                    for nr, nc in self.get_neighbors(r, c):
                        n_cell = self.grid[nr][nc]
                        if n_cell and n_cell['biome'] != 'Meadow':
                            adjacent_biomes.add(n_cell['biome'])
                    score_breakdown['meadow'] += len(adjacent_biomes) * 3

        # 4. Mountains:
        # Mountain elevation points:
        # - Scores direct points equal to elevation (1 to 6)
        # - "Lonely Peak" bonus: +4 pts if elevation >= 5 and NO adjacent mountains!
        for r in range(GRID_SIZE):
            for c in range(GRID_SIZE):
                cell = self.grid[r][c]
                if cell and cell['biome'] == 'Mountain':
                    pts = cell['elevation']
                    has_mountain_neighbor = any(
                        self.grid[nr][nc] and self.grid[nr][nc]['biome'] == 'Mountain'
                        for nr, nc in self.get_neighbors(r, c)
                    )
                    if not has_mountain_neighbor and cell['elevation'] >= 5:
                        pts += 4
                    score_breakdown['mountain'] += pts

        # 5. Valley Harmony Bonus:
        # +4 pts for each completely filled row or column (5 tiles filled out of 5)
        for r in range(GRID_SIZE):
            if all(self.grid[r][c] is not None for c in range(GRID_SIZE)):
                score_breakdown['harmony'] += 4

        for c in range(GRID_SIZE):
            if all(self.grid[r][c] is not None for r in range(GRID_SIZE)):
                score_breakdown['harmony'] += 4

        score_breakdown['total'] = (
            score_breakdown['forest'] +
            score_breakdown['river'] +
            score_breakdown['meadow'] +
            score_breakdown['mountain'] +
            score_breakdown['harmony']
        )
        return score_breakdown

def simulate_game(strategy='smart'):
    board = VerdantValleyBoard()
    for round_num in range(1, TOTAL_ROUNDS + 1):
        d1 = random.randint(1, 6)
        d2 = random.randint(1, 6)

        # Two possible combinations:
        # Combo A: d1 is Biome, d2 is Elevation
        # Combo B: d2 is Biome, d1 is Elevation
        opts = [
            (dice_to_biome(d1), d2),
            (dice_to_biome(d2), d1)
        ]

        valid_spots = board.valid_placements()
        if not valid_spots:
            break

        if strategy == 'random':
            biome, elev = random.choice(opts)
            r, c = random.choice(valid_spots)
            board.place(r, c, biome, elev)
        elif strategy == 'smart':
            # Evaluate all possible valid moves and pick the one with best immediate + heuristic score
            best_score = -999
            best_move = None
            for biome, elev in opts:
                for r, c in valid_spots:
                    board.grid[r][c] = {'biome': biome, 'elevation': elev}
                    score = board.calculate_score()['total']
                    
                    # Add simple positioning heuristic (keep center connected, avoid dead ends)
                    dist_to_center = abs(r - 2) + abs(c - 2)
                    heuristic_val = score * 10 - dist_to_center

                    # If mountain with high elevation, prefer spots with fewer mountain neighbors
                    if biome == 'Mountain' and elev >= 5:
                        heuristic_val += 5

                    if heuristic_val > best_score:
                        best_score = heuristic_val
                        best_move = (r, c, biome, elev)
                    board.grid[r][c] = None

            r, c, biome, elev = best_move
            board.place(r, c, biome, elev)

    return board.calculate_score()

if __name__ == '__main__':
    print("Simulating 1,000 Random Games...")
    random_scores = [simulate_game('random')['total'] for _ in range(1000)]
    print(f"Random Player - Min: {min(random_scores)}, Avg: {sum(random_scores)/len(random_scores):.1f}, Max: {max(random_scores)}")

    print("\nSimulating 1,000 Smart Strategy Games...")
    smart_results = [simulate_game('smart') for _ in range(1000)]
    smart_scores = [res['total'] for res in smart_results]
    print(f"Smart Player - Min: {min(smart_scores)}, Avg: {sum(smart_scores)/len(smart_scores):.1f}, Max: {max(smart_scores)}")

    # Score breakdown averages for smart player
    avg_forest = sum(r['forest'] for r in smart_results) / 1000
    avg_river = sum(r['river'] for r in smart_results) / 1000
    avg_meadow = sum(r['meadow'] for r in smart_results) / 1000
    avg_mountain = sum(r['mountain'] for r in smart_results) / 1000
    avg_harmony = sum(r['harmony'] for r in smart_results) / 1000
    print("\nAverage Score Breakdown (Smart Strategy):")
    print(f"  Forest:   {avg_forest:.1f} pts")
    print(f"  River:    {avg_river:.1f} pts")
    print(f"  Meadow:   {avg_meadow:.1f} pts")
    print(f"  Mountain: {avg_mountain:.1f} pts")
    print(f"  Harmony:  {avg_harmony:.1f} pts")
