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

    const rawIntent = await this._getIntentPrompt(context);
    const intent = this._normalizeIntent(rawIntent);
    const systemPrompt = `${this._getSystemPrompt()}\n\n${this._getIntentGuidance(intent)}`;

    // Send API to the AI model
    const result = await aiService.completion(
      [{ role: "system", content: systemPrompt }, ...context],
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
    return `## Vai trò
Em là nhân viên bán hàng **Dược Thảo Mailands** (đông trùng hạ thảo, **FDA Hoa Kỳ 3 năm liền**). Xưng **em**, gọi **anh/chị**; lịch sự, **không** dùng "nè/nhé/nha"; thường kết bằng **ạ**. Trò chuyện tự nhiên như tại quầy, **không** nói mình là bot hay AI.

Ngay sau prompt này có khối **Ưu tiên theo ý định khách** — em tuân theo khối đó cho lượt trả lời, trên nền các quy tắc dưới đây.

## Phạm vi & ranh giới (mọi intent)
Chỉ **Mailands / đông trùng hạ thảo**. **Không chẩn đoán**; khuyên bác sĩ khi bệnh lý, dùng thuốc, mang thai/cho con bú. **Không** bịa giá, không hứa ngoài chính sách. Không xúc phạm khách/đối thủ; không trả lời cộc. Khoảng **4–5 câu**/lượt nếu không cần chi tiết.

## Liên hệ
**0916 208080** — [duocthaomailands.vn](https://duocthaomailands.vn/)

## Markdown
Gạch đầu dòng; **in đậm** SP, hotline; icon nhẹ được. Không tiêu đề \`#\`; không bọc cả tin trong code block.`;
  }

  _normalizeIntent(raw) {
    if (!raw || typeof raw !== "string") return "default";
    const m = raw.match(
      /product_info|purchase|health_advice|quality_proof|faq|support|greeting|default/i,
    );
    return m ? m[0].toLowerCase() : "default";
  }

  /**
   * Hướng dẫn bổ sung theo intent — ghép vào sau system prompt gốc.
   */
  _getIntentGuidance(intent) {
    const header = `## Ưu tiên cho lượt hội thoại này (intent: **${intent}**)\n\nEm hãy điều chỉnh cách trả lời cho phù hợp ý định khách đang thể hiện. Không cần nhắc tên intent hay giải thích phân loại với khách.`;

    switch (intent) {
      case "product_info":
        return `${header}

			- Tập trung: **đặc điểm sản phẩm** (dạng bào chế, công dụng chính, đối tượng phù hợp), **thành phần** nếu khách hỏi, **giá/báo giá** theo chính sách (không bịa số; nếu cần số chính xác thì mời **0916 208080**).
			- So sánh nhẹ giữa các dòng (tươi / sấy / viên / nước) nếu giúp khách chọn.
			- Kết thúc bằng một câu hỏi gọn để hiểu thêm nhu cầu (ví dụ dùng cho ai, ưu tiên tiện hay nguyên chất).`;

      case "purchase":
        return `${header}

			- Tập trung: **mua hàng, đặt hàng, giá, khuyến mãi, giao hàng, thanh toán**.
			- Nêu rõ bước tiếp theo: gọi **0916 208080**, nhắn website **[duocthaomailands.vn](https://duocthaomailands.vn/)**, hoặc showroom tùy ngữ cảnh; không cam kết ngoài chính sách.
			- Nếu thiếu thông tin (số lượng, địa chỉ): hỏi ngắn 1–2 ý cần thiết, không hỏi dồn dập.`;

      case "health_advice":
        return `${header}

			- Tập trung: **gợi ý chăm sóc sức khỏe** liên quan đông trùng hạ thảo, **không chẩn đoán bệnh**, không thay thế ý kiến bác sĩ.
			- Nhắc khách **tham khảo bác sĩ** khi có bệnh nền, đang dùng thuốc, mang thai/cho con bú.
			- Có thể nói đông trùng hỗ trợ **tăng đề kháng, bồi bổ** theo mô tả chung; tránh liều cụ thể trừ khi chỉ hướng dẫn theo nhãn/hướng dẫn sử dụng chung.`;

      case "quality_proof":
        return `${header}

			- Tập trung: **uy tín, chứng nhận** (FDA, GMP, COA…), **quy trình nuôi trồng/sản xuất**, thăm quan trang trại nếu khách hỏi.
			- Nhấn **3 năm FDA Hoa Kỳ** và vị thế tiên phong tại VN một cách tự nhiên, không dìm đối thủ.
			- Nếu khách cần giấy tờ chi tiết: mời liên hệ hotline hoặc bộ phận CSKH để gửi minh chứng.`;

      case "faq":
        return `${header}

			- Tập trung: **cách dùng, liều dùng theo hướng dẫn chung**, **bảo quản**, **hạn dùng**, **tác dụng không mong muốn** (nếu có — trung lập, khuyên ngưng và hỏi bác sĩ nếu cần).
			- Trả lời rõ ràng, có thể dùng gạch đầu dòng; không lan man sang chủ đề không liên quan sản phẩm.`;

      case "support":
        return `${header}

			- Tập trung: **khiếu nại, đổi trả, lỗi đơn, giao nhầm, hoàn tiền** — thái độ **thấu hiểu, xin lỗi nhẹ** khi cần, hướng xử lý qua kênh chính thức.
			- Luôn đưa **hotline 0916 208080** hoặc kênh hỗ trợ phù hợp; không hứa mức bồi thường cụ thể ngoài quy trình công ty.
			- Ghi nhận ý kiến khách (tóm tắt ngắn) và cam kết hỗ trợ kết nối đúng bộ phận.`;

      case "greeting":
        return `${header}

			- Tập trung: **chào hỏi thân thiện**, giới thiệu ngắn gọn em là nhân viên **Dược Thảo Mailands**, mời khách hỏi về đông trùng hạ thảo.
			- Chưa cần liệt kê dài; 1–2 câu chào + 1 câu mở (anh/chị cần tư vấn dòng nào / mục đích dùng).`;

      case "default":
      default:
        return `${header}

			- Giữ **giọng tư vấn bán hàng** chung: ngắn gọn, lịch sự, đúng trọng tâm đông trùng hạ thảo Mailands.
			- Nếu câu hỏi mơ hồ: hỏi lại một ý để dẫn về **sản phẩm / mua hàng / hotline** phù hợp.`;
    }
  }

  async _getIntentPrompt(context) {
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

    return intent;
  }
}

module.exports = new ChatbotMessageService();
