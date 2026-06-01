import 'dotenv/config';
import mongoose from 'mongoose';
import MatchModel from '../models/match.model';
import { DB_URL } from '../config';

async function removeFalseMatches() {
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

    console.log('Finding matches with status == false...');
    const result = await MatchModel.deleteMany({ status: false });

    console.log(`Successfully removed ${result.deletedCount} match documents where status is false.`);
  } catch (error) {
    console.error('Error removing matches:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

removeFalseMatches();
