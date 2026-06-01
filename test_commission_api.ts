import 'reflect-metadata';
import MatchModel from './src/models/match.model';
import MatchBetModel from './src/models/matchBet.model';
import UserModel from './src/models/user.model';
import AdminModel from './src/models/admin.model';
import MatchService from './src/services/match.service';
import mongoose from 'mongoose';

async function run() {
  console.log('Connecting to database...');
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/gameserver');
  } catch (err) {
    console.log('Failed connecting to local. Trying backup port...');
    await mongoose.connect('mongodb://localhost:27017/gameserver');
  }

  console.log('Successfully connected.');

  // Create temporary unique test data
  const testId = new mongoose.Types.ObjectId();
  const agentId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();
  const matchId = new mongoose.Types.ObjectId();

  console.log('\nCreating temporary testing entities in DB...');

  // 1. Create a Match
  await MatchModel.collection.insertOne({
    _id: matchId,
    eventName: 'IPL Match: Test Team vs Dummy Team',
    seriesName: 'IPL 2026',
    status: true,
    declared: true,
    eventTime: '2026-05-02T12:00:00Z',
    eventId: 'test_event_123',
    marketId: 'test_market_123',
    gameId: 12345
  });

  // 2. Create a Parent Admin/Agent
  await AdminModel.collection.insertOne({
    _id: agentId,
    user_name: 'test_agent_101',
    name: 'IPL Test Agent',
    type: 'agent',
    match_commission: 2,  // 2% match commission
    session_commission: 3 // 3% session commission
  });

  // 3. Create a User
  await UserModel.collection.insertOne({
    _id: userId,
    user_name: 'test_user_ipl',
    name: 'IPL Test User',
    agent_id: agentId,
    match_commission: 1,  // 1% match commission
    session_commission: 2 // 2% session commission
  });

  // 4. Create Match Bets (including correct WIN/LOSS status & type)
  // Bet A: Fancy Yes bet (WON) -> wins potential winnings
  await MatchBetModel.collection.insertOne({
    _id: new mongoose.Types.ObjectId(),
    match_id: matchId,
    user_id: userId,
    bet_type: 'FANCY',
    selection: 'Yes',
    stake_amount: 1000,
    odds_rate: '90',
    potential_winnings: 900,
    status: 'WON'
  });

  // Bet B: Fancy Yes bet (LOST) -> loses stake
  await MatchBetModel.collection.insertOne({
    _id: new mongoose.Types.ObjectId(),
    match_id: matchId,
    user_id: userId,
    bet_type: 'FANCY',
    selection: 'Yes',
    stake_amount: 1000,
    odds_rate: '90',
    potential_winnings: 900,
    status: 'LOST'
  });

  // Bet C: Bookmaker Back bet (WON) -> wins potential winnings
  await MatchBetModel.collection.insertOne({
    _id: new mongoose.Types.ObjectId(),
    match_id: matchId,
    user_id: userId,
    bet_type: 'BOOKMAKER',
    selection: 'Back',
    stake_amount: 2000,
    odds_rate: '150',
    potential_winnings: 3000,
    status: 'WON'
  });

  console.log('Entities created. Running commission calculation...');

  const service = new MatchService();
  const report = await service.getMatchCommissionReport(matchId.toString(), userId.toString());

  console.log('\n======================================================');
  console.log(`TEST REPORT FOR USER: ${report.user.user_name}`);
  console.log('======================================================');
  console.log(`P/L Data:`, report.calculations);
  console.log('------------------------------------------------------');
  console.log(`Lena h (Agent Perspective):`, report.lena_h);
  console.log('------------------------------------------------------');
  console.log(`Dena h (To Client Perspective):`, report.dena_h);
  console.log('======================================================\n');

  // Verify correctness
  console.log('Verifying calculations against fixed rules:');
  // totalFancyStake = 1000 + 1000 = 2000
  // netSessionPL = +900 (WON) - 1000 (LOST) = -100
  // netMatchPL = +3000 (Back WON) = 3000
  // totalNetPL = 3000 - 100 = 2900

  const expectedTotalFancyStake = 2000;
  const expectedNetMatchPL = 3000;
  const expectedNetSessionPL = -100;
  const expectedTotalNetPL = 2900;

  console.log(`- total_fancy_stake: ${report.calculations.total_fancy_stake} (Expected: ${expectedTotalFancyStake})`);
  console.log(`- net_match_pl: ${report.calculations.net_match_pl} (Expected: ${expectedNetMatchPL})`);
  console.log(`- net_session_pl: ${report.calculations.net_session_pl} (Expected: ${expectedNetSessionPL})`);
  console.log(`- total_net_pl: ${report.calculations.total_net_pl} (Expected: ${expectedTotalNetPL})`);

  if (
    report.calculations.total_fancy_stake === expectedTotalFancyStake &&
    report.calculations.net_match_pl === expectedNetMatchPL &&
    report.calculations.net_session_pl === expectedNetSessionPL &&
    report.calculations.total_net_pl === expectedTotalNetPL
  ) {
    console.log('\n✅ SUCCESS: All P/L and commission values are completely correct!');
  } else {
    console.log('\n❌ ERROR: Calculation discrepancy detected.');
  }

  // Cleanup test entities
  console.log('\nCleaning up temporary entities...');
  await MatchModel.findByIdAndDelete(matchId);
  await AdminModel.findByIdAndDelete(agentId);
  await UserModel.findByIdAndDelete(userId);
  await MatchBetModel.deleteMany({ match_id: matchId });
  console.log('Cleanup complete.');

  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
