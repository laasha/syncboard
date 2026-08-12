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
    const { topic } = req.body;

    if (!topic || typeof topic !== 'string') {
      return res.status(400).json({ error: 'Topic is required' });
    }

    const prompt = `შექმენი მოკლე ქვიზი თემაზე: "${topic}". 
დამიბრუნე ზუსტად JSON ფორმატში, სხვა ტექსტის გარეშე. JSON-ის სტრუქტურა უნდა იყოს ზუსტად ასეთი:
{
  "title": "ქვიზის სათაური",
  "questions": [
    {
      "id": "q1",
      "question": "კითხვის ტექსტი",
      "options": ["პასუხი A", "პასუხი B", "პასუხი C", "პასუხი D"],
      "correctOptionIndex": 0
    }
  ]
}
შექმენი ზუსტად 3 კითხვა. კითხვები და პასუხები დაწერე ქართულად.
საპასუხო ტექსტში არ შეიტანო markdown ნიშნები (როგორიცაა \`\`\`json). დააბრუნე მხოლოდ სუფთა JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });

    let responseText = response.text || '';
    // Clean up markdown block wraps if model ignores instructions
    responseText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    const quizData = JSON.parse(responseText);

    // Sanitize questions
    const sanitizedQuestions = (quizData.questions || []).map((q, idx) => ({
      id: q.id || `q-ai-${Date.now()}-${idx}`,
      question: q.question || 'კითხვის გარეშე',
      options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ['პასუხი A', 'პასუხი B', 'პასუხი C', 'პასუხი D'],
      correctOptionIndex: typeof q.correctOptionIndex === 'number' && q.correctOptionIndex >= 0 && q.correctOptionIndex < (q.options?.length || 4) ? q.correctOptionIndex : 0
    }));

    res.status(200).json({
      title: quizData.title || `ქვიზი: ${topic}`,
      questions: sanitizedQuestions
    });
  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({ error: error.message || 'Error generating quiz' });
  }
}
