import express from "express";

import authUserMiddleware from "../middlewares/authUserMiddleware.js";
import authenticatedRateLimiter from "../middlewares/authenticatedRateLimiter.js"
import tokenUsageMiddleware from "../middlewares/tokenUsageMiddleware.js";
import loadUserMiddleware from "../middlewares/loadUserMiddleware.js";

import {
    sendMessage,
    getMessage
} from "../controller/messageController.js";

const messageRouter = express.Router();

messageRouter.use(authUserMiddleware);
messageRouter.use(authenticatedRateLimiter);

messageRouter.get(
    "/:chatId",
    loadUserMiddleware,
    getMessage
);

messageRouter.post(
    "/",
    tokenUsageMiddleware,
    loadUserMiddleware,
    sendMessage
);

messageRouter.post(
    "/:chatId",
    tokenUsageMiddleware,
    loadUserMiddleware,
    sendMessage
);

export default messageRouter;