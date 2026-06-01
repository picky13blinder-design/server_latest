import mongoose, { model, Schema, Document } from 'mongoose';

export interface IMatchBetCommission extends Document {
  bet_id: mongoose.Types.ObjectId;
  user_id: mongoose.Types.ObjectId;
  agent_id: mongoose.Types.ObjectId;
  match_id: mongoose.Types.ObjectId;
  game_id: string;
  bet_type: 'BOOKMAKER' | 'FANCY';
  
  // Commission amounts
  lena_amount: number; // What agent takes from user
  dena_amount: number; // What agent gives to parent
  
  // Rates at the time of entry
  user_rate: number;
  agent_rate: number;
  
  is_settled: boolean;
  settlement_id?: mongoose.Types.ObjectId;
  settled_at?: Date;
  
  // Metadata
  stake_amount: number;
  net_pl: number;
}

const matchBetCommissionSchema = new Schema<IMatchBetCommission>(
  {
    bet_id: { type: mongoose.Schema.Types.ObjectId, ref: 'MatchBet', required: true, index: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agent_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    match_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
    game_id: { type: String, required: true, index: true },
    bet_type: { type: String, enum: ['BOOKMAKER', 'FANCY'], required: true },
    
    lena_amount: { type: Number, default: 0 },
    dena_amount: { type: Number, default: 0 },
    
    user_rate: { type: Number, default: 0 },
    agent_rate: { type: Number, default: 0 },
    
    is_settled: { type: Boolean, default: false, index: true },
    settlement_id: { type: mongoose.Schema.Types.ObjectId, ref: 'MatchCommissionSettlement', default: null },
    settled_at: { type: Date, default: null },
    
    stake_amount: { type: Number, default: 0 },
    net_pl: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const MatchBetCommissionModel = model<IMatchBetCommission>(
  'MatchBetCommission',
  matchBetCommissionSchema
);

export default MatchBetCommissionModel;
