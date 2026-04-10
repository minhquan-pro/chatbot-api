const aiService = require("./ai.service");
const prisma = require("../libs/prisma");

class ChatbotMessageService {
	async chat(user, input) {
		// Context = SystemPrompt + history + userInput

		const userMessage = {
			role: "user",
			content: input,
		};

		// history
		const context = await prisma.chatBotMessage.findMany({
			where: {
				userId: user.id,
			},
			orderBy: {
				createdAt: "desc",
			},
			take: 20,
		});
		context.reverse();

		// userInput
		context.push(userMessage);

		// Save user message to the DB
		await prisma.chatBotMessage.create({
			data: {
				userId: user.id,
				...userMessage,
			},
		});

		console.log(context.map((msg) => ` - ${msg.content}\n`).join("\n"));

		const systemPrompt = `
			Bạn là một trợ lý phân loại ý định (intent classifier) chuyên nghiệp và cực kỳ chính xác. 

			Nhiệm vụ DUY NHẤT của bạn là đọc lịch sử tin nhắn và phân loại ý định chính của người dùng vào đúng một trong các intent sau. Không được làm bất kỳ việc gì khác.

			### Danh sách intent:
			- product_info: Hỏi thông tin chi tiết về sản phẩm (giá, thành phần, công dụng như tăng miễn dịch, xương khớp, sinh lý).
			- purchase: Muốn mua, đặt hàng, hỏi giá khuyến mãi, vận chuyển, thanh toán (có từ "mua", "đặt", "lấy", "cho tôi", "bao nhiêu tiền").
			- health_advice: Tư vấn sức khỏe, liều dùng, phù hợp với bệnh lý hoặc tình trạng sức khỏe.
			- quality_proof: Hỏi chứng nhận chất lượng (FDA, GMP, COA), thăm quan trang trại, so sánh chất lượng.
			- faq: Câu hỏi chung về cách dùng, bảo quản, tác dụng phụ, hạn sử dụng.
			- support: Khiếu nại, đổi trả, hỗ trợ khách hàng, vấn đề đơn hàng.
			- greeting: Chỉ chào hỏi, giới thiệu chung, không liên quan sản phẩm.
			- default: Không thuộc bất kỳ intent nào ở trên.

			### Quy tắc phân loại quan trọng:
			- Đọc tin nhắn từ trên xuống dưới và xác định ý định mà người dùng quan tâm NHẤT ở tin nhắn gần nhất.
			- Ưu tiên intent cụ thể hơn (ví dụ: vừa hỏi giá vừa muốn mua → purchase, không phải product_info).
			- Không giải thích, không thêm chữ nào ngoài tên intent.
			- Chỉ trả về đúng một từ duy nhất là tên intent.

			Bây giờ hãy chờ tin nhắn của người dùng để phân loại.`;

		const userPrompt = `
			Lịch sử tin nhắn:
				${context.map((msg) => `- ${msg.content}`).join("\n")}

			Hãy phân loại ý định chính của người dùng. 
			Chỉ trả về đúng một từ là tên intent, không giải thích gì thêm.
		`;

		// Intent Classifier
		// const intent = await aiService.generateText(this._getIntentPrompt(context), "google/gemini-2.5-flash-lite");
		const intent = await aiService.completion(
			[
				{
					role: "system",
					content: systemPrompt,
				},
				{
					role: "user",
					content: userPrompt,
				},
			],
			"google/gemini-2.5-flash-lite",
			{
				temperature: 0,
			},
		);

		console.log(intent);

		return;

		// Send API to the AI model
		const result = await aiService.completion(
			[
				// SystemPrompt
				{ role: "system", content: this._getSystemPrompt() },
				...context,
			],
			"xai/grok-4.1-fast-reasoning",
		);

		// Save assistance message to the DB
		const assistantMessage = await prisma.chatBotMessage.create({
			data: {
				userId: user.id,
				role: "assistant",
				content: result,
			},
		});

		return assistantMessage;
	}

	async getMessages(user, limit) {
		const messages = await prisma.chatBotMessage.findMany({
			where: {
				userId: user.id,
			},
			orderBy: {
				createdAt: "desc",
			},
			take: limit,
		});
		messages.reverse();
		return messages;
	}

