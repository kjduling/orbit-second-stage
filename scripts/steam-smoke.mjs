/**
 * Manual Steam smoke harness for Phase 0.19 — run with `npm run steam:smoke`.
 *
 * Plain Node (no Electron) exercising the live steamworks.js surface the app
 * depends on: init with the configured app id, identity, lobby create/list/
 * leave, and a web-API auth ticket. Exits non-zero on any failure, so it also
 * works as a "does Steam actually work on this machine" check before longer
 * manual sessions (see design/steam-smoke-test.md for the full procedure).
 *
 * Note: steamworks.js v0.4 exposes P2P primitives only — there are no listen
 * sockets — and Steam never delivers a P2P packet to its own sender, so a
 * single-process send/receive round trip is impossible by design. Two-instance
 * host/join verification lives in Part B of design/steam-smoke-test.md.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** Valve's public test app, overridable with STEAM_APP_ID for the real App ID. */
const DEFAULT_APP_ID = 480;

function resolveAppId() {
  const parsed = Number.parseInt(process.env.STEAM_APP_ID ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_APP_ID;
}

async function main() {
  let steamworks;
  try {
    steamworks = require('steamworks.js');
  } catch (error) {
    console.error('[smoke] FAIL steamworks.js failed to load:', error);
    process.exit(1);
  }

  const appId = resolveAppId();
  let client;
  try {
    // init() throws when the Steam client is not running. It also starts the
    // library's internal callback pump, so the awaits below resolve on their
    // own — no manual runCallbacks loop needed here.
    client = steamworks.init(appId);
  } catch (error) {
    console.error(`[smoke] FAIL Steam init failed for app ${appId}. Is Steam running?`);
    console.error(error);
    process.exit(1);
  }

  /**
   * Calls `query` until `done(result)` is true or attempts run out, waiting
   * `intervalMs` between tries. Sequential by design — this is a retry poll,
   * not independent work — hence the eslint-disable for no-await-in-loop.
   */
  const pollUntil = async (query, done, { attempts, intervalMs }) => {
    let result = await query();
    for (let attempt = 0; !done(result) && attempt < attempts; attempt++) {
      // eslint-disable-next-line no-await-in-loop -- sequential retry poll
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
      // eslint-disable-next-line no-await-in-loop -- sequential retry poll
      result = await query();
    }
    return result;
  };

  const ok = (message) => console.log(`[smoke] OK   ${message}`);
  const step = async (label, run) => {
    try {
      await run();
      return true;
    } catch (error) {
      console.error(`[smoke] FAIL ${label}:`, error?.message ?? error);
      process.exitCode = 1;
      return false;
    }
  };

  const steamId = client.localplayer.getSteamId().steamId64.toString();
  ok(`initialized app ${appId} as ${client.localplayer.getName()} (${steamId})`);

  await step('register steam callbacks', async () => {
    // The napi boundary wants numeric SteamCallback enum values (client.d.ts):
    // LobbyChatUpdate = 5, P2PSessionRequest = 6. String names throw
    // "Failed to convert napi value into enum `SteamCallback`" — this step is
    // the live proof that registration works (SteamManager relies on it for
    // peer-joined/peer-left events and P2P auto-accept).
    const handles = [client.callback.register(5, () => {}), client.callback.register(6, () => {})];
    for (const handle of handles) handle.disconnect();
    ok('LobbyChatUpdate + P2PSessionRequest registered and disconnected');
  });

  let lobby;
  const created = await step('create public lobby', async () => {
    // LobbyType.Public = 2, max 4 members (see steamworks.js client.d.ts).
    lobby = await client.matchmaking.createLobby(2, 4);
    ok(`created lobby ${lobby.id}`);
  });

  if (created) {
    await step('set lobby metadata', async () => {
      lobby.setData('serverName', 'orbit-smoke');
      lobby.setData('owner', client.localplayer.getName());
      lobby.setData('isPrivate', 'false');
      ok('serverName/owner/isPrivate written');
    });

    await step('list lobbies', async () => {
      // The native lobby cache updates via Steam callbacks, so a just-created
      // lobby can lag a pump cycle behind getLobbies(). Poll briefly instead
      // of failing outright (SteamManager.findSessions has the same exposure
      // in-process; cross-process usage is unaffected by network latency).
      const containsLobby = (entries) => entries.some((entry) => entry.id === lobby.id);
      const lobbies = await pollUntil(() => client.matchmaking.getLobbies(), containsLobby, {
        attempts: 10,
        intervalMs: 200,
      });
      if (!containsLobby(lobbies)) {
        const seen = lobbies.map((entry) => entry.id.toString()).join(', ') || 'none';
        throw new Error(
          `created lobby ${lobby.id} missing from getLobbies() after retries (saw: ${seen})`,
        );
      }
      ok(`getLobbies returned ${lobbies.length} entr(y/ies), ours included`);
    });

    await step('leave lobby', async () => {
      lobby.leave();
      ok('left lobby');
    });
  }

  await step('auth ticket for web api', async () => {
    const ticket = await client.auth.getAuthTicketForWebApi(steamId);
    const bytes = ticket.getBytes();
    if (bytes.length === 0) throw new Error('ticket was empty');
    ok(`generated ${bytes.length}-byte auth ticket`);
  });

  console.log(
    '[smoke] SKIP p2p loopback — a single client cannot receive its own P2P packets; ' +
      'two-instance verification lives in design/steam-smoke-test.md Part B.',
  );

  if (process.exitCode) {
    console.error('[smoke] result: FAILED');
  } else {
    ok('result: all checks passed');
  }
  process.exit(process.exitCode ?? 0);
}

void main();
