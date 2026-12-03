<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# QUY CHUẨN DỰ ÁN: TRỢ LÝ DƯỢC SĨ AI (OTC PHARMACY CHATBOT - QWEN 3.8)

## 1. Kiến trúc & Tech Stack (Cấm tự ý thay đổi)
- Framework: Next.js (App Router), TypeScript, Tailwind CSS, lucide-react.
- Backend: Dùng trực tiếp Next.js API Routes trong `/src/app/api/`, gọi model **Qwen 3.8** qua `src/lib/qwen-client.ts` (OpenAI-compatible API).
- Dữ liệu: Đọc trực tiếp từ file tĩnh `/src/data/drugs.json` (62 thuốc OTC). KHÔNG cài thêm PostgreSQL, Prisma, MongoDB, LangChain hay Redux.
- Lưu trữ phía client (giỏ hàng, session_id, lịch uống thuốc): Dùng `localStorage` và React State thuần (kèm đồng bộ Supabase tùy chọn cho Auth & Lịch sử đơn).

## 2. Hợp đồng dữ liệu & Ranh giới thư mục
- Mọi API Request/Response PHẢI tuân thủ đúng interface trong `/src/types/contract.ts`. Không tự ý đổi tên trường JSON nếu chưa được tôi đồng ý.
- Luôn hỏi ý kiến trước khi sửa file ngoài phạm vi tôi giao.
- Ngôn ngữ giao diện & phản hồi của AI: 100% tiếng Việt tự nhiên, ấm áp, gần gũi.

## 3. Quy tắc An toàn Y khoa (Bắt buộc)
- Kiểm tra trùng hoạt chất (`/api/cart-validate`) PHẢI viết bằng logic TypeScript thuần so sánh mảng `active_ingredients` trong `drugs.json`, TUYỆT ĐỐI không dùng LLM để đoán.
- Chatbot chỉ được gợi ý thuốc có ID tồn tại trong `drugs.json`, kèm trích dẫn từ `source_urls`.
- Gặp dấu hiệu nguy hiểm (trẻ nhỏ sốt cao, khó thở, đau ngực, yêu cầu mua kháng sinh/thuốc kê đơn Rx) phải trả về `triage_level: "RED"` và từ chối bán thuốc.

## 4. Quy tắc Code & Bảo mật
- Viết code đơn giản, dễ đọc, ưu tiên ít file.
- KHÔNG BAO GIỜ hardcode API Key vào code; luôn đọc từ `process.env.LLM_API_KEY`, `process.env.LLM_BASE_URL`, `process.env.LLM_MODEL` (file `.env.local`).
- Sau khi sửa code, luôn tóm tắt ngắn gọn bằng tiếng Việt những file vừa sửa và cách test.
