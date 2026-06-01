const mongoose = require('mongoose');

const DB_URL = 'mongodb://localhost:27017/gameserver';
const ID = '35364427';

async function findDoc() {
    try {
        await mongoose.connect(DB_URL);
        console.log('Connected to MongoDB');

        const collections = await mongoose.connection.db.listCollections().toArray();
        for (const col of collections) {
            const collection = mongoose.connection.db.collection(col.name);
            // Search in common fields: id, marketId, gameId, sid, matchId
            const doc = await collection.findOne({
                $or: [
                    { id: ID },
                    { marketId: ID },
                    { gameId: ID },
                    { sid: parseInt(ID) || -1 },
                    { matchId: ID }
                ]
            });

            if (doc) {
                console.log(`Found in collection: ${col.name}`);
                console.log(JSON.stringify(doc, null, 2));
                // We don't break because there might be multiple (though unlikely for a specific ID)
            }
        }

        await mongoose.disconnect();
    } catch (err) {
        console.error('Error:', err);
    }
}

findDoc();
