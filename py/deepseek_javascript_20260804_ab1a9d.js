// api/analyze.js
const fetch = require('node-fetch');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    const { image_base64 } = req.body;

    const payload = {
      model: 'deepseek-vl2',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${image_base64}` }
            },
            {
              type: 'text',
              text: `你是一名市政管网工程安全专家。请仔细观察以下施工现场照片，判断是否存在安全隐患。若存在隐患，用JSON格式列出所有隐患，每个隐患包含：type（类型）、description（描述，30字内）、severity（风险等级：高/中/低）、suggestion（整改措施，50字内）。若无隐患，返回 {"has_risks": false, "risks": []}。只返回合法JSON，不要添加额外说明。`
            }
          ]
        }
      ],
      response_format: { type: 'json_object' },
      max_tokens: 1500
    };

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      timeout: 25000  // 25秒超时
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `DeepSeek API error: ${errText}` });
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const analysis = JSON.parse(content);

    return res.status(200).json({ success: true, analysis });
  } catch (error) {
    return res.status(500).json({ error: 'Server error: ' + error.message });
  }
}