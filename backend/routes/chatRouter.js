import express from "express";

import authUserMiddleware from "../middlewares/authUserMiddleware.js";
import authenticatedRateLimiter from "../middlewares/authenticatedRateLimiter.js";

import {
    getRecentChat,
    createChat,
    getSingleChat,
    deleteChat
} from "../controller/chatController.js";

const chatRouter = express.Router();

chatRouter.use(authUserMiddleware);
chatRouter.use(authenticatedRateLimiter);

chatRouter.post("/createChat", createChat);
chatRouter.get("/getRecentChat", getRecentChat);
chatRouter.get("/:chatId", getSingleChat);
chatRouter.delete("/:chatId", deleteChat);

export default chatRouter;