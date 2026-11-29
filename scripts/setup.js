const { randomBytes } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const path = require("node:path");

const projectRoot = path.join(__dirname, "..");
const envFile = path.join(projectRoot, ".env");

try {
    const template = readFileSync(path.join(projectRoot, ".env.example"), "utf8");
    const secret = randomBytes(48).toString("hex");
    const config = template.replace(/^JWT_SECRET=[^\r\n]*/m, "JWT_SECRET=" + secret);
    writeFileSync(envFile, config, { flag: "wx", mode: 0o600 });
    console.log("Created .env for local MongoDB. Start MongoDB, then run npm start.");
} catch (error) {
    if (error.code === "EEXIST") {
        console.log(".env already exists. Check MONGO_URI and JWT_SECRET there before running npm start.");
    } else {
        console.error("Could not create .env. Check your project folder and write permissions.");
        process.exitCode = 1;
    }
}
