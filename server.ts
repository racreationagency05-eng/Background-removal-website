import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Rate Limiting: 5 requests per day per IP
const uploadLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 5,
  message: { error: "Free limit reached. Try again tomorrow." },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(cors());
app.use(express.json());

// Setup storage for Multer
const upload = multer({ 
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  storage: multer.memoryStorage() 
});

// API Routes
app.post("/api/remove-bg", uploadLimiter, upload.single("image"), async (req, res) => {
  let publicId: string | null = null;
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    if (!process.env.REMOVE_BG_API_KEY) {
      return res.status(500).json({ error: "Background removal service not configured (Missing API Key)" });
    }

    // 1. Upload original to Cloudinary (Temp storage)
    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { 
          folder: "bgeraser_temp",
          resource_type: "image"
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(req.file!.buffer);
    });

    publicId = uploadResult.public_id;
    const imageUrl = uploadResult.secure_url;

    // 2. Call Remove.bg API
    const removeBgResponse = await axios.post(
      "https://api.remove.bg/v1.0/removebg",
      {
        image_url: imageUrl,
        size: "auto",
        type: "auto",
        format: "png",
      },
      {
        headers: {
          "X-Api-Key": process.env.REMOVE_BG_API_KEY,
        },
        responseType: "arraybuffer", // Get binary data
      }
    );

    // 3. Immediately delete original from Cloudinary
    if (publicId) {
      await cloudinary.uploader.destroy(publicId);
      publicId = null;
    }

    // 4. Return result as base64 Data URI (Best for "No Storage" pledge)
    const base64Image = Buffer.from(removeBgResponse.data).toString("base64");
    const dataUri = `data:image/png;base64,${base64Image}`;

    res.json({ result: dataUri });

  } catch (error: any) {
    console.error("Removal Error:", error.response?.data?.toString() || error.message);
    
    // Cleanup on error if we have a publicId
    if (publicId) {
      await cloudinary.uploader.destroy(publicId).catch(console.error);
    }

    const errorMessage = error.response?.status === 402 
      ? "Background removal credits exhausted." 
      : "Failed to process image. Please try again.";

    res.status(error.response?.status || 500).json({ 
      error: errorMessage,
      details: error.response?.data?.toString() || error.message
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
