import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import prisma from "./db";
import { startSimulation } from "./simulation";

// Import Routes
import authRoutes from "./routes/auth";
import betRoutes from "./routes/bets";
import walletRoutes from "./routes/wallet";
import adminRoutes from "./routes/admin";
import publicRoutes from "./routes/public";

// Load Environment Variables
dotenv.config();

const app = express();
const server = http.createServer(app);

// Configure CORS for Socket.IO and Express
const corsOptions = {
  origin: "*", // Adjust in production to frontend domain
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());

// Initialize Socket.IO
const io = new Server(server, {
  cors: corsOptions
});

// Set socket instance on express app context for use in routers
app.set("socketio", io);

// Socket.IO Events
io.on("connection", (socket) => {
  console.log(`Socket client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`Socket client disconnected: ${socket.id}`);
  });
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", time: new Date() });
});

// Mount Routes
app.use("/api/auth", authRoutes);
app.use("/api/bets", betRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", publicRoutes);

const PORT = process.env.PORT || 5000;

// Start Server and Simulation Clock
async function main() {
  try {
    // Verify database connection
    await prisma.$connect();
    console.log("Database connected successfully via Prisma.");

    // Start live simulation engine
    startSimulation(io);

    server.listen(PORT, () => {
      console.log(`Backend server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

main();
