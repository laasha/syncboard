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
    const { students } = req.body;

    if (!students || !Array.isArray(students)) {
      return res.status(400).json({ error: 'Invalid students list' });
    }

    const activeCount = students.filter(s => s.status !== 'offline').length;
    const needHelpNames = students.filter(s => s.status === 'need_help').map(s => s.name).join(', ');
    const idleCount = students.filter(s => s.status === 'idle').length;
    const avgProgress = students.length > 0 
      ? Math.round(students.reduce((acc, s) => acc + s.progress, 0) / students.length)
      : 0;

    const prompt = `შენ ხარ სასწავლო პლატფორმის AI ასისტენტი. გააანალიზე კლასის მიმდინარე მდგომარეობა და მოამზადე მოკლე, კონსტრუქციული რეკომენდაციები ქართულ ენაზე მასწავლებლისთვის.
მიმდინარე მონაცემები:
- სულ მოსწავლე: ${students.length}
- აქტიური (ონლაინ): ${activeCount}
- დახმარებას ითხოვს: ${needHelpNames || 'არცერთი'}
- უმოქმედოა (Idle): ${idleCount} მოსწავლე
- კლასის საშუალო პროგრესი: ${avgProgress}%

გამოყავი 3 ყველაზე მწვავე რეკომენდაცია. ტექსტი იყოს ლაკონური, აკადემიური და გამამხნევებელი. გამოიყენე Markdown ფორმატირება.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });

    res.status(200).json({ text: response.text || '' });
  } catch (error) {
    console.error('Error generating briefing:', error);
    res.status(500).json({ error: error.message || 'Error generating briefing' });
  }
}
