const OpenAI = require("openai");
const { generateText } = require("ai");

const openAiClient = new OpenAI({
	apiKey: process.env.AI_GATEWAY_API_KEY,
	baseURL: process.env.AI_GATEWAY_BASE_URL,
});

class AiService {
	async completion(messages, model = "anthropic/claude-haiku-4.5", options) {
		const response = await openAiClient.chat.completions.create({
			model,
			messages,
			...options,
		});

		return response.choices[0].message.content;
	}

	async generateText(prompt, model) {
		const result = await generateText({
			model,
			prompt,
		});
		return result.text;
	}
}

module.exports = new AiService();
