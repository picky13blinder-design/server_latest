import 'dotenv/config'; // Load .env
import mongoose from 'mongoose';
import MatchModel from '../models/match.model';
import { DB_URL } from '../config';

async function removeDuplicates() {
  try {
    const mongooseOptions = {
      connectTimeoutMS: 10000,
      socketTimeoutMS: 30000,
      serverSelectionTimeoutMS: 10000,
      retryWrites: true,
      w: 'majority',
    } as mongoose.ConnectOptions;

    console.log('Connecting to database...', DB_URL);
    await mongoose.connect(DB_URL, mongooseOptions);
    console.log('Connected to MongoDB.');

    // Find duplicates based on gameId
    const duplicates = await MatchModel.aggregate([
      {
        $group: {
          _id: "$gameId",
          dups: { $push: "$_id" },
          docIds: { $push: "$_id" }, // Alternative storing
          count: { $sum: 1 }
        }
      },
      {
        $match: {
          count: { $gt: 1 },
          _id: { $ne: null } // Ensure gameId is not null
        }
      }
    ]);

    console.log(`Found ${duplicates.length} gameIds with duplicates.`);

    let totalRemoved = 0;
    for (const doc of duplicates) {
      // Keep the most recently created document or just the first one
      // Since $push maintains order from the pipeline (often insertion order if no sort),
      // we'll explicitly sort them first if we could, but removing all except one is enough.
      doc.dups.shift(); // Remove the first id from the array so we keep it

      const result = await MatchModel.deleteMany({ _id: { $in: doc.dups } });
      totalRemoved += result.deletedCount;
      console.log(`Deleted ${result.deletedCount} duplicates for gameId: ${doc._id}`);
    }

    console.log(`Successfully removed ${totalRemoved} duplicate match documents.`);
  } catch (error) {
    console.error('Error removing duplicates:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

removeDuplicates();
