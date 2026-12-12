const mongoose = require('mongoose');
const dns = require('node:dns');
const dotenv = require('dotenv');
const path = require('node:path');

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const connectDB = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing. Add it to the project .env file.');
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    if (error.syscall === 'querySrv' || String(error.message).startsWith('querySrv ')) {
      // Some local DNS proxies refuse SRV queries even though Atlas is reachable.
      // Retry SRV discovery against public resolvers before treating this as fatal.
      const systemServers = dns.getServers();
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      try {
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
        console.warn('MongoDB connected using fallback public DNS after the system DNS resolver refused the Atlas SRV lookup.');
      } catch (fallbackError) {
        dns.setServers(systemServers);
        throw formatMongoConnectionError(fallbackError);
      }
      return;
    }
    throw formatMongoConnectionError(error);
  }
  console.log('MongoDB connected');
};

function formatMongoConnectionError(error) {
  const code = error.code || error.cause?.code;
  if (error.syscall === 'querySrv' || String(error.message).startsWith('querySrv ')) {
    const record = error.hostname || 'the Atlas SRV record';
    return new Error(`MongoDB DNS lookup failed (${code || 'DNS error'}) for ${record}. Check the computer/network DNS settings, or use Atlas's standard mongodb:// connection string.`);
  }
  if (error.name === 'MongooseServerSelectionError') {
    return new Error(`MongoDB servers could not be reached (${code || error.name}). Check the Atlas IP access list and allow outbound TCP port 27017.`);
  }
  if (error.name === 'MongoServerError' && [18, 8000].includes(code)) {
    return new Error('MongoDB rejected the database credentials. Check the database username and password in the existing .env file.');
  }
  return new Error(`MongoDB connection failed (${code || error.name || 'unknown error'}). Check the existing .env connection settings and MongoDB network access.`);
}

module.exports = connectDB;
