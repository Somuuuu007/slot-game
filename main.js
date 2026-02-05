import { Reel } from './src/Reel.js';

class SlotMachine {
    constructor() {
        this.reels = [];
        this.isSpinning = false;
        this.isAutoSpinning = false;
        this.paylines = [
            // 20 Paylines (Rows: 0=Top, 1=Middle, 2=Bottom)
            [1, 1, 1, 1, 1], // 1. Middle
            [0, 0, 0, 0, 0], // 2. Top
            [2, 2, 2, 2, 2], // 3. Bottom
            [0, 1, 2, 1, 0], // 4. V
            [2, 1, 0, 1, 2], // 5. Inverted V
            [0, 0, 1, 0, 0], // 6
            [2, 2, 1, 2, 2], // 7
            [1, 2, 2, 2, 1], // 8
            [1, 0, 0, 0, 1], // 9
            [0, 1, 1, 1, 0], // 10
            [2, 1, 1, 1, 2], // 11
            [0, 1, 0, 1, 0], // 12
            [2, 1, 2, 1, 2], // 13
            [1, 0, 1, 0, 1], // 14
            [1, 2, 1, 2, 1], // 15
            [0, 1, 2, 2, 2], // 16
            [2, 1, 0, 0, 0], // 17
            [0, 0, 0, 1, 2], // 18
            [2, 2, 2, 1, 0], // 19
            [0, 2, 0, 2, 0]  // 20
        ];
        this.PAYTABLE = {
            '🍒': 10, '🍋': 20, '🍇': 30, '🍉': 40, '🔔': 50, '💎': 100,
            '💰': 500, '🌟': 0, '🃏': 0 // Specials handled separately
        };

        this.init();
    }

    init() {
        const container = document.getElementById('reels-container');

        // Create 5 reels
        for (let i = 0; i < 5; i++) {
            const reelEl = document.createElement('div');
            reelEl.className = 'reel';
            container.appendChild(reelEl);
            this.reels.push(new Reel(reelEl, i));
        }

        // Bind controls
        document.getElementById('spin-btn').addEventListener('click', () => {
            this.isAutoSpinning = false; // Manual click stops auto
            this.updateAutoBtn();
            this.spin();
        });

        document.getElementById('auto-btn').addEventListener('click', () => {
            this.toggleAutoSpin();
        });
    }

    toggleAutoSpin() {
        this.isAutoSpinning = !this.isAutoSpinning;
        this.updateAutoBtn();
        if (this.isAutoSpinning && !this.isSpinning) {
            this.spin();
        }
    }

    updateAutoBtn() {
        const btn = document.getElementById('auto-btn');
        if (this.isAutoSpinning) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    }

    generateResults() {
        // Determine the final symbols for each reel (3 rows)
        // For now, completely random.
        // In a real game, this would be determined by a server or weighted RNG.
        return this.reels.map(reel => [
            reel.getRandomSymbol(),
            reel.getRandomSymbol(),
            reel.getRandomSymbol()
        ]);
    }

    async spin() {
        if (this.isSpinning) return;
        this.isSpinning = true;
        const btn = document.getElementById('spin-btn');
        btn.disabled = true;
        this.setMessage('Spinning...');

        // Remove previous win highlights
        document.querySelectorAll('.symbol').forEach(el => el.classList.remove('win'));

        // 1. Determine Results
        const finalGrid = this.generateResults();

        // 2. Trigger Spin on all reels with slight delays
        const spinPromises = this.reels.map((reel, index) => {
            // Pass the COLUMN of symbols for this reel
            return reel.spin(finalGrid[index], index * 100);
        });

        await Promise.all(spinPromises);

        // 3. Evaluate Wins
        this.evaluateWins(finalGrid);

        this.isSpinning = false;
        btn.disabled = false;

        // Auto Spin Check
        if (this.isAutoSpinning) {
            setTimeout(() => {
                if (this.isAutoSpinning) this.spin();
            }, 1500); // 1.5s delay between spins
        }
    }

