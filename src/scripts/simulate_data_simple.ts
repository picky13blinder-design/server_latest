
import mongoose from "mongoose";
import dotenv from "dotenv";
import UserModel from "../models/user.model";
import MatchModel from "../models/match.model";
import MatchBetModel from "../models/matchBet.model";
import MatchBetCommissionModel from "../models/matchBetCommission.model";

dotenv.config({ path: ".env.development.local" });

async function simulate() {
  try {
    await mongoose.connect(process.env.DB_URL!);
    console.log("Connected to Database.");

    // 1. Find or Create Match
    let match = await MatchModel.findOne({ eventName: /Punjab|Delhi/i });
    if (!match) {
        console.log("Match not found, creating a test match: Punjab Kings vs Delhi Capitals");
        match = await MatchModel.create({
            eventId: "TEST_PBKS_DC_" + Date.now(),
            gameId: "4",
            eventName: "Punjab Kings vs Delhi Capitals",
            eventTime: new Date(),
            status: "OPEN",
            inPlay: true,
            marketId: "TEST_MARKET_" + Date.now(),
            declared: false
        });
    }

    // 2. Find 2 Users
    let users = await UserModel.find({ role: "User" }).limit(2);
    if (users.length < 2) {
        console.error("Not enough users to simulate.");
        return;
    }

    const [user1, user2] = users;
    
    // Set different rates for testing
    user1.match_commission = 5;
    user1.session_commission = 2;
    await user1.save();

    user2.match_commission = 10;
    user2.session_commission = 5;
    await user2.save();

    const agentId = user1.parent_id;

    console.log(`User 1: ${user1.user_name} (Match 5%, Session 2%)`);
    console.log(`User 2: ${user2.user_name} (Match 10%, Session 5%)`);

    // 3. Place 5 Match + 5 Fancy bets for each user
    for (const user of [user1, user2]) {
        console.log(`\nInserting bets for: ${user.user_name}`);

        for (let i = 1; i <= 5; i++) {
            // Match Bet
            const matchBet = await MatchBetModel.create({
                user_id: user._id,
                match_id: match._id,
                bet_type: "BOOKMAKER",
                selection: i % 2 === 0 ? "Back" : "Lay",
                stake_amount: 1000 * i,
                odds_rate: "100",
                potential_winnings: 1000 * i,
                status: "PENDING",
                team_name: "Punjab Kings",
                game_id: match.gameId,
                agent_id: agentId
            });
            console.log(`  Match Bet ${i} inserted.`);

            // Fancy Bet
            const stake = 500 * i;
            const fancyBet = await MatchBetModel.create({
                user_id: user._id,
                match_id: match._id,
                bet_type: "FANCY",
                selection: "Yes",
                stake_amount: stake,
                odds_rate: "100",
                odds_value: "50",
                potential_winnings: stake,
                status: "PENDING",
                session_name: "Session " + i,
                game_id: match.gameId,
                agent_id: agentId
            });

            // Calculate & Insert Fancy Commission Ledger Entry
            const userRate = user.session_commission;
            const agentRate = 1; // Assuming 1% for parent dena
            
            await MatchBetCommissionModel.create({
                bet_id: fancyBet._id,
                user_id: user._id,
                agent_id: agentId,
                match_id: match._id,
                game_id: match.gameId,
                bet_type: 'FANCY',
                lena_amount: (stake * userRate) / 100,
                dena_amount: (stake * agentRate) / 100,
                user_rate: userRate,
                agent_rate: agentRate,
                stake_amount: stake,
                net_pl: 0,
                is_settled: false
            });
            console.log(`  Fancy Bet ${i} + Ledger entry inserted.`);
        }
    }

    console.log("\nData simulation complete! 20 bets + 10 session ledger entries created.");
    console.log(`Match ID for testing declaration: ${match._id}`);
    console.log(`Agent ID for testing reports: ${agentId}`);

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

simulate();
