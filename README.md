# Nokia Mario

Canvas Mario game (32 levels). Works on GitHub Pages in two ways:

* **Straight from the branch** – Settings > Pages > "Deploy from a branch" (`main`, `/ (root)`). `index.html` loads `./src/main.js` with a *relative* path, so no build is needed.
* **Built** – Settings > Pages > "GitHub Actions" uses `.github/workflows/pages.yml` (`npm run build` -> single-file `dist/index.html`).

## Controls
| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys | ◀ ▶ |
| Jump / **double jump** (press again in the air, max 2 per landing) | Up / Space / Z / X | JUMP |
| Run | Shift | RUN |
| Fireball / **Yoshi tongue** | C, F (or Shift) | FIRE/TONGUE |
| Pipe / dismount Yoshi | Down | ▼ |

Yoshi appears from world 4 onward: jump on him to ride. The tongue eats enemies and coins.
