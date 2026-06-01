
import mongoose from "mongoose";
import dotenv from "dotenv";
import MatchService from "../services/match.service";

dotenv.config({ path: ".env.development.local" });

async function test() {
  try {
    await mongoose.connect(process.env.DB_URL!);
    const matchService = new MatchService();
    const agentId = "69636b17dc322a9879154bd0";

    console.log("--- TESTING COMMISSION APIs ---\n");

    // 1. Test Summary
    console.log("1. Testing Summary API...");
    const summary = await matchService.getAgentCommissionSummary(agentId);
    console.log(JSON.stringify(summary, null, 2));

    // 2. Test Match-wise
    console.log("\n2. Testing Match-wise Report...");
    const matchWise = await matchService.getAgentMatchWiseCommission(agentId);
    console.log(JSON.stringify(matchWise, null, 2));

    // 3. Test Client-wise
    console.log("\n3. Testing Client-wise Report...");
    const clientWise = await matchService.getAgentClientWiseCommission(agentId);
    console.log(JSON.stringify(clientWise, null, 2));

    // 4. Test Settlement (Settling one client)
    if (clientWise.length > 0) {
      const testUser = clientWise[0];
      console.log(`\n4. Testing Settlement for Client: ${testUser.user_name} (${testUser.user_id})...`);
      await matchService.settleAgentCommission(agentId, testUser.user_id);
      console.log("Settlement Done.");

      // Check if Summary changed (should be less now)
      const summaryAfter = await matchService.getAgentCommissionSummary(agentId);
      console.log("Summary after settlement (should show reduced amounts):");
      console.log(JSON.stringify(summaryAfter, null, 2));
    }

    // 5. Test History (Should show everything including settled)
    console.log("\n5. Testing Ledger History (Should show all records)...");
    const history = await matchService.getAgentLedgerHistory(agentId);
    console.log(`Total History Records: ${history.length}`);
    console.log("Sample History Record:", JSON.stringify(history[0], null, 2));

    await mongoose.disconnect();
  } catch (error) {
    console.error("Test failed:", error);
  }
}

test();
