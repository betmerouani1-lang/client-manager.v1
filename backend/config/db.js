const mongoose = require('mongoose');


const connectDB = async (uri) => {
  const dbUri = uri || process.env.MONGODB_URI || 'mongodb://localhost:27017/clientManager';
  console.log('🔄 [connectDB] Connecting to MongoDB with URI:', dbUri);

  const MAX_RETRIES = 5;
  const RETRY_DELAY = 5000; // 5 seconds

  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const conn = await mongoose.connect(dbUri);
      console.log(`✅ [connectDB] MongoDB connected to ${conn.connection.host}`);
      return conn;
    } catch (error) {
      console.error(`⚠️ [connectDB] Connection attempt ${i + 1}/${MAX_RETRIES} failed: ${error.message}`);
      if (i < MAX_RETRIES - 1) {
        console.log(`⏳ [connectDB] Retrying in ${RETRY_DELAY / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      } else {
        console.error('❌ [connectDB] All connection attempts failed. Exiting.');
        process.exit(1);
      }
    }
  }
};

module.exports = connectDB;