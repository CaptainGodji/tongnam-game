// การเชื่อมต่อห้องผ่าน Firebase Realtime Database (ไม่มีกติกาเกมอยู่ในไฟล์นี้)
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {initializeAuth, browserSessionPersistence, inMemoryPersistence, signInAnonymously, connectAuthEmulator} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getDatabase, connectDatabaseEmulator, ref, get, set, update, remove, push, onValue, onChildAdded, onDisconnect, serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DAY = 864e5;
let db, auth;

async function signIn(cfg) {
  if (!db) {
    const app = initializeApp(cfg);
    // เก็บตัวตนแยกตามแท็บ เปิดสองแท็บจึงเป็นผู้เล่นสองคนได้
    auth = initializeAuth(app, {persistence: [browserSessionPersistence, inMemoryPersistence]});
    db = getDatabase(app);
    if (cfg.emulator) {
      if (cfg.emulator.auth) connectAuthEmulator(auth, cfg.emulator.auth, {disableWarnings: true});
      connectDatabaseEmulator(db, 'localhost', cfg.emulator.db);
    }
  }
  if (!auth.currentUser) await signInAnonymously(auth);
  return auth.currentUser.uid;
}

const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LETTERS[b % 32]).join('');

// code ว่าง = สร้างห้องใหม่
export async function enter(cfg, code, name, on) {
  const uid = await signIn(cfg);
  if (!code) {
    for (let i = 0; i < 6 && !code; i++) {
      const c = newCode(), old = (await get(ref(db, `rooms/${c}/meta`))).val();
      if (!old || Date.now() - old.at > DAY) code = c;
    }
    if (!code) throw new Error('busy');
    await set(ref(db, `rooms/${code}/meta`), {host: uid, round: 0, at: serverTimestamp()});
  } else {
    const room = (await get(ref(db, `rooms/${code}`))).val();
    if (!room?.meta) throw new Error('missing');
    if (Object.keys(room.players || {}).filter(u => u !== uid).length >= 4) throw new Error('full');
  }
  const at = p => ref(db, `rooms/${code}/${p}`), me = at(`players/${uid}`), quiet = e => console.warn('net', e.message);
  let open = true, state = '[]', offs = [];
  const hello = async () => { await onDisconnect(me).remove(); await set(me, {n: name, s: state, t: serverTimestamp()}); };
  await hello();
  let first = true;
  offs.push(onValue(ref(db, '.info/connected'), s => { const up = s.val() === true; on.status(up); if (up && !first && open) hello().catch(quiet); if (up) first = false; }));
  offs.push(onValue(at('meta'), s => on.meta(s.val())));
  offs.push(onValue(at('players'), s => on.players(s.val() || {})));
  offs.push(onValue(at('world'), s => s.val() && on.world(s.val())));
  offs.push(onChildAdded(at('ev'), s => {
    const v = s.val();
    if (v.u !== uid) on.event(v.u, v.e);
    setTimeout(() => { if (open && (v.u === uid || on.isHost())) remove(s.ref).catch(() => {}); }, v.u === uid ? 4000 : 9000);
  }));
  return {
    uid, code,
    player(s) { state = s; set(me, {n: name, s, t: serverTimestamp()}).catch(quiet); },
    world(s) { set(at('world'), s).catch(quiet); },
    event(e) { set(push(at('ev')), {u: uid, e, t: serverTimestamp()}).catch(quiet); },
    meta(m) { update(at('meta'), {...m, at: serverTimestamp()}).catch(quiet); },
    async leave(last) {
      open = false; offs.forEach(f => f());
      try { await onDisconnect(me).cancel(); if (last) await remove(ref(db, `rooms/${code}`)).catch(() => remove(me)); else await remove(me); } catch (e) { quiet(e); }
    }
  };
}
