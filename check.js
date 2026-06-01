const { MongoClient, ObjectId } = require('mongodb');

async function main() {
  const client = new MongoClient('mongodb://127.0.0.1:27017/cricket');
  await client.connect();
  const db = client.db('cricket');
  const match = await db.collection('matches').findOne({ _id: new ObjectId('69c5a58fc5c3bfc62770e80d') });
  console.log("Match:", match ? { id: match._id, status: match.status, declared: match.declared, gameId: match.gameId } : "Not found");
  
  const fancy = await db.collection('fancyodds').findOne({ marketId: '945151717628' });
  console.log("Fancy:", fancy ? { _id: fancy._id, marketId: fancy.marketId, matchId: fancy.matchId, gameId: fancy.gameId } : "Not found");
  
  const fancyByGameId = await db.collection('fancyodds').find({ gameId: '35391987', marketId: '945151717628' }).toArray();
  console.log("Fancy by GameId:", fancyByGameId.map(f => ({ _id: f._id, marketId: f.marketId, matchId: f.matchId, gameId: f.gameId })));
  
  await client.close();
}
main().catch(console.error);
