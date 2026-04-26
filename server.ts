import express from "express";
import cors from "cors";
import path from "path";
import axios from "axios";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Proxy for IPTV streams and APIs (Xtream, EPG) to avoid CORS issues
  app.get("/api/proxy/stream", async (req, res) => {
    try {
      const targetUrl = req.query.url as string;
      if (!targetUrl) {
        return res.status(400).send("URL is required");
      }

      const response = await axios({
        method: "GET",
        url: targetUrl,
        responseType: "stream"
      });

      // Forward important headers
      const validHeaders = ["content-type", "content-length", "accept-ranges"];
      for (const [key, value] of Object.entries(response.headers)) {
        if (validHeaders.includes(key.toLowerCase()) && value) {
          res.setHeader(key, value as string);
        }
      }

      res.setHeader("Access-Control-Allow-Origin", "*");

      response.data.pipe(res);
    } catch (error: any) {
      console.error("Stream Proxy error:", error.message);
      res.status(error.response?.status || 500).send("Stream proxy request failed");
    }
  });

  app.post("/api/proxy", async (req, res) => {
    try {
      const { url, method = "GET", headers = {}, data } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }

      const response = await axios({
        method,
        url,
        headers,
        data,
        responseType: "stream"
      });

      // Forward headers
      const validHeaders = ["content-type", "content-length", "content-disposition", "access-control-allow-origin"];
      for (const [key, value] of Object.entries(response.headers)) {
        if (validHeaders.includes(key.toLowerCase()) && value) {
          res.setHeader(key, value as string);
        }
      }

      response.data.pipe(res);
    } catch (error: any) {
      console.error("Proxy error:", error.message);
      res.status(error.response?.status || 500).json({
        error: "Proxy request failed",
        details: error.message
      });
    }
  });

  // EPG / M3U text proxy (returns content directly)
  app.post("/api/proxy/text", async (req, res) => {
    try {
      const { url, method = "GET", headers = {} } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }

      const response = await axios({
        method,
        url,
        headers,
        responseType: "text"
      });

      res.send(response.data);
    } catch (error: any) {
      console.error("Proxy text error:", error.message);
      res.status(error.response?.status || 500).json({
        error: "Proxy text request failed",
        details: error.message
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
