import { io } from 'socket.io-client';

const SERVER = 'http://localhost:3001';
const DELAY = ms => new Promise(r => setTimeout(r, ms));

const colors = { p1: '\x1b[33m', p2: '\x1b[36m', p3: '\x1b[35m', reset: '\x1b[0m', green: '\x1b[32m', red: '\x1b[31m', bold: '\x1b[1m' };

function log(color, label, msg) {
  console.log(`${color}[${label}]${colors.reset} ${msg}`);
}

function createPlayer(name, color) {
  return new Promise((resolve) => {
    const socket = io(SERVER, { transports: ['websocket'] });
    const player = { name, socket, color, roomId: null, seatIndex: null, gameState: null, actionsDone: 0 };

    socket.on('connect', () => {
      log(color, name, `Conectado (id: ${socket.id})`);
      resolve(player);
    });

    socket.on('game_state_update', (state) => {
      player.gameState = state;
    });

    socket.on('joined_room', (data) => {
      player.roomId = data.roomId;
      player.seatIndex = data.seatIndex;
      log(color, name, `Unido a sala ${data.roomId.slice(0,8)}... (asiento ${data.seatIndex})`);
    });

    socket.on('chat_message', (msg) => {
      if (msg.playerName !== name) {
        log(color, name, `Chat de ${msg.playerName}: "${msg.message}"`);
      }
    });

    socket.on('error', (err) => {
      log(colors.red, name, `ERROR: ${err.message}`);
    });
  });
}

async function waitForPhase(player, phase, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (player.gameState?.phase === phase) return true;
    await DELAY(200);
  }
  return false;
}

async function waitForMyTurn(player, timeout = 35000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const gs = player.gameState;
    if (gs && gs.currentPlayerSeatIndex === player.seatIndex &&
        ['preflop','flop','turn','river'].includes(gs.phase)) {
      return gs;
    }
    await DELAY(200);
  }
  return null;
}

async function playTurn(player) {
  const gs = await waitForMyTurn(player);
  if (!gs) { log(player.color, player.name, 'Turno no llegó (timeout)'); return false; }

  const me = gs.players.find(p => p.id === player.socket.id);
  if (!me) return false;

  const callAmt = gs.currentBet - me.bet;
  const canCheck = callAmt === 0;

  player.actionsDone++;

  if (player.name === 'Carlos' && player.actionsDone % 3 === 0) {
    // Carlos sube a veces
    const raiseAmt = Math.min(gs.currentBet * 2 + gs.bigBlind, me.chips + me.bet);
    log(player.color, player.name, `Sube a $${raiseAmt} (bote: $${gs.pot})`);
    player.socket.emit('player_action', { type: 'raise', amount: raiseAmt });
  } else if (canCheck) {
    log(player.color, player.name, `Pasa (bote: $${gs.pot})`);
    player.socket.emit('player_action', { type: 'check' });
  } else {
    log(player.color, player.name, `Iguala $${callAmt} (bote: $${gs.pot})`);
    player.socket.emit('player_action', { type: 'call' });
  }
  return true;
}

