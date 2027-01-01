import mongoose from "mongoose";
import Chat from "../model/chatSchema.js";
import Message from "../model/messageSchema.js";
import { redisClient } from "../config/redis.js";
import { generateAIResponse } from "../service/GeminiService.js";
import { buildMessagesForAI } from "../utils/chatContext.js";
import { addChatTokenUsage } from "../utils/tokenUsage.js";
import { addUserTokenUsage } from "../utils/userUsage.js";

export const getMessage = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({
        message: "Invalid chat id",
      });
    }

    const chat = await Chat.findOne({
      _id: chatId,
      userId: req.user._id,
    });

    if (!chat) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    const messages = await Message.find({
      chatId: chat._id,
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      message: "Messages fetched successfully",
      messages,
    });
  } catch (err) {
    console.log("getMessage error:", err);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { content, model } = req.body;

    if (!content || content.trim() === "") {
      return res.status(400).json({
        message: "Message content is required",
      });
    }

    let chat;

    if (chatId) {
      if (!mongoose.Types.ObjectId.isValid(chatId)) {
        return res.status(400).json({
          message: "Invalid chat id",
        });
      }

      chat = await Chat.findOne({
        _id: chatId,
        userId: req.user._id,
      });

      if (!chat) {
        return res.status(404).json({
          message: "Chat not found",
        });
      }
    } else {
      if (!model) {
        return res.status(400).json({
          message: "Model is required for new chat",
        });
      }

      chat = await Chat.create({
        userId: req.user._id,
        model,
        topic: content.trim().slice(0, 40),
      });
    }

    const oldMessages = await Message.find({
      chatId: chat._id,
    })
      .sort({ createdAt: 1 })
      .skip(chat.summarizedTillMessageNumber);

    const messagesForAI = buildMessagesForAI({
      chat,
      oldMessages,
      currentMessage: content.trim(),
    });

    const { aiReply, usage } = await generateAIResponse({
      model: chat.model,
      messages: messagesForAI,
    });

    const totalTokens = usage?.totalTokens || 0;

    const userMessage = await Message.create({
      chatId: chat._id,
      role: "user",
      content: content.trim(),
      userId: req.user._id,
    });

    const assistantMessage = await Message.create({
      chatId: chat._id,
      role: "assistant",
      content: aiReply,
      userId: req.user._id,
      usage,
    });

    chat.messageCount += 2;

    if (chat.topic === "New Chat") {
      chat.topic = content.trim().slice(0, 40);
    }

    await addChatTokenUsage(chat, usage);
    await chat.save();

    if (totalTokens > 0) {
      await addUserTokenUsage(req.user, totalTokens);
    }

    let tokenUsed = null;
    if (req.tokenUsageKey && totalTokens > 0) {
      tokenUsed = await redisClient.incrBy(req.tokenUsageKey, totalTokens);

      if (tokenUsed === totalTokens) {
        const windowSeconds = Number(process.env.TOKEN_WINDOW_SECONDS) || 60;
        await redisClient.expire(req.tokenUsageKey, windowSeconds);
      }
    }

    return res.status(201).json({
      message: "Message sent successfully",
      chatId: chat._id,
      reply: aiReply,
      usage,
      tokenUsed,
      tokenLimit: Number(process.env.TOKEN_LIMIT),
      userMessage,
      assistantMessage,
    });
  } catch (err) {
    console.log("sendMessage error:", err);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};