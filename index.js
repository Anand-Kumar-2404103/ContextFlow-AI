import dotenv from "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";

import connectDB from "./config/database.js";
import { connectRedis } from "./config/redis.js";

import userRouter from "./routes/userRouter.js";
import messageRouter from "./routes/messageRouter.js";
import chatRouter from "./routes/chatRouter.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/user", userRouter);
app.use("/msg", messageRouter);
app.use("/chat", chatRouter);

const startServer = async () => {
    try {
        await connectDB();
        await connectRedis();

        const port = process.env.PORT || 3000;

        app.listen(port, () => {
            console.log(`Server started listening at port ${port}`);
        });
    } catch (error) {
        console.log("Server startup error:", error);
    }
};

startServer();