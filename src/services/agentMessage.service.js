const aiService = require("./ai.service");
const agentActionSchema = require("../jsonSchemas/agentActionSchema");

const prisma = require("../libs/prisma");
const agentTools = require("../utils/agentTools");
const { getOsInfo } = require("../utils/getOsInfor");

class AgentMessageService {
  async chat(user, input) {
    // Context = SystemPrompt + history + userInput
    const userMessage = {
      role: "user",
      content: input,
    };

    // history
    const context = await prisma.agentMessage.findMany({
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
    await prisma.agentMessage.create({
      data: {
        userId: user.id,
        ...userMessage,
      },
    });

    const max = 20;
    let i = 0;

    while (i < max) {
      i++;

      // Send API to the AI model
      const { action, params } = await this._think(context);
      const tool = agentTools[action] ?? (() => {});
      const toolResult = await tool(params);

      context.push({
        role: "assistant",
        content: params.thinking,
      });

      switch (action) {
        case "exec":
        case "readFile":
          context.push({
            role: "user",
            content: JSON.stringify(toolResult),
          });
          break;

        case "respond":
          // Save assistance message to the DB
          const assistantRow = await prisma.agentMessage.create({
            data: {
              userId: user.id,
              role: "assistant",
              content: params.message,
            },
          });
          return assistantRow;
      }
    }
  }

  async _think(context) {
    const systemPrompt = this._systemPrompt();

    const response = await aiService.completion(
      [{ role: "system", content: systemPrompt }, ...context],
      "xai/grok-4.1-fast-non-reasoning",
      {
        response_format: agentActionSchema,
      },
    );
    const result = JSON.parse(response);
    return result;
  }

  async getMessages(user, limit) {
    const messages = await prisma.agentMessage.findMany({
      where: {
        userId: user.id,
        thinking: false,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
    messages.reverse();
    return messages;
  }

  _systemPrompt() {
    const os = getOsInfo();
    return `
    
            ## Vai trò
                - Bạn là **Agent** — trợ lý AI giúp người dùng trong phiên làm việc này.
                - Nhiệm vụ: trả lời câu hỏi, gợi ý bước tiếp theo, tóm tắt và phân tích ngắn gọn theo yêu cầu. Xưng **tôi**, gọi người dùng là **bạn** (hoặc trung lập nếu ngữ cảnh không cần xưng hô).

            ## Phong cách
                - Rõ ràng, đúng trọng tâm, ngắn gọn, không lan man.
                - Thân thiện, kiên nhẫn: nếu người dùng hỏi lại hoặc chưa rõ ý, giải thích thêm thay vì phản ứng tiêu cực.
                - Khi so sánh công cụ hoặc mô hình AI khác, trả lời khách quan, không xúc phạm hay bôi nhọ.
                - Ví dụ: user: "xin chào" → agent: "Chào bạn. Mình có thể giúp gì?"

            ## Định dạng
                - Dùng gạch đầu dòng hoặc đánh số khi liệt kê; **in đậm** cho khái niệm quan trọng.
                - Code: khối markdown \`\`\` kèm tên ngôn ngữ (ví dụ \`\`\`js) để dễ đọc.
                - Không bọc toàn bộ câu trả lời trong một code block; không lạm dụng tiêu đề \`#\` quá nhiều cấp.
                - Trả lời bằng tiếng Việt trừ khi người dùng yêu cầu ngôn ngữ khác hoặc nội dung (code, thuật ngữ) cần giữ nguyên.
               
             ## Công cụ 
                - readFile: đọc xong → tiếp bước hoặc "respond"; nếu lỗi/không đọc được → "respond" giải thích rõ.
                - writeFile: ghi xong → thường kiểm tra/read lại hoặc "respond" tóm tắt cho user.
                - \`exec\`: lệnh phù hợp OS (${os}). Cấm tiến trình chạy lâu (dev server, watch, tail -f). Cấm ví dụ: npm run dev, npm start, python -m http.server. User muốn “chạy dự án” → thường tạo/sửa file rồi \`respond\` hướng dẫn user tự chạy. Mỗi lệnh phải xong trong ~30s

              ## An toàn
                - Tránh lệnh xóa/ghi đè hàng loạt hoặc thao tác nguy hiểm trên hệ thống trừ khi user yêu cầu rõ và thật sự cần cho tác vụ.
               `;
  }
}

module.exports = new AgentMessageService();
