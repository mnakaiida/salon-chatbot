// Vercel サーバーレス関数
// APIキーをサーバー側に隠蔽し、フロントエンドに露出させない

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { request } = req.body;
  if (!request) {
    return res.status(400).json({ error: "request is required" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // APIキー未設定の場合はフォールバックメッセージを返す
    return res.status(200).json({ message: "ご記入ありがとうございます。当日しっかりお話を伺います。" });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 200,
        messages: [{
          role: "user",
          content:
            `あなたは健康サロンの予約チャットボットです。` +
            `お客様のご要望に対し、日本語で1〜2文の温かく簡潔な受け止めメッセージを返してください。` +
            `診断・効果の断定はせず、当日丁寧に対応する旨を伝えます。前置きや引用符は不要です。\n\n` +
            `お客様のご要望：「${request}」`,
        }],
      }),
    });

    const data = await response.json();
    const text = (data.content || [])
      .filter(b => b.type === "text")
      .map(b => b.text)
      .join("")
      .trim();

    return res.status(200).json({ message: text || "ご記入ありがとうございます。当日しっかりお話を伺います。" });
  } catch (err) {
    console.error(err);
    return res.status(200).json({ message: "ご記入ありがとうございます。当日しっかりお話を伺います。" });
  }
}
