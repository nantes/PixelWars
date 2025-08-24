import assert from 'assert';
import app from './src/api/app.ts';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runTests() {
  console.log('Running integration tests...');

  // Clean up database before test
  await prisma.match.deleteMany();
  await prisma.leagueRank.deleteMany();
  await prisma.shipLayout.deleteMany();
  await prisma.user.deleteMany();
  console.log('Database cleaned.');

  // Test 1: /derive endpoint
  const deriveRes = await app.inject({
    method: 'POST',
    url: '/derive',
    payload: { width: 5, height: 5, code: '..I....I....I....I....T..' }
  });
  assert.strictEqual(deriveRes.statusCode, 200, 'Test 1 Failed: /derive status code should be 200');
  const deriveBody = deriveRes.json();
  assert.ok(deriveBody.modules, 'Test 1 Failed: /derive response should have modules');
  console.log('Test 1 Passed: /derive endpoint works.');

  // Test 2: Full flow
  console.log('Starting Test 2: Full user, layout, match, and leaderboard flow...');

  // Step 2a: Create two users and their layouts
  const layoutPayloadA = {
    deviceId: 'test-device-A',
    code: 'OO.OO|O.T.O|..I..|.....|.....' // A known layout
  };
  const layoutResA = await app.inject({
    method: 'POST',
    url: '/layout',
    payload: layoutPayloadA
  });
  assert.strictEqual(layoutResA.statusCode, 200, 'Test 2a Failed: /layout for user A should succeed');
  const layoutA = layoutResA.json();
  assert.strictEqual(layoutA.code, layoutPayloadA.code, 'Test 2a Failed: Saved layout code for A is incorrect');
  console.log(' -> Step 2a Passed: User A and layout created.');

  const layoutPayloadB = {
    deviceId: 'test-device-B',
    code: '..I..|..I..|..I..|..I..|..T..' // A different layout
  };
  const layoutResB = await app.inject({
    method: 'POST',
    url: '/layout',
    payload: layoutPayloadB
  });
  assert.strictEqual(layoutResB.statusCode, 200, 'Test 2b Failed: /layout for user B should succeed');
  const layoutB = layoutResB.json();
  assert.strictEqual(layoutB.code, layoutPayloadB.code, 'Test 2b Failed: Saved layout code for B is incorrect');
  console.log(' -> Step 2b Passed: User B and layout created.');

  // Step 2c: Record a match between them
  const matchPayload = {
    aLayoutId: layoutA.id,
    bLayoutId: layoutB.id,
    winner: 'A',
    scoreA: 150,
    scoreB: 120,
    seed: 'integration-test-seed'
  };
  const matchRes = await app.inject({
    method: 'POST',
    url: '/match/record',
    payload: matchPayload
  });
  assert.strictEqual(matchRes.statusCode, 200, 'Test 2c Failed: /match/record should succeed');
  const matchBody = matchRes.json();
  assert.strictEqual(matchBody.success, true, 'Test 2c Failed: Match recording should be successful');
  assert.ok(matchBody.newEloA > 1000, 'Test 2c Failed: Player A ELO should increase');
  assert.ok(matchBody.newEloB < 1000, 'Test 2c Failed: Player B ELO should decrease');
  console.log(' -> Step 2c Passed: Match recorded and ELO updated.');

  // Step 2d: Check the leaderboard
  const leaderboardRes = await app.inject({
    method: 'GET',
    url: '/leaderboard'
  });
  assert.strictEqual(leaderboardRes.statusCode, 200, 'Test 2d Failed: /leaderboard should succeed');
  const leaderboard = leaderboardRes.json();
  assert.strictEqual(leaderboard.length, 2, 'Test 2d Failed: Leaderboard should have 2 players');
  assert.strictEqual(leaderboard[0].userId, layoutA.userId, 'Test 2d Failed: Player A should be at the top of the leaderboard');
  assert.strictEqual(leaderboard[0].elo, matchBody.newEloA, 'Test 2d Failed: Leaderboard ELO for player A is incorrect');
  console.log(' -> Step 2d Passed: Leaderboard is correct.');

  console.log('Test 2 Passed: Full flow works.');
  console.log('All integration tests passed!');
}

runTests()
  .catch(async (e) => {
    console.error('Integration test failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
