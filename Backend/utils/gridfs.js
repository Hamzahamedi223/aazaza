const mongoose = require("mongoose");
const { ObjectId } = require("mongoose").Types;

function getBucket(bucketName) {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName });
}

function uploadBuffer(bucketName, buffer, filename, mimetype) {
  return new Promise((resolve, reject) => {
    const uploadStream = getBucket(bucketName).openUploadStream(filename, {
      contentType: mimetype,
    });
    uploadStream.end(buffer);
    uploadStream.on("finish", () => resolve(uploadStream.id.toString()));
    uploadStream.on("error", reject);
  });
}

async function deleteFile(bucketName, fileId) {
  if (!ObjectId.isValid(fileId)) return;
  await getBucket(bucketName).delete(new ObjectId(fileId));
}

function getFileIdFromPath(storedPath) {
  if (!storedPath) return null;
  const match = storedPath.match(/\/api\/files\/[^/]+\/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

module.exports = { getBucket, uploadBuffer, deleteFile, getFileIdFromPath };
