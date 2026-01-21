
import { GoogleGenAI, Type } from "@google/genai";
import { NewsletterReport, NewsItem, GroundingSource } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// Helper to validate URL
const isValidUrl = (urlString: string | undefined): boolean => {
  if (!urlString) return false;
  try {
    const url = new URL(urlString);
    // Basic protocol check
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    // Check for common placeholders or broken urls
    if (url.hostname.includes("example.com") || url.hostname.includes("test.com")) return false;
    return true;
  } catch (e) {
    return false;
  }
};

const getSafeUrl = (url: string | undefined, title: string): string => {
  if (isValidUrl(url)) {
    return url as string;
  }
  // Fallback to Google Search if URL is invalid or missing
  return `https://www.google.com/search?q=${encodeURIComponent(title)}`;
};

// Helper to extract JSON from response text
const extractJson = (text: string): string => {
  // Remove markdown code blocks
  let cleanText = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

  // Try to find JSON object
  const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return jsonMatch[0];
  }

  return cleanText;
};

export async function generateDailyReport(topic?: string): Promise<NewsletterReport> {
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

  const jsonFormat = `
ÖNEMLİ: Yanıtını YALNIZCA aşağıdaki JSON formatında ver. Başka hiçbir metin, açıklama veya yorum ekleme. Sadece JSON:
{
  "headline": "Günün ana başlığı",
  "summary": "Günün AI gelişmelerinin genel özeti",
  "items": [
    {
      "id": "news-1",
      "title": "Haber başlığı",
      "summary": "Haberin detaylı özeti",
      "impact": "Sektörel veya teknolojik etkisi",
      "category": "LLM",
      "url": "https://kaynak-url.com"
    }
  ]
}`;

  const prompt = topic
    ? `En son ${topic} konusundaki yapay zeka gelişmelerini araştır. ${jsonFormat}`
    : `Bugün (${dateStr}) dünya genelindeki yapay zeka gündemini 5 madde ile raporla.
    
    Raporunda şunlara da yer ver:
    1. Yeni çıkan AI araçları ve uygulamalar
    2. Tasarımcılar ve yazılımcılar için pratik eklentiler
    3. Açık kaynak dünyasından gelişmeler

    En güncel bilgileri almak için Google Arama'yı kullan.
    
    ${jsonFormat}`;

  const MAX_RETRIES = 2;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const jsonStr = response.text || "{}";
      const cleanJson = extractJson(jsonStr);

      console.log("Raw response:", jsonStr.substring(0, 200));
      console.log("Clean JSON:", cleanJson.substring(0, 200));

      const data = JSON.parse(cleanJson);

      // Validate required fields
      if (!data.headline || !data.items || !Array.isArray(data.items)) {
        throw new Error("Geçersiz yanıt formatı - eksik alanlar");
      }

      // Extract grounding sources
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources: GroundingSource[] = groundingChunks
        .filter((chunk: any) => chunk.web)
        .map((chunk: any) => ({
          title: chunk.web.title || "Kaynak",
          uri: chunk.web.uri
        }));

      return {
        date: dateStr,
        headline: data.headline,
        summary: data.summary || "Günün yapay zeka haberleri",
        items: data.items.map((item: any) => ({
          ...item,
          date: dateStr,
          url: getSafeUrl(item.url, item.title)
        })),
        sources: sources
      };
    } catch (error) {
      console.error(`Gemini API Error (attempt ${attempt + 1}/${MAX_RETRIES + 1}):`, error);

      if (attempt === MAX_RETRIES) {
        throw new Error("Rapor oluşturulurken bir hata oluştu. Lütfen sayfayı yenileyin.");
      }

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
  }

  throw new Error("Rapor oluşturulurken bir hata oluştu.");
}

export async function generateMoreNews(existingTitles: string[], topic?: string): Promise<NewsItem[]> {
  const dateStr = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

  const exclusionList = existingTitles.slice(0, 5).map(t => `"${t}"`).join(", ");

  const jsonFormat = `
ÖNEMLİ: Yanıtını YALNIZCA aşağıdaki JSON formatında ver. Başka hiçbir metin ekleme:
{
  "items": [
    {
      "id": "more-1",
      "title": "Haber başlığı",
      "summary": "Haberin detaylı özeti",
      "impact": "Sektörel etkisi",
      "category": "Araçlar",
      "url": "https://kaynak-url.com"
    }
  ]
}`;

  const prompt = `Bugün için 3 adet farklı yapay zeka haberi bul. Şu başlıkları tekrarlama: ${exclusionList}.
  
  ${jsonFormat}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const jsonStr = response.text || "{\"items\": []}";
    const cleanJson = extractJson(jsonStr);
    const data = JSON.parse(cleanJson);

    if (!data.items || !Array.isArray(data.items)) {
      return [];
    }

    return data.items.map((item: any) => ({
      ...item,
      date: dateStr,
      url: getSafeUrl(item.url, item.title)
    }));
  } catch (error) {
    console.error("Gemini API Error (More News):", error);
    return [];
  }
}
