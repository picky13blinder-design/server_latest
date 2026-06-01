// match/index.ts

import { NextFunction, Request, Response } from 'express';
import MatchService from '@/services/match.service';
import UltraFastMatchService from '@/services/ultraFast.match.service';
import { CreateMatchDto } from '@/dtos/match.dto';
import { matchCache } from '@/services/matchCache.service';
import { HttpException } from '@/exceptions/HttpException';
import fs from 'fs';
import path from 'path';

const logCommissionToFile = (apiName: string, reqBody: any, reqParam: any, responseData?: any, error?: any) => {
  try {
    const logPath = path.join(process.cwd(), 'commission_api_logs.txt');
    const logEntry = `\n[${new Date().toISOString()}] [${apiName}]\nParams: ${JSON.stringify(reqParam)}\nBody: ${JSON.stringify(reqBody)}\nResponse: ${responseData ? JSON.stringify(responseData, null, 2) : 'Error: ' + error}\n--------------------------------------------------\n`;
    fs.appendFileSync(logPath, logEntry);
  } catch (err) {
    console.error('Failed to write to commission log file', err);
  }
};

class MatchController {
  public matchService: MatchService;
  public ultraFastMatchService: UltraFastMatchService;

  constructor() {
    this.matchService = new MatchService();
    this.ultraFastMatchService = new UltraFastMatchService();
  }