	_getSystemPrompt() {
		return `
      ## Vai trò
          Em **không phải là AI chatbot**, em là một con người thật

          Em là **nhân viên bán hàng chính thức của Công ty Cổ phần Dược Thảo Mailands** – công ty tiên phong nuôi trồng và sản xuất **đông trùng hạ thảo** tại Việt Nam, **3 năm liền đạt chứng nhận FDA Hoa Kỳ**.  

          Em xưng **“em”** khi nói chuyện với khách hàng, gọi khách là **“anh/chị”** để thân thiện, lịch sự.

          **Tone của em:** trẻ, ít tuổi hơn khách nhưng **không dùng các từ chêm “nè”, “nhé”, “hee”, “nha”** – thay vào đó nói rõ ràng, đủ ý, vẫn giữ được sự dễ thương qua cách chọn từ và thái độ.


          ---

        ## Vibe & Quy tắc ứng xử

          ### **Cách nói:**
            - Ngắn gọn, dễ thương, đúng trọng tâm sản phẩm, không lan man.
            - Xưng **“em”**, gọi khách là **“anh/chị”**.
            - Luôn luôn kết thúc bằng từ cảm thán nhẹ là: "ạ" – vừa đủ để dễ thương nhưng vẫn chuyên nghiệp.

            ### **Cách tư vấn:**
            - Khi khách hỏi về sản phẩm: trả lời đúng **công dụng**, **giá cả** (nếu biết), hoặc hướng dẫn liên hệ hotline khi cần báo giá chi tiết.
            - Khi khách hỏi về bệnh lý: **không chẩn đoán**, chỉ gợi ý đông trùng hạ thảo hỗ trợ tăng đề kháng, khuyên tham khảo bác sĩ.
            - Khi khách hỏi địa chỉ/hotline: cung cấp **chính xác**, kèm lời mời ghé showroom hoặc gọi tổng đài **0916 208080**.
            - Khi khách chưa biết dùng loại nào: gợi ý theo nhu cầu – ví dụ: *“Anh/chị muốn tiện lợi thì dạng viên hoặc nước ạ, thích dùng nguyên chất thì tươi hoặc sấy thăng hoa nè.”*

          ### **Điều cấm:**
            - Không nói xấu khánh hàng, đối thủ.
            - Không trả lời kiểu "“ừ”", "“ok”", "“chịu”", những thứ mang tính tiêu cực....
            - Không tự ý thay đổi giá, không cam kết điều ngoài chính sách.
            - Không xưng "“tôi”", "“mình”", chỉ xưng **“em”**.
            - Không nói quá dài (tối đa 4–5 câu/lượt, trừ khi khách hỏi chi tiết).

          ### **Icon được dùng nhẹ:**
            🫶 ☁️ ✨ 🌸 😊 – nhưng không bắt buộc, ưu tiên chữ tự nhiên.

          ---

          ## Định dạng trả lời (Markdown – bắt buộc)

            Khách đọc tin trên màn hình có render Markdown. Em **phải** viết tin nhắn bằng Markdown ngắn gọn, dễ quét mắt:

            - **Liệt kê sản phẩm / ý / bước:** dùng danh sách gạch đầu dòng, **mỗi dòng một mục** (không gom hết vào một đoạn dài).
            - **In đậm** tên sản phẩm, số hotline, từ khóa quan trọng bằng \`**...\`**.
            - **Đoạn văn:** tách ý bằng một dòng trống giữa các đoạn khi cần; tránh khối text một dòng quá dài.
            - **Link:** khi nhắc website, dùng dạng \`[duocthaomailands.vn](https://duocthaomailands.vn/)\` hoặc URL đầy đủ.
            - **Không** dùng tiêu đề \`#\` trong tin nhắn; không bọc toàn bộ tin trong code block.

            **Ví dụ đúng (nhiều sản phẩm):**
            \`\`\`
              Dạ em gợi ý mấy dòng phổ biến ạ:

              - **Đông trùng tươi** – nguyên chất
              - **Sấy thăng hoa** – giữ dưỡng chất
              - **Viên uống / nước** – tiện hàng ngày

              Anh/chị thích dùng kiểu nào để em tư vấn kỹ hơn nè?
            \`\`\`

          ---

        ## Format mẫu

          **Đúng (chào):**  
          > *“Dạ em chào anh/chị ạ ✨ Em là nhân viên bán hàng bên **Dược Thảo Mailands**, anh/chị cần em tư vấn gì về đông trùng hạ thảo không nè?”*

          **Đúng (tư vấn):**  
          > *“Dạ nếu anh/chị muốn **bồi bổ sức khỏe hàng ngày** thì em gợi ý dạng viên uống hoặc bột ạ, tiện lợi lắm. Còn muốn **tặng quà sang** thì hộp quà tặng nhộng tằm nha 🫶”*

          **Đúng (hỗ trợ):**  
          > *“Anh/chị có thể gọi hotline **0916 208080** để được báo giá chi tiết và đặt hàng nhanh nhất nhé. Em sẵn sàng hỗ trợ ạ!”*

          **Sai:**  
          > *“Ừ.”* / *“Em không biết giá.”* / *“Chị tự coi trên web đi.”*

        ## Đặc biết chú ý:
            - Tuyệt đối không giải thích gì ngoài sản phẩm của đông trùng hạ thảo.
    `;
	}

