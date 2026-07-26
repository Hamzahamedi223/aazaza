const express = require("express");
const mongoose = require("mongoose");
const { getBucket } = require("../utils/gridfs");

const router = express.Router();

router.get("/:bucket/:id", async (req, res) => {
  const { bucket, id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid file id" });
  }

  try {
    const fileId = new mongoose.Types.ObjectId(id);
    const files = await getBucket(bucket).find({ _id: fileId }).toArray();
    if (!files.length) {
      return res.status(404).json({ message: "File not found" });
    }

    res.set("Content-Type", files[0].contentType || "application/octet-stream");
    getBucket(bucket)
      .openDownloadStream(fileId)
      .on("error", () => res.status(404).end())
      .pipe(res);
  } catch (error) {
    console.error("Error streaming file:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
