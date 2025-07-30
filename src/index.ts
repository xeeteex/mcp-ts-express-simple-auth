import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/database";
import authRoutes from "./routes/routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Connect to MongoDB
connectDB();

// Auth routes
app.use("/api/auth", authRoutes);

app.get("/", (_req, res) => {
  res.send("API is running!");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});