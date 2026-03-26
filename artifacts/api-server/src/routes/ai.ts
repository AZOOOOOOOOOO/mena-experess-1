import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { transactionsTable, notificationsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = "google/gemini-2.0-flash-exp:free";

async function getDbContext(): Promise<string> {
  const transactions = await db.select().from(transactionsTable).orderBy(desc(transactionsTable.createdAt)).limit(50);

  const pending = transactions.filter((t) => t.status === "pending");
  const received = transactions.filter((t) => t.status === "received");
  const totalAmount = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
  const totalPaid = transactions.reduce((sum, t) => sum + Number(t.paidAmount), 0);
  const totalPending = pending.reduce((sum, t) => sum + Number(t.amount), 0);
  const totalReceived = received.reduce((sum, t) => sum + Number(t.amount), 0);

  const recentTxLines = transactions.slice(0, 20).map((t) => {
    const date = t.createdAt.toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
    return `- ${t.senderName}: ${Number(t.amount).toLocaleString("ar-LY")} د.ل (${t.status === "pending" ? "معلقة" : "مستلمة"}) - ${date}${t.notes ? ` - ملاحظة: ${t.notes}` : ""}${t.confirmationNotes ? ` - ملاحظة الاستلام: ${t.confirmationNotes}` : ""}`;
  }).join("\n");

  return `أنت مساعد ذكي لشركة MENA Express. فيما يلي البيانات الحالية لنظام إدارة القيم:

📊 الإحصائيات الإجمالية:
- إجمالي القيم: ${totalAmount.toLocaleString("ar-LY")} د.ل (${transactions.length} معاملة)
- القيم المعلقة: ${totalPending.toLocaleString("ar-LY")} د.ل (${pending.length} معاملة)
- القيم المستلمة: ${totalReceived.toLocaleString("ar-LY")} د.ل (${received.length} معاملة)
- إجمالي المسدد: ${totalPaid.toLocaleString("ar-LY")} د.ل
- المتبقي: ${(totalAmount - totalPaid).toLocaleString("ar-LY")} د.ل

📋 آخر 20 معاملة:
${recentTxLines}

المستخدمون في النظام:
- معتز الورفلي (مرسل): يضيف القيم
- سلوان عباس (مستقبل): يستلم ويؤكد
- ريان عباس (مستقبل): يستلم ويؤكد  
- أنس جميل (مستقبل): يستلم ويؤكد

أجب على الأسئلة بناءً على هذه البيانات. يمكنك تحليل الصور والمستندات إذا أُرسلت إليك.`;
}

router.post("/chat", async (req, res) => {
  try {
    if (!OPENROUTER_API_KEY) {
      res.status(500).json({ error: "OPENROUTER_API_KEY not configured" });
      return;
    }

    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "messages array required" });
      return;
    }

    const systemContext = await getDbContext();

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://mena-wallet.replit.app",
        "X-Title": "Mena AI Assistant",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: systemContext },
          ...messages,
        ],
        max_tokens: 2048,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenRouter error:", errText);
      res.status(502).json({ error: "AI service error", details: errText });
      return;
    }

    const data = await response.json() as any;
    const content = data.choices?.[0]?.message?.content ?? "";

    res.json({
      message: content,
      model: data.model ?? MODEL,
      usage: data.usage,
    });
  } catch (err) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