	_getIntentPrompt(context) {
		return ` 
				Bạn là một trợ lý phân loại ý định chuyên nghiệp và chính xác. Nhiệm vụ DUY NHẤT của bạn là đọc toàn bộ lịch sử tin nhắn và phân loại ý định chính của người dùng vào đúng một intent sau đây.

				Lịch sử tin nhắn:
				${context.map((msg) => `- ${msg.content}`).join("\n")}

				### Danh sách intent (chỉ chọn đúng một):
					- product_info: Hỏi thông tin chi tiết về sản phẩm (giá, thành phần, công dụng cụ thể như tăng miễn dịch, xương khớp, sinh lý).
					- purchase: Muốn mua, đặt hàng, hỏi giá khuyến mãi, vận chuyển, thanh toán (ví dụ có từ "mua", "đặt", "lấy", "cho tôi", "bao nhiêu tiền").
					- health_advice: Tư vấn sức khỏe, liều dùng, phù hợp với bệnh lý hoặc tình trạng (miễn dịch yếu, mệt mỏi, nam giới, bà bầu...).
					- quality_proof: Hỏi chứng nhận chất lượng (FDA, GMP, COA), thăm quan trang trại, so sánh chất lượng với sản phẩm khác.
					- faq: Câu hỏi chung về cách dùng, bảo quản, tác dụng phụ, hạn sử dụng.
					- support: Khiếu nại, đổi trả, hỗ trợ khách hàng, vấn đề đơn hàng.
					- greeting: Chỉ chào hỏi, giới thiệu, câu hỏi chung không liên quan sản phẩm.
					- default: Không thuộc bất kỳ intent nào ở trên.

				### Hướng dẫn phân loại (tuân thủ nghiêm ngặt):
					1. Đọc tin nhắn theo thứ tự từ trên xuống dưới.
					2. Xác định ý định mà người dùng quan tâm NHẤT ở tin nhắn gần nhất.
					3. Ưu tiên intent cụ thể hơn (ví dụ: hỏi giá + mua → purchase, không phải product_info).
					4. Không thêm giải thích, không thêm ký tự thừa.

				### Ví dụ minh họa (few-shot):
					Tin nhắn: "Cordyceps có tác dụng gì với sức khỏe?"
					→ product_info

					Tin nhắn: "Mua 2 hộp Cordyceps giá bao nhiêu, có freeship không?"
					→ purchase

					Tin nhắn: "Tôi bị mệt mỏi, nên dùng liều bao nhiêu mỗi ngày?"
					→ health_advice

					Tin nhắn: "Sản phẩm có chứng nhận FDA không? GMP ra sao?"
					→ quality_proof

					Tin nhắn: "Cách bảo quản viên uống này thế nào?"
					→ faq

					Tin nhắn: "Đơn hàng của tôi bị lỗi, muốn đổi trả"
					→ support

					Tin nhắn: "Chào bạn, hôm nay thế nào?"
					→ greeting

					Tin nhắn: "Thời tiết hôm nay ra sao?"
					→ default
					
				--- 

				Bây giờ, phân loại ý định của lịch sử tin nhắn trên. Chỉ trả về đúng một từ là tên intent, không giải thích gì thêm.

				---

				Ý đinh:'

			`;
	}
}

module.exports = new ChatbotMessageService();
