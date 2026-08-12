import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = req.headers['x-gemini-api-key'] || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ 
      error: 'Gemini API Key is not configured on the server. Please add GEMINI_API_KEY to your environment variables or provide a custom key.' 
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const { question } = req.body;

    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'Question is required' });
    }

    const prompt = `შენ ხარ დამხმარე ასისტენტი გაკვეთილზე. უპასუხე მასწავლებლის კითხვას ქართულად. 
კითხვა: ${question}
პასუხი იყოს მოკლე და მაქსიმალურად პრაქტიკული.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });

    res.status(200).json({ text: response.text || '' });
  } catch (error) {
    console.error('Error generating chat response:', error);
    res.status(500).json({ error: error.message || 'Error generating chat response' });
  }
}
