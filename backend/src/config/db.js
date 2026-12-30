const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;
let connectionPromise = null;

async function connectDB(uriOverride = null) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) return connectionPromise;

  let uri = uriOverride || env.MONGODB_URI;

  if (!uriOverride && env.USE_IN_MEMORY_DB) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log(`[DB] Started in-memory MongoDB at ${uri}`);
  }

  if (uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  mongoose.set('strictQuery', true);
  connectionPromise = mongoose.connect(uri)
    .then(() => {
      console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
      return mongoose.connection;
    })
    .catch((err) => {
      connectionPromise = null;
      throw err;
    });
  return connectionPromise;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionPromise = null;
}

function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, disconnectDB, getDbStatus };
