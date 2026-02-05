export class Reel {
  constructor(element, id) {
    this.element = element;
    this.id = id;
    this.symbols = ['🍒', '🍋', '🍇', '🍉', '🔔', '💎', '🃏', '🌟', '💰'];
    this.symbolMap = {
      '🍒': 'cherry', '🍋': 'lemon', '🍇': 'grape', '🍉': 'watermelon',
      '🔔': 'bell', '💎': 'diamond', '🃏': 'wild', '🌟': 'scatter', '💰': 'bonus'
    };
    this.currentSymbols = [];
    this.isSpinning = false;

    // Create the "strip" container inside the reel element
    this.strip = document.createElement('div');
    this.strip.className = 'reel-strip';
    this.element.appendChild(this.strip);

    // Initialize with random symbols
    this.init();
  }

  getRandomSymbol() {
    return this.symbols[Math.floor(Math.random() * this.symbols.length)];
  }

  init() {
    this.currentSymbols = [
      this.getRandomSymbol(),
      this.getRandomSymbol(),
      this.getRandomSymbol()
    ];
    this.renderStatic(this.currentSymbols);
  }

  renderStatic(symbols) {
    this.strip.style.transition = 'none';
    this.strip.style.transform = 'translateY(0)';
    this.strip.innerHTML = '';

    symbols.forEach(symbol => {
      const el = document.createElement('div');
      el.className = `symbol ${this.symbolMap[symbol]}`;
      el.textContent = symbol;
      this.strip.appendChild(el);
    });
  }

  async spin(finalSymbols, delay = 0) {
    if (this.isSpinning) return;
    this.isSpinning = true;

    // 1. Build a long strip for the animation
    // Reverse order for "falling down" effect:
    // [Final] (Top)
    // [Randoms]
    // [Current] (Bottom - Initial View)
    const spinLength = 20; // How many symbols to "pass"
    const randoms = Array.from({ length: spinLength }, () => this.getRandomSymbol());

    const fullStrip = [
      ...finalSymbols,
      ...randoms,
      ...this.currentSymbols
    ];

    // 2. Render the full strip immediately
    this.strip.innerHTML = '';
    fullStrip.forEach(symbol => {
      const el = document.createElement('div');
      el.className = `symbol ${this.symbolMap[symbol]}`;
      el.textContent = symbol;
      this.strip.appendChild(el);
    });

    // 3. Force reflow to ensure browser accepts the new DOM before transitioning
    this.strip.offsetHeight;

    // 4. Animate
    // Calculate distance: (total symbols - 3 visible) * 100px
    const outputHeight = 100; // per symbol
    const totalDistance = (fullStrip.length - 3) * outputHeight;

    // Set initial position to show the BOTTOM (Current symbols)
    this.strip.style.transition = 'none';
    this.strip.style.transform = `translateY(-${totalDistance}px)`;

    // Force reflow again to apply the initial transform
    this.strip.offsetHeight;

    // Flight delay logic
    await new Promise(r => setTimeout(r, delay));

    // Animate to 0 (Show Top/Final)
    this.strip.style.transition = `transform 2s cubic-bezier(0.25, 1, 0.5, 1)`;
    this.strip.style.transform = `translateY(0)`; // Move to top matching Final Symbols

    // 5. Wait for animation to finish
    await new Promise(r => setTimeout(r, 2000)); // Match transition duration

    // 6. Reset to static state (remove the long strip, keep only final symbols)
    this.currentSymbols = finalSymbols;
    this.renderStatic(this.currentSymbols);
    this.isSpinning = false;
  }
}
