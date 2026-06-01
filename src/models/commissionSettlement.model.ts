import { model, Schema, Document } from 'mongoose';

export interface IMatchCommissionSettlement extends Document {
  match_id: Schema.Types.ObjectId;
  user_id: Schema.Types.ObjectId;
  parent_id: Schema.Types.ObjectId;
  settled_by: Schema.Types.ObjectId;
  calculations: {
    total_fancy_stake: number;
    net_match_pl: number;
    net_session_pl: number;
    total_net_pl: number;
  };
  lena_h: {
    s_com: number;
    m_com: number;
    t_com: number;
    parent_name: string;
    parent_session_commission: number;
    parent_match_commission: number;
  };
  dena_h: {
    s_com: number;
    m_com: number;
    t_com: number;
    user_session_commission: number;
    user_match_commission: number;
  };
  settled_at: Date;
}

const matchCommissionSettlementSchema = new Schema<IMatchCommissionSettlement>(
  {
    match_id: { type: Schema.Types.ObjectId, ref: 'Match', required: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parent_id: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
    settled_by: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
    calculations: {
      total_fancy_stake: { type: Number, required: true },
      net_match_pl: { type: Number, required: true },
      net_session_pl: { type: Number, required: true },
      total_net_pl: { type: Number, required: true },
    },
    lena_h: {
      s_com: { type: Number, required: true },
      m_com: { type: Number, required: true },
      t_com: { type: Number, required: true },
      parent_name: { type: String, required: true },
      parent_session_commission: { type: Number, required: true },
      parent_match_commission: { type: Number, required: true },
    },
    dena_h: {
      s_com: { type: Number, required: true },
      m_com: { type: Number, required: true },
      t_com: { type: Number, required: true },
      user_session_commission: { type: Number, required: true },
      user_match_commission: { type: Number, required: true },
    },
    settled_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const MatchCommissionSettlementModel = model<IMatchCommissionSettlement>(
  'MatchCommissionSettlement',
  matchCommissionSettlementSchema
);

export default MatchCommissionSettlementModel;
