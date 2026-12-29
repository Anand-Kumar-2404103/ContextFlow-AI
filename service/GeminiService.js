import ai from "../config/gemini.js";

export const generateAIResponse = async ({ model, messages }) => {
  
  const contents = messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const response = await ai.models.generateContent({
    model,
    contents,
  });

  const aiReply = response.text;

  if (!aiReply) {
    throw new Error("AI response is empty");
  }

  // Extract token counts from Gemini's usageMetadata
  const promptTokens = response.usageMetadata?.promptTokenCount || 0;
  const completionTokens = response.usageMetadata?.candidatesTokenCount || 0;

  return {
    aiReply,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
    },
  };
};