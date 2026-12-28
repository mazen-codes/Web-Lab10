const { MongoClient } = require("mongodb");
const app = require("./app");

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
const DB_NAME = process.env.MONGO_DB || "lab10";
const COLLECTION_NAME = process.env.MONGO_COLLECTION || "posts";

async function bootstrap() {
  let mongoClient = null;

  if (MONGO_URI) {
    mongoClient = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    try {
      await mongoClient.connect();
      const database = mongoClient.db(DB_NAME);
      app.locals.posts = database.collection(COLLECTION_NAME);
      console.log(`MongoDB connected -> database "${database.databaseName}"`);
    } catch (err) {
      console.error("Unable to establish MongoDB connection:", err.message);
      await mongoClient.close();
      process.exit(1);
    }
  } else {
    console.warn(
      "Warning: MONGO_URI is undefined. Running without a database; /api/health stays active."
    );
  }

  const httpServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`HTTP server ready on http://0.0.0.0:${PORT}`);
  });

  const handleExit = (signal) => {
    console.log(`Received ${signal}. Closing server gracefully...`);
    httpServer.close(async () => {
      if (mongoClient) {
        await mongoClient.close();
      }
      process.exit(0);
    });
  };

  process.on("SIGINT", () => handleExit("SIGINT"));
  process.on("SIGTERM", () => handleExit("SIGTERM"));
}

bootstrap();
