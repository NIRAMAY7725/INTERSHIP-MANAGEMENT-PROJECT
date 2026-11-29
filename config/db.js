const mongoose = require("mongoose");

async function connectDB(uri) {
    try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    } catch (error) {
        if (error.name === "MongoParseError" || error.name === "MongoInvalidArgumentError") {
            throw new Error("MONGO_URI is invalid. Check the connection string in .env.");
        }
        if (error.code === 18) {
            throw new Error("MongoDB rejected the login. Check the database credentials in .env.");
        }
        throw new Error("Could not connect to MongoDB. For a local install, start the MongoDB Server service and verify the same address in Compass.");
    }

    try {
        await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    } catch (error) {
        if (error.code === 11000) {
            throw new Error("MongoDB could not create a unique index because duplicate records exist. Keep your data and check for duplicates before retrying.");
        }
        throw new Error("MongoDB connected, but could not initialize the collections and indexes. Check the database permissions.");
    }
}

module.exports = connectDB;
