const express = require("express");
const cors = require("cors");
const { ObjectId } = require("mongodb");

const app = express();

// Build the list of permitted browser origins from CLIENT_URL (comma-separated).
const permittedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((entry) => entry.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: permittedOrigins.length > 0 ? permittedOrigins : true,
  })
);
app.use(express.json());

// Convert a raw MongoDB document into the public JSON shape.
function serializePost(doc) {
  const formattedComments = Array.isArray(doc.comments)
    ? doc.comments.map((entry) => ({
        id: entry._id.toHexString(),
        author: entry.author,
        text: entry.text,
      }))
    : [];

  return {
    id: doc._id.toHexString(),
    title: doc.title,
    content: doc.content,
    comments: formattedComments,
  };
}

// Safely parse a string into a MongoDB ObjectId, returning null if malformed.
function toObjectId(rawId) {
  if (!ObjectId.isValid(rawId)) return null;
  return new ObjectId(rawId);
}

// Retrieve the active MongoDB collection or reply with 503 if not initialized.
function requireCollection(req, res) {
  const collection = req.app.locals.posts;
  if (!collection) {
    res.status(503).json({ error: "Database connection is currently unavailable." });
    return null;
  }
  return collection;
}

// Service overview route.
app.get("/", (req, res) => {
  res.json({
    service: "CSE343 Lab 10 - Posts REST API",
    health: "/api/health",
    routes: [
      "GET /api/health",
      "GET /posts",
      "POST /posts",
      "GET /posts/:id",
      "PUT /posts/:id",
      "DELETE /posts/:id",
      "GET /posts/:id/comments",
      "POST /posts/:id/comments",
    ],
  });
});

// Lightweight health check used by CI tests and platform probes.
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Fetch all stored posts.
app.get("/posts", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const docs = await collection.find({}).toArray();
  res.json(docs.map(serializePost));
});

// Create a new post.
app.post("/posts", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";

  if (!title || !content) {
    return res.status(400).json({ error: "Both title and content must be provided." });
  }

  const newDoc = { title, content, comments: [] };
  const insertResult = await collection.insertOne(newDoc);
  res.status(201).json(serializePost({ ...newDoc, _id: insertResult.insertedId }));
});

// Fetch a single post by its identifier.
app.get("/posts/:id", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const id = toObjectId(req.params.id);
  const doc = id ? await collection.findOne({ _id: id }) : null;
  if (!doc) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  res.json(serializePost(doc));
});

// Update title and/or content of an existing post.
app.put("/posts/:id", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const id = toObjectId(req.params.id);
  if (!id) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  const patch = {};
  if (req.body?.title !== undefined) {
    patch.title = String(req.body.title).trim();
  }
  if (req.body?.content !== undefined) {
    patch.content = String(req.body.content).trim();
  }

  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ error: "Provide at least one field to update." });
  }

  const updateResult = await collection.updateOne({ _id: id }, { $set: patch });
  if (updateResult.matchedCount === 0) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  const refreshed = await collection.findOne({ _id: id });
  res.json(serializePost(refreshed));
});

// Remove a post by its identifier.
app.delete("/posts/:id", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const id = toObjectId(req.params.id);
  const removed = id ? await collection.findOneAndDelete({ _id: id }) : null;
  if (!removed) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  res.json({ message: "Post removed successfully.", post: serializePost(removed) });
});

// List all comments attached to a given post.
app.get("/posts/:id/comments", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const id = toObjectId(req.params.id);
  const doc = id ? await collection.findOne({ _id: id }) : null;
  if (!doc) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  res.json(serializePost(doc).comments);
});

// Append a new comment to a given post.
app.post("/posts/:id/comments", async (req, res) => {
  const collection = requireCollection(req, res);
  if (!collection) return;

  const id = toObjectId(req.params.id);
  if (!id) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  const text = String(req.body?.text ?? req.body?.content ?? "").trim();
  if (!text) {
    return res.status(400).json({ error: "Comment body cannot be empty." });
  }

  const author = String(req.body?.author || "Anonymous").trim() || "Anonymous";
  const newComment = { _id: new ObjectId(), author, text };

  const updateResult = await collection.updateOne(
    { _id: id },
    { $push: { comments: newComment } }
  );
  if (updateResult.matchedCount === 0) {
    return res.status(404).json({ error: "Requested post does not exist." });
  }

  res.status(201).json({
    id: newComment._id.toHexString(),
    author: newComment.author,
    text: newComment.text,
  });
});

// Centralized error handler for malformed JSON and unexpected failures.
app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body contains invalid JSON." });
  }
  console.error("Unexpected server error:", err);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

module.exports = app;
