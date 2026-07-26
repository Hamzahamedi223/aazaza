const PurchaseOrder = require("../models/PurchaseOrder");
const multer = require("multer");
const { uploadBuffer, deleteFile, getFileIdFromPath } = require("../utils/gridfs");

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: function (req, file, cb) {
    if (file.mimetype === "application/pdf" ||
        file.mimetype === "application/msword" ||
        file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF and Word documents are allowed"), false);
    }
  },
}).single("document");

exports.getAllPurchaseOrders = async (req, res) => {
  try {
    const purchaseOrders = await PurchaseOrder.find()
      .populate("fournisseur")
      .sort({ createdAt: -1 });
    res.json(purchaseOrders);
  } catch (error) {
    console.error("Error getting purchase orders:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.getSinglePurchaseOrder = async (req, res) => {
  try {
    const purchaseOrder = await PurchaseOrder.findById(req.params.id)
      .populate("fournisseur");
    if (!purchaseOrder) {
      return res.status(404).json({ message: "Purchase order not found" });
    }
    res.json(purchaseOrder);
  } catch (error) {
    console.error("Error getting single purchase order:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.createPurchaseOrder = async (req, res) => {
  upload(req, res, async function (err) {
    if (err) {
      console.error("File upload error:", err);
      return res.status(400).json({ error: err.message });
    }

    try {
      console.log("Request body:", req.body);
      console.log("Uploaded file:", req.file);

      let documentPath = null;
      if (req.file) {
        const fileId = await uploadBuffer("purchase-orders", req.file.buffer, req.file.originalname, req.file.mimetype);
        documentPath = `/api/files/purchase-orders/${fileId}`;
      }

      const purchaseOrder = new PurchaseOrder({
        reference: req.body.reference,
        date: req.body.date,
        fournisseur: req.body.fournisseur,
        details: req.body.details,
        document: documentPath,
        status: req.body.status || "pending"
      });

      const savedOrder = await purchaseOrder.save();
      console.log("Saved purchase order:", savedOrder);
      res.status(201).json(savedOrder);
    } catch (error) {
      console.error("Error creating purchase order:", error);
      res.status(400).json({ error: error.message });
    }
  });
};

exports.updatePurchaseOrder = async (req, res) => {
  upload(req, res, async function (err) {
    if (err) {
      console.error("File upload error:", err);
      return res.status(400).json({ error: err.message });
    }

    try {
      const updateData = {
        reference: req.body.reference,
        date: req.body.date,
        fournisseur: req.body.fournisseur,
        details: req.body.details,
        status: req.body.status
      };

      const previousOrder = req.file ? await PurchaseOrder.findById(req.params.id).select("document") : null;

      if (req.file) {
        const fileId = await uploadBuffer("purchase-orders", req.file.buffer, req.file.originalname, req.file.mimetype);
        updateData.document = `/api/files/purchase-orders/${fileId}`;
      }

      const purchaseOrder = await PurchaseOrder.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true }
      ).populate("fournisseur");

      if (!purchaseOrder) {
        return res.status(404).json({ message: "Purchase order not found" });
      }

      const oldFileId = getFileIdFromPath(previousOrder?.document);
      if (oldFileId) {
        deleteFile("purchase-orders", oldFileId).catch((err) => console.error("Error deleting old document:", err));
      }

      res.json(purchaseOrder);
    } catch (error) {
      console.error("Error updating purchase order:", error);
      res.status(400).json({ error: error.message });
    }
  });
};

exports.deletePurchaseOrder = async (req, res) => {
  try {
    const purchaseOrder = await PurchaseOrder.findById(req.params.id);
    if (!purchaseOrder) {
      return res.status(404).json({ message: "Purchase order not found" });
    }

    const fileId = getFileIdFromPath(purchaseOrder.document);
    if (fileId) {
      try {
        await deleteFile("purchase-orders", fileId);
      } catch (err) {
        console.error("Error deleting file from GridFS:", err);
      }
    }

    await PurchaseOrder.findByIdAndDelete(req.params.id);
    res.json({ message: "Purchase order deleted successfully" });
  } catch (error) {
    console.error("Error deleting purchase order:", error);
    res.status(500).json({ error: error.message });
  }
}; 