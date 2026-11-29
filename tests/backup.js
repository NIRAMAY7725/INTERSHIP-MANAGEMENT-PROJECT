const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { mkdtemp, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const mongoose = require("mongoose");
const { harness, listing, pdf } = require("./harness");

const run = promisify(execFile);

async function verifyBackup() {
    const directory = await mkdtemp(join(tmpdir(), "internmanage-backup-"));
    let env;
    try {
        env = await harness();
        const student = await env.register("Test Student", "backup@example.test", "user");
        const company = await env.register("Test Company", "company-backup@example.test", "company");
        const verification = await env.request("/admin/companies/" + company._id + "/verification", {
            method: "PUT", token: env.admin.generateAuthToken(), body: { verification: "approved" },
        });
        assert.equal(verification.status, 200);
        const posted = await env.request("/internships", { method: "POST", token: company.token, body: listing });
        assert.equal(posted.status, 201);
        const application = await env.request("/internships/" + posted.data._id + "/applications", {
            method: "POST", token: student.token,
        });
        assert.equal(application.status, 201);
        const resume = new FormData();
        resume.set("resume", new Blob([pdf], { type: "application/pdf" }), "resume.pdf");
        assert.equal((await env.request("/profile/resume", { method: "PUT", token: student.token, body: resume })).status, 200);
        const source = mongoose.connection.db;
        const target = mongoose.connection.client.db("internmanage_restore_test");
        const archive = join(directory, "internmanage.archive.gz");
        const uri = new URL(process.env.MONGO_URI);
        uri.pathname = "/";
        const options = ["--uri=" + uri, "--archive=" + archive, "--gzip"];

        await run(process.env.MONGODUMP || "mongodump", [...options, "--db=" + source.databaseName]);
        await run(process.env.MONGORESTORE || "mongorestore", [...options,
            "--nsInclude=" + source.databaseName + ".*",
            "--nsFrom=" + source.databaseName + ".*",
            "--nsTo=" + target.databaseName + ".*",
        ]);

        const names = (await source.listCollections().toArray()).map(collection => collection.name).sort();
        assert.deepEqual((await target.listCollections().toArray()).map(collection => collection.name).sort(), names);
        const byName = (left, right) => left.name.localeCompare(right.name);
        for (const name of names) {
            const original = source.collection(name);
            const restored = target.collection(name);
            assert.equal(await restored.countDocuments(), await original.countDocuments(), name);
            assert.deepEqual((await restored.indexes()).sort(byName), (await original.indexes()).sort(byName), name);
        }
        assert.deepEqual(await target.collection("users").findOne({ email: "backup@example.test" }),
            await source.collection("users").findOne({ email: "backup@example.test" }));
        const restoredApplication = await target.collection("applications").findOne({ _id: new mongoose.Types.ObjectId(application.data._id) });
        assert.equal(restoredApplication.student.toString(), student._id);
        assert.equal(restoredApplication.internship.toString(), posted.data._id);
        const restoredProfile = await target.collection("studentprofiles").findOne({ user: restoredApplication.student });
        assert.deepEqual(Buffer.from(restoredProfile.resume.buffer), pdf);
        console.log("MongoDB archive backup and restore passed. Verified counts, indexes, application links and resume bytes.");
    } finally {
        try {
            await env?.close();
        } finally {
            await rm(directory, { recursive: true, force: true });
        }
    }
}

verifyBackup().catch(error => { console.error(error.message); process.exitCode = 1; });
