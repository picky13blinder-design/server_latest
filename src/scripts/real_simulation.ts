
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

        // 1. Find the Match
        const gameId = "35586133";
        const match = await MatchModel.findOne({ gameId: gameId });
        if (!match) {
            console.error(`Match with gameId ${gameId} not found!`);
            return;
        }
        console.log(`Found Match: ${match.eventName} (${match._id})`);

        // 2. Get 5 Real Users (select agent_id explicitly)
        const users = await UserModel.find().limit(5).select('+agent_id');
        if (users.length < 5) {
            console.error("Not enough users found in DB.");
            return;
        }

        // 3. Get 2 Unique Agents (from user agent_id)
        const agentIds = Array.from(new Set(users.map(u => u.agent_id?.toString()).filter(id => id)));
        if (agentIds.length < 1) {
            console.error("No agent IDs found for these users.");
            return;
        }
        console.log(`Found Agents: ${agentIds.slice(0, 2).join(", ")}`);

        // 4. Place 5 Bets for each of the 5 users
        for (const user of users) {
            console.log(`\nPlacing bets for User: ${user.user_name} (${user._id})`);

            // Update user commissions for testing if they are 0
            if (user.match_commission === 0) user.match_commission = 5;
            if (user.session_commission === 0) user.session_commission = 2;
            await user.save();

            for (let i = 1; i <= 5; i++) {
                const isMatchBet = i <= 2; // 2 Match bets, 3 Fancy bets
                const stake = 1000 * i;

                if (isMatchBet) {
                    // Match Bet (Bookmaker)
                    await MatchBetModel.create({
                        user_id: user._id,
                        match_id: match._id,
                        bet_type: "BOOKMAKER",
                        selection: i === 1 ? "Back" : "Lay",
                        stake_amount: stake,
                        odds_rate: "100",
                        potential_winnings: stake,
                        status: "PENDING",
                        team_name: "Punjab Kings",
                        game_id: match.gameId,
                        agent_id: user.agent_id
                    });
                    console.log(`  Match Bet placed (Stake: ${stake})`);
                } else {
                    // Fancy Bet (Session)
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
                        session_name: "Over Session " + i,
                        game_id: match.gameId,
                        agent_id: user.agent_id
                    });

                    // Record Session Commission Ledger Entry (at creation time)
                    const userRate = user.session_commission || 2;
                    const agentRate = 1; // dummy parent rate for testing

                    await MatchBetCommissionModel.create({
                        bet_id: fancyBet._id,
                        user_id: user._id,
                        agent_id: user.agent_id,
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
                    console.log(`  Fancy Bet placed + Ledger recorded (Stake: ${stake})`);
                }
            }
        }

        console.log("\nSimulation Complete for real users!");
        console.log(`Match ID: ${match._id}`);
        console.log(`Total Bets Placed: 25 (5 users * 5 bets)`);

        await mongoose.disconnect();
    } catch (error) {
        console.error("Simulation failed:", error);
        process.exit(1);
    }
}

simulate();