async function runHand(players, handNum) {
  console.log(`\n${colors.bold}${colors.green}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
  console.log(`${colors.bold}${colors.green}  MANO #${handNum}${colors.reset}`);
  console.log(`${colors.bold}${colors.green}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}\n`);

  // Wait for preflop
  const gotPreflop = await waitForPhase(players[0], 'preflop', 8000);
  if (!gotPreflop) { console.log('  Esperando preflop...'); return false; }

  const gs = players[0].gameState;
  console.log(`  Dealer seat: ${gs.dealerSeatIndex}  |  Blinds: $${gs.smallBlind}/$${gs.bigBlind}  |  Bote inicial: $${gs.pot}`);

  // Show hole cards for each player
  for (const p of players) {
    const me = p.gameState?.players.find(pl => pl.id === p.socket.id);
    if (me?.holeCards.length) {
      const cards = me.holeCards.map(c => `${c.rank}${c.suit}`).join(' ');
      log(p.color, p.name, `Cartas privadas: [${cards}]  Fichas: $${me.chips}`);
    }
  }

  // Play through all betting rounds
  const phases = ['preflop', 'flop', 'turn', 'river', 'showdown'];
  for (const phase of phases) {
    if (phase === 'showdown') break;

    await waitForPhase(players[0], phase, 5000);

    const phaseGs = players[0].gameState;
    if (phaseGs?.communityCards.length) {
      const comm = phaseGs.communityCards.map(c => `${c.rank}${c.suit}`).join(' ');
      console.log(`\n  ${colors.bold}${phase.toUpperCase()}${colors.reset}: [${comm}]  Bote: $${phaseGs.pot}`);
    }

    // Each player acts until phase advances
    let prevPhase = phase;
    let maxActions = 15;
    while (maxActions-- > 0) {
      // Find who acts
      let acted = false;
      for (const p of players) {
        const pgs = p.gameState;
        if (!pgs || pgs.phase !== prevPhase) { acted = false; break; }
        if (pgs.currentPlayerSeatIndex === p.seatIndex) {
          await playTurn(p);
          await DELAY(300);
          acted = true;
          break;
        }
      }
      // Check if phase changed
      await DELAY(400);
      const curPhase = players[0].gameState?.phase;
      if (curPhase !== prevPhase) break;
      if (!acted) await DELAY(500);
    }
  }

  // Wait for showdown
  const gotShowdown = await waitForPhase(players[0], 'showdown', 10000);
  if (gotShowdown) {
    const sdGs = players[0].gameState;
    console.log(`\n  ${colors.bold}${colors.green}SHOWDOWN${colors.reset}`);

    // Show all cards
    for (const p of players) {
      const sdMe = sdGs?.players.find(pl => pl.id === p.socket.id);
      if (sdMe) {
        const cards = sdMe.holeCards.map(c => `${c.rank}${c.suit}`).join(' ');
        const status = sdMe.status === 'folded' ? '(retirado)' : `[${cards}]${sdMe.handDescription ? ' - '+sdMe.handDescription : ''}`;
        log(p.color, p.name, `${status}  Fichas: $${sdMe.chips}`);
      }
    }

    if (sdGs?.winners?.length) {
      console.log('');
      for (const w of sdGs.winners) {
        console.log(`  ${colors.bold}${colors.green}GANADOR: ${w.playerName} +$${w.amount} (${w.handDescription})${colors.reset}`);
      }
    }
  }

  return true;
}

async function main() {
  console.log(`\n${colors.bold}╔══════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bold}║   POKER TEST - 3 JUGADORES               ║${colors.reset}`);
  console.log(`${colors.bold}╚══════════════════════════════════════════╝${colors.reset}\n`);

  // Connect 3 players
  console.log('Conectando jugadores...\n');
  const [p1, p2, p3] = await Promise.all([
    createPlayer('Ana', colors.p1),
    createPlayer('Bob', colors.p2),
    createPlayer('Carlos', colors.p3),
  ]);

  await DELAY(500);

  // P1 creates room
  log(colors.p1, 'Ana', 'Creando mesa "Mesa Test 3J"...');
  p1.socket.emit('create_room', {
    roomName: 'Mesa Test 3J',
    maxPlayers: 6,
    smallBlind: 10,
    bigBlind: 20,
    playerName: 'Ana',
  });

  await DELAY(1000);

  // P2 and P3 join
  log(colors.p2, 'Bob', 'Uniéndose a la mesa...');
  p2.socket.emit('join_room', { roomId: p1.roomId, playerName: 'Bob' });

  await DELAY(500);

  log(colors.p3, 'Carlos', 'Uniéndose a la mesa...');
  p3.socket.emit('join_room', { roomId: p1.roomId, playerName: 'Carlos' });

  await DELAY(500);

  // Send a chat message
  p1.socket.emit('chat_message', { message: '¡Buena suerte a todos!', playerName: 'Ana' });

  // Play 3 hands
  const players = [p1, p2, p3];
  for (let hand = 1; hand <= 3; hand++) {
    const ok = await runHand(players, hand);
    if (!ok) { console.log('  Mano fallida, continuando...'); }
    await DELAY(7000); // wait for next hand to start
  }

  console.log(`\n${colors.bold}${colors.green}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
  console.log(`${colors.bold}${colors.green}  TEST COMPLETADO - 3 manos jugadas${colors.reset}`);
  console.log(`${colors.bold}${colors.green}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}\n`);

  // Final chip counts
  for (const p of players) {
    const me = p.gameState?.players.find(pl => pl.id === p.socket.id);
    if (me) log(p.color, p.name, `Fichas finales: $${me.chips}`);
  }

  await DELAY(500);
  p1.socket.disconnect();
  p2.socket.disconnect();
  p3.socket.disconnect();
  process.exit(0);
}

main().catch(err => { console.error('Error:', err); process.exit(1); });
