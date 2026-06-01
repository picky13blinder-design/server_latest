
import mongoose from "mongoose";
import dotenv from "dotenv";
import { Request, Response, NextFunction } from "express"; // Add missing types
import UserModel from "../models/user.model";
import MatchModel from "../models/match.model";
import { MatchBetStatus } from "../interfaces/matchBet.interface";
import MatchBetService from "../services/matchBet.service";

dotenv.config({ path: ".env.development.local" });

const matchBetService = new MatchBetService();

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

    // 2. Find/Update 2 Users with different rates
    let users = await UserModel.find({ role: "User" }).limit(2);
    if (users.length < 2) {
        console.error("Not enough users to simulate. Need at least 2 users with role 'User'.");
        return;
    }

    const [user1, user2] = users;
    
    // Update rates and parent for testing
    // We assume the first admin found is the agent
    const agent = await UserModel.findOne({ role: "Agent" });
    const agentId = agent ? agent._id.toString() : user1.parent_id;

    user1.match_commission = 5;
    user1.session_commission = 2;
    user1.parent_id = agentId;
    await user1.save();

    user2.match_commission = 8;
    user2.session_commission = 4;
    user2.parent_id = agentId;
    await user2.save();

    console.log(`Using Agent: ${agentId}`);
    console.log(`Using User 1: ${user1.user_name} (Match: 5%, Session: 2%)`);
    console.log(`Using User 2: ${user2.user_name} (Match: 8%, Session: 4%)`);

    // 3. Place Bets
    for (const user of [user1, user2]) {
        console.log(`\nPlacing bets for user: ${user.user_name}`);
        
        // 5 Match Bets (Bookmaker)
        for (let i = 1; i <= 5; i++) {
            const stake = 1000 * i;
            const betData = {
                userId: user._id.toString(),
                matchId: match._id.toString(),
                gameId: match.gameId,
                bet_type: "BOOKMAKER",
                selection: i % 2 === 0 ? "Back" : "Lay",
                stake_amount: stake,
                odds: 1.9,
                potential_winnings: stake * 0.9,
                market_id: match.marketId,
                team_name: "Punjab Kings",
                market_name: "Match Odds"
            };
            // Note: createMatchBet handles commission logic internally for FANCY
            // For BOOKMAKER, it just creates the bet.
            await matchBetService.createMatchBet(betData as any);
            console.log(`  [Match Bet ${i}] Staked ${stake}`);
        }

        // 5 Fancy Bets (Session)
        for (let i = 1; i <= 5; i++) {
            const stake = 500 * i;
            const betData = {
                userId: user._id.toString(),
                matchId: match._id.toString(),
                gameId: match.gameId,
                bet_type: "FANCY",
                selection: "Yes",
                stake_amount: stake,
                odds: 100,
                potential_winnings: stake,
                market_id: "FANCY_" + i,
                team_name: "Session " + i,
                market_name: "6 Over Session"
            };
            await matchBetService.createMatchBet(betData as any);
            console.log(`  [Fancy Bet ${i}] Staked ${stake}`);
        }
    }

    console.log("\nSimulation Complete. 20 bets placed successfully.");
    console.log("\nNext Step: Run the match declaration API to record BOOKMAKER commission.");
    console.log(`Match ID: ${match._id}`);
    console.log(`Agent ID: ${agentId}`);

    await mongoose.disconnect();
  } catch (error) {
    console.error("Simulation failed:", error);
    process.exit(1);
  }
}

simulate();