    evaluateWins(grid) {
        let totalWin = 0;
        let winningLines = [];
        let scatterCount = 0;

        // Transpose grid for easier access? 
        // Grid structure: grid[col][row]
        // Paylines are defined as [row_idx_for_col0, row_idx_for_col1, ...]

        // Check Paylines
        this.paylines.forEach((pattern, lineIdx) => {
            const lineSymbols = pattern.map((row, col) => grid[col][row]);

            // Check for match (at least 3 from left)
            // Logic: First symbol (or Wild) defines the match.
            let firstSymbol = lineSymbols[0];
            let matchCount = 1;
            let currentSymbol = firstSymbol;

            // Determine the "target" symbol for the line (handling starting Wilds)
            // If starts with Wild, look ahead for first non-wild
            let targetSymbol = firstSymbol;
            if (targetSymbol === '🃏') {
                const firstNonWild = lineSymbols.find(s => s !== '🃏');
                if (firstNonWild) targetSymbol = firstNonWild;
                else targetSymbol = '💎'; // All wilds = Jackpot (treat as high val)
            }

            // Count matches
            for (let i = 1; i < lineSymbols.length; i++) {
                const s = lineSymbols[i];
                if (s === targetSymbol || s === '🃏') {
                    matchCount++;
                } else {
                    break;
                }
            }

            if (matchCount >= 3) {
                // We have a win
                // Calculate Score (simplified)
                // Bonus for 4 or 5
                let winVal = (this.PAYTABLE[targetSymbol] || 0) * (matchCount - 2);
                totalWin += winVal;
                winningLines.push({ lineIdx, pattern, matchCount });
                console.log(`Win Line ${lineIdx + 1}: ${matchCount}x ${targetSymbol}`);
            }
        });

        // Check Scatters (🌟) - anywhere
        grid.flat().forEach(s => {
            if (s === '🌟') scatterCount++;
        });

        if (scatterCount >= 3) {
            this.setMessage(`FREE SPINS TRIGGERED! (${scatterCount} Scatters)`);
            totalWin += 1000; // Bonus for scatters
        }

        if (totalWin > 0) {
            this.setMessage(`WIN! Points: ${totalWin}`);
            // Highlight winning lines
            winningLines.forEach(win => {
                // win.pattern is [row, row, row, row, row]
                win.pattern.forEach((row, col) => {
                    if (col < win.matchCount) { // Visualizing only the matched symbols
                        try {
                            const reel = this.reels[col];
                            // strip.children matches the rows 0, 1, 2
                            const symbolEl = reel.strip.children[row];
                            if (symbolEl) symbolEl.classList.add('win');
                        } catch (e) {
                            console.error("Error highlighting", e);
                        }
                    }
                });
            });
        } else {
            this.setMessage('Try Again');
        }

        this.addToHistory(totalWin);
    }

    addToHistory(amount) {
        const list = document.getElementById('history-list');
        const emptyMsg = list.querySelector('.empty-history');
        if (emptyMsg) emptyMsg.remove();

        const item = document.createElement('div');
        item.className = `history-item ${amount > 0 ? 'win' : 'loss'}`;

        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        item.innerHTML = `
            <div class="history-info">
                <div class="history-label">${amount > 0 ? 'WIN' : 'Spin'}</div>
                <div class="history-time">${time}</div>
            </div>
            <div class="history-val">${amount > 0 ? '+' + amount : '-'}</div>
        `;

        // Add to top
        list.insertBefore(item, list.firstChild);

        // Limit history to 20 items
        if (list.children.length > 20) {
            list.lastChild.remove();
        }
    }

    setMessage(msg) {
        document.getElementById('message-display').textContent = msg;
    }
}

// Start Game
window.addEventListener('DOMContentLoaded', () => {
    new SlotMachine();
});