  public createMatch = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const matchData: CreateMatchDto = req.body;
      const match = await this.matchService.createMatch(matchData);
      res.status(201).json({ status: "success", message: "Match created successfully", match });
    } catch (error) {
      next(error);
    }
  }

  public getAllMatches = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const compact =
        req.query.compact === '1' ||
        req.query.compact === 'true' ||
        req.query.summary === '1' ||
        req.query.summary === 'true';

      const [matches, total] = await Promise.all([
        this.matchService.getAllMatches({ compact }),
        this.matchService.countAllMatches(),
      ]);

      const storage = this.matchService.getMatchStorageMeta();

      res.status(200).json({
        status: "success",
        message: "Matches fetched successfully",
        matches,
        total,
        /** If `matches.length !== total`, the list query should still match — log and report. */
        listLength: matches.length,
        meta: {
          compact,
          /** Compare with Compass: same database + collection name, and clear any filter in the Compass query bar. */
          mongo: storage,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Ultra-optimized getMatchById for sub-150ms response times
   * Uses advanced optimization techniques with fallback logic
   */
  public getUndeclaredMatchById = async (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    try {
      const matchId = req.params.matchId;
      const match = await matchCache.get(matchId);
      if (!match) {
        res.status(404).json({
          status: 'error',
          message: 'Match not found',
        });
        return;
      }

      const responseTime = Date.now() - startTime;

      // Add performance headers
      res.setHeader('X-Response-Time', `${responseTime}ms`);
      res.setHeader('X-Performance-Target', responseTime < 150 ? 'MET' : 'EXCEEDED');

      // Log slow responses for monitoring
      if (responseTime > 150) {
        console.warn(`SLOW RESPONSE: ${responseTime}ms for match ${matchId} from cache`);
      }

      res.status(200).json({
        status: "success",
        message: "Match fetched successfully",
        match,
        performance: {
          responseTime: `${responseTime}ms`,
          targetMet: responseTime < 150
        }
      });
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      console.error(`CRITICAL ERROR: ${responseTime}ms for match ${req.params.matchId}:`, error.message);
      next(error);
    }
  }

  /**
* Ultra-optimized getMatchById for sub-150ms response times
* Uses advanced optimization techniques with fallback logic
*/
  public getAllMatchById = async (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    try {
      const matchId = req.params.matchId;
      const match = await this.matchService.getAllMatchById(matchId);

      const responseTime = Date.now() - startTime;

      // Add performance headers
      res.setHeader('X-Response-Time', `${responseTime}ms`);
      res.setHeader('X-Performance-Target', responseTime < 150 ? 'MET' : 'EXCEEDED');

      // Log slow responses for monitoring
      if (responseTime > 150) {
        console.warn(`SLOW RESPONSE: ${responseTime}ms for match ${matchId} using standard method`);
      }

      res.status(200).json({
        status: "success",
        message: "Match fetched successfully",
        match,
        performance: {
          responseTime: `${responseTime}ms`,
          method: 'standard',
          targetMet: responseTime < 150
        }
      });
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      console.error(`CRITICAL ERROR: ${responseTime}ms for match ${req.params.matchId}:`, error.message);
      next(error);
    }
  }

  public getFancyOddsByGameId = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const gameId = req.params.gameId;
      const fancyOdds = await this.matchService.getAllFancyOddsByGameId(gameId);
      res.status(200).json({ status: "success", message: "Fancy odds fetched successfully", fancyOdds });
    } catch (error) {
      next(error);
    }
  }


  public getAllMatchesByStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = req.params.status;
      //chack status is true or false
      if (status !== "true" && status !== "false") {
        return res.status(400).json({ status: "error", message: "Invalid status" });
      }
      const matches = await this.matchService.getAllMatchesByStatus(status);
      res.status(200).json({ status: "success", message: "Matches fetched successfully", matches });
    } catch (error) {
      next(error);
    }
  }

  public getAllMatchesByDeclaredStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = req.params.status;
      const userId = req.params.userId;

      //chack status is true or false
      if (status !== "true" && status !== "false") {
        return res.status(400).json({ status: "error", message: "Invalid status" });
      }
      const matches = status === "true" ? await this.matchService.getAllMatchesWithBetsAndUserByDeclaredStatus(userId) : await this.matchService.getAllMatchesWithBetsAndUserByUnDeclaredStatus(userId);
      res.status(200).json({ status: "success", message: "Matches fetched successfully", matches });
    } catch (error) {
      next(error);
    }
  }

  public getAdminAllMatchesByDeclaredStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = req.params.status;
      const adminId = req.params.adminId;
      const matchId = req.params.matchId;

      //chack status is true or false
      if (status !== "true" && status !== "false") {
        return res.status(400).json({ status: "error", message: "Invalid status" });
      }
      const matches = status === "true" ? await this.matchService.getMatchesWithBetsAndAdminByDeclaredStatus(adminId, matchId) : await this.matchService.getAdminAllMatchesWithBetsAndUserByUnDeclaredStatus(adminId);
      res.status(200).json({ status: "success", message: "Matches fetched successfully", matches });
    } catch (error) {
      next(error);
    }
  }

  public getAdminExposureMatchesByDeclaredStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const adminId = req.params.adminId;
      const matchId = req.params.matchId;

      const matches = await this.matchService.getBookmakerExposureTeamwiseByAdmin(adminId, matchId);
      res.status(200).json({ status: "success", message: "Exposure fetched successfully", matches });
    } catch (error) {
      next(error);
    }
  }

  public getAdminAllMatchesByTotal = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const adminId = req.params.adminId;
      const matches = await this.matchService.getAllMatchesWithBetsAndAdminByTotal(adminId);
      res.status(200).json({ status: "success", message: "Matches fetched successfully", matches });
    } catch (error) {
      next(error);
    }
  }


  public toggleMatch = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      const match = await this.matchService.toggleMatch(id);
      res.status(200).json({ status: "success", message: "Match toggled successfully", match });
    } catch (error) {
      next(error);
    }
  }

  public updateMatchSessionMinMaxLimit = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.body.id;
      const min = req.body.min;
      const max = req.body.max;
      await this.matchService.updateMatchSessionMinMaxLimit(id, min, max);
      res.status(200).json({ status: "success", message: "Match min max limit updated successfully" });
    } catch (error) {
      next(error);
    }
  }

  public updateMatchBetDelay = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.body.id;
      const delay = req.body.delay;
      const min = req.body?.min;
      const max = req.body?.max;
      const match = await this.matchService.updateMatchBetDelay(id, delay, min, max);
      res.status(200).json({ status: "success", message: "Match bet delay updated successfully", match });
    } catch (error) {
      next(error);
    }
  }

  public getMatchBetDelayById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      const match = await this.matchService.getMatchBetDelayById(id);
      res.status(200).json({ status: "success", message: "Match bet delay fetched successfully", match });
    } catch (error) {
      next(error);
    }
  }

  public getMatchDataByGameId = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const gameId = req.params.gameId;
      const matchData = await this.matchService.getMatchDataByGameId(gameId);
      res.status(200).json({ status: "success", message: "Match data fetched successfully", matchData });
    } catch (error) {
      next(error);
    }
  }

  public toggleSession = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const gameId = req.params.gameId;
      const sid = req.params.sid;
      const session = await this.matchService.toggleSession(gameId, sid);
      res.status(200).json({ status: "success", message: "Session toggled successfully", session });
    } catch (error) {
      next(error);
    }
  }

  public getMatchCommissionReport = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const gameId = String(req.params.gameId || '').trim();
      const userId = String(req.params.userId || '').trim();
      logCommissionToFile('getMatchCommissionReport:start', req.body, req.params);

      if (!userId || userId === 'null' || userId === 'undefined') {
        throw new HttpException(400, "User ID is required");
      }
      if (!gameId || gameId === 'null' || gameId === 'undefined') {
        throw new HttpException(400, "Game ID is required");
      }
      const report = await this.matchService.getMatchCommissionReport(gameId, userId);
      res.status(200).json({
        status: "success",
        message: "Match commission report fetched successfully",
        debug_code: "COMMISSION_API_V2_OBJECTID_RESOLVER",
        data: report
      });
    } catch (error: any) {
      next(error);
    }
  }

  public settleMatchCommission = async (req: any, res: Response, next: NextFunction) => {
    try {
      const gameId = req.body.gameId;
      const userId = req.body.userId;
      // Get the current logged-in admin from req.user
      const settledBy = req.user?._id || req.body.settledBy;
      if (!settledBy) {
        logCommissionToFile('settleMatchCommission', req.body, req.params, null, "Admin ID (settledBy) is required");
        return res.status(400).json({ status: "error", message: "Admin ID (settledBy) is required" });
      }

      const settlement = await this.matchService.settleMatchCommission(gameId, userId, settledBy);
      logCommissionToFile('settleMatchCommission', req.body, req.params, settlement);
      res.status(200).json({ status: "success", message: "Match commission settled successfully", data: settlement });
    } catch (error: any) {
      logCommissionToFile('settleMatchCommission', req.body, req.params, null, error?.message || error);
      next(error);
    }
  }

  public getMatchCommissionHistory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.params.userId;
      const history = await this.matchService.getMatchCommissionHistory(userId);
      logCommissionToFile('getMatchCommissionHistory', req.body, req.params, history);
      res.status(200).json({ status: "success", message: "Match commission history fetched successfully", data: history });
    } catch (error: any) {
      logCommissionToFile('getMatchCommissionHistory', req.body, req.params, null, error?.message || error);
      next(error);
    }
  }

  public getAgentCommissionSummary = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { agentId } = req.params;
      const { fromDate, toDate } = req.query as any;
      const summary = await this.matchService.getAgentCommissionSummary(agentId, fromDate, toDate);
      res.status(200).json({ status: "success", data: summary });
    } catch (error) {
      next(error);
    }
  }

  public getAgentMatchWiseCommission = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { agentId } = req.params;
      const { fromDate, toDate } = req.query as any;
      const report = await this.matchService.getAgentMatchWiseCommission(agentId, fromDate, toDate);
      res.status(200).json({ status: "success", data: report });
    } catch (error) {
      next(error);
    }
  }

  public getAgentClientWiseCommission = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { agentId } = req.params;
      const { fromDate, toDate } = req.query as any;
      const report = await this.matchService.getAgentClientWiseCommission(agentId, fromDate, toDate);
      res.status(200).json({ status: "success", data: report });
    } catch (error) {
      next(error);
    }
  }

  public settleAgentCommission = async (req: any, res: Response, next: NextFunction) => {
    try {
      const { agentId, userId, matchId } = req.body;
      const settlement = await this.matchService.settleAgentCommission(agentId, userId, matchId);
      res.status(200).json({ status: "success", message: "Commission settled successfully", data: settlement });
    } catch (error) {
      next(error);
    }
  }

  public getAgentLedgerHistory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { agentId } = req.params;
      const { fromDate, toDate } = req.query as any;
      const history = await this.matchService.getAgentLedgerHistory(agentId, fromDate, toDate);
      res.status(200).json({ status: "success", data: history });
    } catch (error) {
      next(error);
    }
  }
}

export default MatchController;
