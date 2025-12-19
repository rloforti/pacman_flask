
# Pac-Man (Simple, Flask)

A simple grid-based Pac-Man clone on HTML5 Canvas, served by Flask.

## Layout
```
pacman_flask/
├─ app.py
├─ requirements.txt
├─ templates/
│  └─ index.html
└─ static/
   ├─ styles.css
   └─ pacman.js
```

## Controls
- **Arrow Keys**: move
- **P**: pause
- **R**: restart

## Rules
- Eat dots (10 points) and power pellets (50 points).
- Power pellets frighten ghosts for a short time; touch frightened ghosts to send them home (+200).
- Lose a life when a ghost touches you while not frightened. Game over when lives reach 0.
- Clear the level by eating all dots/pellets.

## Run locally
```bash
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py
# open http://localhost:5000
```

## Deploy to Render
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `gunicorn app:app`
- Set **Root Directory** to `pacman_flask` or place these files at repo root.
