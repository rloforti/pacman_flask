// Simple Pac-Man clone (grid-based)
(function(){
  const TILE = 24; // px per tile
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');

  // Map legend: '#' wall, '.' dot, 'o' power pellet, ' ' empty, 'T' tunnel (treated as empty with wrap)
  const MAP = [
    '###########################',
    '#...........##...........#',
    '#.###.#####.##.#####.###.#',
    '#o# #.#   #.##.#   #.# #o#',
    '#.###.# # #.##.# # #.###.#',
    '#.....# # .... # # .....#',
    '#####.# ##### #### #.#####',
    '    #.#     #    # #.#    ',
    '#####.##### # #### #.#####',
    '#.....#     #      #.....#',
    '#.###.# ########## #.###.#',
    '#o... #    G  P    # ...o#',
    '#.###.# ########## #.###.#',
    '#.....#            #.....#',
    '###########################'
  ];
  // Normalize rows to same length
  const COLS = Math.max(...MAP.map(r=>r.length));
  const ROWS = MAP.length;

  canvas.width = COLS*TILE;
  canvas.height = ROWS*TILE;

  const WALL = '#';
  const DOT = '.';
  const PELLET = 'o';

  // Game state
  let grid = MAP.map(r=>r.padEnd(COLS,' ').split(''));
  let score = 0;
  let lives = 3;
  let paused = false;
  let dead = false;
  let frightenedTicks = 0; // ghosts frightened when > 0

  // Entities
  const pac = {x:0,y:0, dx:0, dy:0, mouthPhase:0};
  const ghosts = [];

  // Init positions: find 'P' and 'G' in map
  for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) {
    const c = grid[y][x];
    if (c === 'P') { pac.x = x; pac.y = y; grid[y][x] = ' '; }
    if (c === 'G') { ghosts.push({x, y, dx:1, dy:0, color:'#f87171', homeX:x, homeY:y}); grid[y][x] = ' '; }
  }
  // ensure at least two ghosts
  if (ghosts.length < 2) {
    ghosts.push({x:pac.x-2, y:pac.y, dx:0, dy:1, color:'#60a5fa', homeX:pac.x-2, homeY:pac.y});
  }

  function canMove(x,y){
    if (y<0||y>=ROWS) return false;
    if (x<0||x>=COLS) return false;
    return grid[y][x] !== WALL;
  }

  function wrapIfTunnel(x,y){
    // allow wrap on open edges (spaces) for tunnel-like effect
    if (x < 0) x = COLS-1;
    if (x >= COLS) x = 0;
    return {x,y};
  }

  function setDir(dx,dy){
    const nx = pac.x + dx, ny = pac.y + dy;
    if (canMove(nx,ny)) { pac.dx = dx; pac.dy = dy; }
  }

  function step(){
    if (paused || dead) return;

    // Move Pac-Man
    let nx = pac.x + pac.dx, ny = pac.y + pac.dy;
    ({x:nx,y:ny} = wrapIfTunnel(nx,ny));
    if (canMove(nx,ny)) { pac.x = nx; pac.y = ny; pac.mouthPhase ^= 1; }

    // Eat
    if (grid[pac.y][pac.x] === DOT) { grid[pac.y][pac.x] = ' '; score += 10; }
    else if (grid[pac.y][pac.x] === PELLET) { grid[pac.y][pac.x] = ' '; score += 50; frightenedTicks = 60; }

    // Move ghosts
    for (const g of ghosts) {
      // choose direction
      const options = [
        {dx:1, dy:0}, {dx:-1, dy:0}, {dx:0, dy:1}, {dx:0, dy:-1}
      ].filter(o => !(o.dx === -g.dx && o.dy === -g.dy));
      let best = null;
      if (frightenedTicks>0) {
        // random choice among valid moves
        const valid = options.filter(o => canMove(g.x+o.dx, g.y+o.dy));
        best = valid.length ? valid[Math.floor(Math.random()*valid.length)] : null;
      } else {
        // chase: minimize Manhattan distance
        const valid = options.filter(o => canMove(g.x+o.dx, g.y+o.dy));
        let min = 1e9;
        for (const o of valid) {
          const d = Math.abs((g.x+o.dx)-pac.x) + Math.abs((g.y+o.dy)-pac.y);
          if (d < min) { min = d; best = o; }
        }
      }
      if (best) { g.dx = best.dx; g.dy = best.dy; }
      let gx = g.x + g.dx, gy = g.y + g.dy;
      ({x:gx,y:gy} = wrapIfTunnel(gx,gy));
      if (canMove(gx,gy)) { g.x = gx; g.y = gy; } else { g.dx = 0; g.dy = 0; }
    }

    // Collisions
    for (const g of ghosts) {
      if (g.x === pac.x && g.y === pac.y) {
        if (frightenedTicks>0) {
          score += 200; // eat ghost
          g.x = g.homeX; g.y = g.homeY; g.dx = 1; g.dy = 0;
        } else {
          // lose life
          lives--; livesEl.textContent = lives;
          if (lives <= 0) { dead = true; }
          // reset positions
          pac.x = pacStart.x; pac.y = pacStart.y; pac.dx = 0; pac.dy = 0;
          for (const gh of ghosts) { gh.x = gh.homeX; gh.y = gh.homeY; gh.dx = 1; gh.dy = 0; }
          break;
        }
      }
    }

    // Win condition: no dots/pellets left
    let remaining = 0;
    for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) {
      const c = grid[y][x]; if (c === DOT || c === PELLET) remaining++;
    }
    if (remaining === 0) { paused = true; }

    if (frightenedTicks>0) frightenedTicks--;

    updateHUD();
    draw();
  }

  const pacStart = {x: pac.x, y: pac.y};

  function updateHUD(){
    scoreEl.textContent = score;
  }

  function draw(){
    // bg
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0,0,canvas.width,canvas.height);

    // draw maze
    for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) {
      const c = grid[y][x];
      const px = x*TILE, py = y*TILE;
      if (c === WALL) {
        ctx.fillStyle = '#1e3a8a'; // wall blue
        ctx.fillRect(px,py,TILE,TILE);
      } else {
        // dots and pellets
        if (c === DOT) { ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.arc(px+TILE/2, py+TILE/2, 3, 0, Math.PI*2); ctx.fill(); }
        else if (c === PELLET) { ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(px+TILE/2, py+TILE/2, 6, 0, Math.PI*2); ctx.fill(); }
      }
    }

    // draw ghosts
    for (const g of ghosts) {
      const px = g.x*TILE + TILE/2, py = g.y*TILE + TILE/2;
      ctx.beginPath();
      ctx.fillStyle = frightenedTicks>0 ? '#60a5fa' : g.color;
      ctx.arc(px, py, TILE*0.38, 0, Math.PI*2);
      ctx.fill();
    }

    // draw Pac-Man
    const mouth = pac.mouthPhase ? 0.35 : 0.15; // open/close
    const px = pac.x*TILE + TILE/2, py = pac.y*TILE + TILE/2;
    ctx.beginPath();
    ctx.fillStyle = '#facc15';
    ctx.moveTo(px,py);
    const ang = Math.atan2(pac.dy, pac.dx) || 0; // mouth direction
    ctx.arc(px, py, TILE*0.4, ang+mouth, ang+Math.PI*2-mouth);
    ctx.lineTo(px,py);
    ctx.fill();

    if (paused || dead) {
      ctx.fillStyle='rgba(0,0,0,0.6)';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='#e2e8f0';
      ctx.textAlign='center';
      ctx.font='bold 24px system-ui';
      ctx.fillText(dead? 'Game Over (R to restart)' : 'Level Clear! (R to restart)', canvas.width/2, canvas.height/2);
    }
  }

  // input
  window.addEventListener('keydown', (e)=>{
    switch(e.key.toLowerCase()){
      case 'arrowleft': setDir(-1,0); break;
      case 'arrowright': setDir(1,0); break;
      case 'arrowup': setDir(0,-1); break;
      case 'arrowdown': setDir(0,1); break;
      case 'p': paused = !paused; break;
      case 'r': restart(); break;
    }
    draw();
  });

  function restart(){
    // reset grid and state from MAP
    grid = MAP.map(r=>r.padEnd(COLS,' ').split(''));
    score = 0; lives = 3; frightenedTicks = 0; paused=false; dead=false;
    // reset positions
    pac.dx = 0; pac.dy = 0; pac.mouthPhase = 0;
    let foundP = false; ghosts.length = 0;
    for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) {
      const c = grid[y][x];
      if (c === 'P') { pac.x = x; pac.y = y; pacStart.x = x; pacStart.y = y; grid[y][x] = ' '; foundP=true; }
      if (c === 'G') { ghosts.push({x,y,dx:1,dy:0,color:'#f87171',homeX:x,homeY:y}); grid[y][x] = ' '; }
    }
    if (!foundP) { pac.x = Math.floor(COLS/2); pac.y = Math.floor(ROWS/2); pacStart.x=pac.x; pacStart.y=pac.y; }
    if (ghosts.length < 2) ghosts.push({x:pac.x-2,y:pac.y,dx:0,dy:1,color:'#60a5fa',homeX:pac.x-2,homeY:pac.y});
    livesEl.textContent = lives; updateHUD(); draw();
  }

  // start loop
  setInterval(step, 140); // fixed speed
  livesEl.textContent = lives; updateHUD(); draw();
})();
