import express from "express";
import {
  getMessages,
  sendMessage
} from "../controller/messageController.js";

import authMiddleware from "../middlewares/authUserMiddleware.js";

const messageRouter = express.Router();

messageRouter.use(authMiddleware);

messageRouter.get("/:chatId", getMessages);
messageRouter.post("/:chatId", sendMessage);

export default messageRouter;