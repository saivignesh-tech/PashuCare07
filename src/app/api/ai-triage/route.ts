import { NextResponse } from "next/server";
import type {
  AiConditionPrediction,
  AiTriageResponse,
  AiUrgencyLevel,
  DiseaseRecord,
  LanguageCode,
  Species,
  SymptomKey,
  UrgencyLevel,
} from "@/types/pashucare";

interface TriageRequestBody {
  animal: {
    name: string;
    species: Species;
    breed: string;
    age: string;
    weightKg?: number;
  };
  symptoms: SymptomKey[];
  notes?: string;
  language: LanguageCode;
  imageBase64?: string;
}

const CONDITION_COPY: Record<
  LanguageCode,
  Record<
    "FMD" | "Mastitis" | "HeatStress" | "HS" | "PPR" | "Fever" | "Bloat" | "Respiratory",
    { name: string; guidance: string }
  >
> = {
  en: {
    FMD: {
      name: "Foot and Mouth Disease (FMD)",
      guidance:
        "Isolate the animal immediately from healthy herd members, wash hoof/mouth lesions gently with mild potassium permanganate solution, and avoid shared water troughs.",
    },
    Mastitis: {
      name: "Mastitis (Udder Inflammation)",
      guidance:
        "Strip affected quarters gently into a separate container, apply a warm compress, keep shed bedding clean and dry, and request veterinary antibiotic therapy promptly.",
    },
    HeatStress: {
      name: "Heat Stress",
      guidance:
        "Move the animal to shaded ventilation immediately, provide cool clean drinking water with oral electrolytes, and sprinkle water over the neck and back.",
    },
    HS: {
      name: "Hemorrhagic Septicemia (HS)",
      guidance:
        "Monitor throat/brisket swelling and breathing effort closely. Requires urgent injectable antibiotics from a veterinarian — do not delay emergency referral.",
    },
    PPR: {
      name: "Peste des Petits Ruminants (PPR)",
      guidance:
        "Separate affected goat/sheep from the flock, clean nasal/ocular discharge, offer soft mash and ORS hydration, and seek immediate veterinary care.",
    },
    Fever: {
      name: "Acute Pyrexia / Tick-Borne Fever",
      guidance:
        "Check rectal temperature if possible, keep in shade with fresh water, inspect skin folds for ticks, and avoid heavy exertion.",
    },
    Bloat: {
      name: "Digestive Upset / Ruminal Stress",
      guidance:
        "Withhold lush wet green fodder temporarily, provide dry straw/hay, encourage gentle walking, and consult a vet if left flank swells.",
    },
    Respiratory: {
      name: "Respiratory Tract Infection",
      guidance:
        "Keep the shed well-ventilated without cold drafts, avoid dusty feed, and monitor respiratory rate for veterinary evaluation.",
    },
  },
  ta: {
    FMD: {
      name: "கோமாரி நோய் (FMD)",
      guidance:
        "பாதிக்கப்பட்ட கால்நடையை உடனடியாகத் தனிமைப்படுத்தவும். வாய் மற்றும் குளம்புப் புண்களை லேசான பொட்டாசியம் பெர்மாங்கனேட் கரைசலால் சுத்தம் செய்யவும்.",
    },
    Mastitis: {
      name: "மடி வீக்கம் (Mastitis)",
      guidance:
        "பாதிக்கப்பட்ட காம்பில் உள்ள பாலை தனியாக கறந்து அப்புறப்படுத்தவும். வெதுவெதுப்பான ஒத்தடம் கொடுத்து, கொட்டகையை சுத்தமாகவும் உலர்வாகவும் வைக்கவும்.",
    },
    HeatStress: {
      name: "வெப்ப அழுத்தம் (Heat Stress)",
      guidance:
        "கால்நடையை நிழலான காற்றோட்டமான இடத்திற்கு மாற்றவும். குளிர்ந்த சுத்தமான குடிநீர் மற்றும் தாது உப்பு கரைசல் வழங்கவும்.",
    },
    HS: {
      name: "தொண்டை அடைப்பான் நோய் (HS)",
      guidance:
        "தொண்டை வீக்கம் மற்றும் மூச்சுத் திணறலைக் கண்காணிக்கவும். உடனடி கால்நடை மருத்துவர் ஊசி சிகிச்சை அவசியம் — தாமதிக்க வேண்டாம்.",
    },
    PPR: {
      name: "ஆட்டுக் கொல்லி நோய் (PPR)",
      guidance:
        "பாதிக்கப்பட்ட ஆட்டை மந்தையில் இருந்து பிரிக்கவும். மூக்கு/கண் சளியை சுத்தம் செய்து மென்மையான தீவனம் மற்றும் ORS நீர் கொடுக்கவும்.",
    },
    Fever: {
      name: "காய்ச்சல் / உண்ணி காய்ச்சல்",
      guidance:
        "நிழலில் ஓய்வெடுக்க வைக்கவும், சுத்தமான குடிநீர் வழங்கவும், உடலில் உண்ணிகள் உள்ளதா எனப் பரிசோதிக்கவும்.",
    },
    Bloat: {
      name: "செரிமானக் கோளாறு / வயிறு உப்புசம்",
      guidance:
        "ஈரமான பசுந்தீவனத்தைத் தற்காலிகமாக நிறுத்தி உலர் வைக்கோல் கொடுக்கவும்; வயிறு வீங்கினால் உடனே மருத்துவரை அணுகவும்.",
    },
    Respiratory: {
      name: "சுவாசப் பாதை தொற்று",
      guidance:
        "கொட்டகையில் நல்ல காற்றோட்டம் இருப்பதை உறுதி செய்யவும்; தூசி நிறைந்த தீவனத்தைத் தவிர்க்கவும்.",
    },
  },
  te: {
    FMD: {
      name: "గాలికుంటు వ్యాధి (FMD)",
      guidance:
        "వ్యాధి సోకిన పశువును వెంటనే వేరు చేయండి. నోరు మరియు గిట్టల పుండ్లను తేలికపాటి పొటాషియం పర్మాంగనేట్ ద్రావణంతో శుభ్రం చేయండి.",
    },
    Mastitis: {
      name: "పొదుగు వాపు వ్యాధి (Mastitis)",
      guidance:
        "వాపు ఉన్న భాగం నుండి పాలను వేరుగా పిండి పారవేయండి. గోరువెచ్చని కాపడం పెట్టి, పాకను శుభ్రంగా మరియు పొడిగా ఉంచండి.",
    },
    HeatStress: {
      name: "వడదెబ్బ / వేడి ఒత్తిడి (Heat Stress)",
      guidance:
        "పశువును నీడలో మరియు గాలి తగిలే చోట ఉంచండి. చల్లని శుభ్రమైన నీరు మరియు ఎలక్ట్రోలైట్లు అందించండి.",
    },
    HS: {
      name: "గొంతు వాపు వ్యాధి (HS)",
      guidance:
        "గొంతు వాపు మరియు శ్వాస తీసుకోవడంలో ఇబ్బందిని గమనించండి. తక్షణమే పశువైద్యుని ఇంజెక్షన్ చికిత్స అవసరం.",
    },
    PPR: {
      name: "మేకల మశూచి (PPR)",
      guidance:
        "వ్యాధిగ్రస్త మేక/గొర్రెను మంద నుండి వేరు చేయండి. ముక్కు స్రావాలను తుడిచి మృదువైన దాణా మరియు ORS నీరు ఇవ్వండి.",
    },
    Fever: {
      name: "జ్వరం / పిడుగు జ్వరం",
      guidance:
        "నీడలో విశ్రాంతినివ్వండి, తాజా నీరు అందించండి మరియు చర్మంపై పిడుగులు ఉన్నాయో తనిఖీ చేయండి.",
    },
    Bloat: {
      name: "జీర్ణ సమస్య / కడుపు ఉబ్బరం",
      guidance:
        "తడి పచ్చి మేతను తాత్కాలికంగా ఆపి ఎండు గడ్డి వేయండి; పొట్ట ఉబ్బితే వెంటనే వైద్యుడిని సంప్రదించండి.",
    },
    Respiratory: {
      name: "శ్వాసకోశ ఇన్ఫెక్షన్",
      guidance:
        "పాకలో మంచి గాలి ప్రసరణ ఉండేలా చూడండి మరియు దుమ్ము లేని దాణా ఇవ్వండి.",
    },
  },
  hi: {
    FMD: {
      name: "खुरपका-मुँहपका रोग (FMD)",
      guidance:
        "संक्रमित पशु को तुरंत स्वस्थ पशुओं से अलग करें। मुँह और खुर के छालों को हल्के पोटैशियम परमैंगनेट घोल से साफ करें।",
    },
    Mastitis: {
      name: "थनैला रोग (Mastitis)",
      guidance:
        "प्रभावित थन का दूध अलग बर्तन में निकालकर नष्ट करें। हल्की गर्म सिंकाई करें और पशुशाला का बिछावन साफ व सूखा रखें।",
    },
    HeatStress: {
      name: "लू / ताप तनाव (Heat Stress)",
      guidance:
        "पशु को तुरंत छायादार व हवादार स्थान पर ले जाएँ। ठंडा स्वच्छ पानी व इलेक्ट्रोलाइट पिलाएँ और गर्दन व पीठ पर पानी छिड़कें।",
    },
    HS: {
      name: "गलघोंटू रोग (HS)",
      guidance:
        "गले में सूजन और सांस लेने में कठिनाई पर तुरंत ध्यान दें। इसमें पशु चिकित्सक द्वारा शीघ्र एंटीबायोटिक इंजेक्शन आवश्यक है।",
    },
    PPR: {
      name: "बकरी प्लेग (PPR)",
      guidance:
        "प्रभावित बकरी/भेड़ को झुंड से अलग करें। नाक और आँख का स्राव साफ करें तथा नरम दलिया व ORS घोल दें।",
    },
    Fever: {
      name: "तेज़ बुखार / चिचड़ी बुखार",
      guidance:
        "पशु को छाया में आराम दें, स्वच्छ पानी उपलब्ध कराएँ और त्वचा पर चिचड़ियों की जाँच करें।",
    },
    Bloat: {
      name: "पाचन विकार / अफारा",
      guidance:
        "गीला हरा चारा कुछ समय के लिए रोकें और सूखा भूसा दें; पेट फूलने पर तुरंत चिकित्सक से सलाह लें।",
    },
    Respiratory: {
      name: "श्वसन तंत्र संक्रमण",
      guidance:
        "पशुशाला में उचित हवा का प्रवाह बनाए रखें और धूल रहित चारा दें।",
    },
  },
};

function mapAiUrgencyToPortal(u: AiUrgencyLevel): UrgencyLevel {
  if (u === "Emergency") return "SOS";
  if (u === "Consult Vet Soon") return "High";
  return "Routine";
}

function runRuleBasedTriage(body: TriageRequestBody): AiTriageResponse {
  const { animal, symptoms, language, notes, imageBase64 } = body;
  const copy = CONDITION_COPY[language] ?? CONDITION_COPY.en;
  const has = (k: SymptomKey) => symptoms.includes(k);

  const smallRuminant = animal.species === "Goat" || animal.species === "Sheep";
  const predictions: AiConditionPrediction[] = [];
  let urgency: AiUrgencyLevel = "Routine";

  if (has("milkDropUdder")) {
    urgency = has("fever") || has("lossOfAppetite") ? "Emergency" : "Consult Vet Soon";
    predictions.push({
      conditionKey: "Mastitis",
      name: copy.Mastitis.name,
      confidence: "High",
      guidance: copy.Mastitis.guidance,
    });
    predictions.push({
      conditionKey: "Fever",
      name: copy.Fever.name,
      confidence: has("fever") ? "High" : "Moderate",
      guidance: copy.Fever.guidance,
    });
    predictions.push({
      conditionKey: "HeatStress",
      name: copy.HeatStress.name,
      confidence: "Low",
      guidance: copy.HeatStress.guidance,
    });
  } else if (has("limpingHoof") && (has("skinInfection") || has("fever") || has("lossOfAppetite"))) {
    urgency = has("fever") ? "Emergency" : "Consult Vet Soon";
    predictions.push({
      conditionKey: "FMD",
      name: copy.FMD.name,
      confidence: "High",
      guidance: copy.FMD.guidance,
    });
    predictions.push({
      conditionKey: "Fever",
      name: copy.Fever.name,
      confidence: "Moderate",
      guidance: copy.Fever.guidance,
    });
    predictions.push({
      conditionKey: "HeatStress",
      name: copy.HeatStress.name,
      confidence: "Low",
      guidance: copy.HeatStress.guidance,
    });
  } else if (has("coughBreathing")) {
    urgency = has("fever") && has("lossOfAppetite") ? "Emergency" : "Consult Vet Soon";
    if (smallRuminant) {
      predictions.push({
        conditionKey: "PPR",
        name: copy.PPR.name,
        confidence: "High",
        guidance: copy.PPR.guidance,
      });
    } else {
      predictions.push({
        conditionKey: "HS",
        name: copy.HS.name,
        confidence: has("fever") ? "High" : "Moderate",
        guidance: copy.HS.guidance,
      });
    }
    predictions.push({
      conditionKey: "Respiratory",
      name: copy.Respiratory.name,
      confidence: "Moderate",
      guidance: copy.Respiratory.guidance,
    });
    predictions.push({
      conditionKey: "HeatStress",
      name: copy.HeatStress.name,
      confidence: "Low",
      guidance: copy.HeatStress.guidance,
    });
  } else if (has("fever")) {
    urgency = has("lossOfAppetite") || has("skinInfection") ? "Consult Vet Soon" : "Consult Vet Soon";
    predictions.push({
      conditionKey: "Fever",
      name: copy.Fever.name,
      confidence: "High",
      guidance: copy.Fever.guidance,
    });
    predictions.push({
      conditionKey: "HeatStress",
      name: copy.HeatStress.name,
      confidence: "Moderate",
      guidance: copy.HeatStress.guidance,
    });
    predictions.push({
      conditionKey: smallRuminant ? "PPR" : "FMD",
      name: smallRuminant ? copy.PPR.name : copy.FMD.name,
      confidence: "Low",
      guidance: smallRuminant ? copy.PPR.guidance : copy.FMD.guidance,
    });
  } else if (has("skinInfection") || has("limpingHoof")) {
    urgency = "Consult Vet Soon";
    predictions.push({
      conditionKey: "FMD",
      name: copy.FMD.name,
      confidence: "Moderate",
      guidance: copy.FMD.guidance,
    });
    predictions.push({
      conditionKey: "HeatStress",
      name: copy.HeatStress.name,
      confidence: "Low",
      guidance: copy.HeatStress.guidance,
    });
  } else {
    // Only lossOfAppetite or photo-only upload
    urgency = imageBase64 ? "Consult Vet Soon" : "Routine";
    predictions.push({
      conditionKey: "HeatStress",
      name: copy.HeatStress.name,
      confidence: "Moderate",
      guidance: copy.HeatStress.guidance,
    });
    predictions.push({
      conditionKey: "Bloat",
      name: copy.Bloat.name,
      confidence: "Moderate",
      guidance: copy.Bloat.guidance,
    });
  }

  const top = predictions.slice(0, 3);
  const primaryConditionKey = top[0]?.conditionKey ?? "Fever";
  const summaryParts = [
    `Animal: ${animal.name} (${animal.species}, ${animal.breed}, ${animal.age})`,
    `Symptoms: ${symptoms.join(", ") || "Photo uploaded"}`,
    notes ? `Notes: ${notes}` : "",
    `AI Preliminary Top Match: ${top.map((c) => c.name).join(" / ")} [${urgency}]`,
  ].filter(Boolean);

  return {
    source: "rule-based",
    urgency,
    mappedUrgency: mapAiUrgencyToPortal(urgency),
    primaryConditionKey,
    conditions: top,
    summary: summaryParts.join(" | "),
    photoAnalyzed: Boolean(imageBase64),
  };
}

const VALID_CONDITION_KEYS: Set<DiseaseRecord["diseaseKey"]> = new Set([
  "Fever",
  "FMD",
  "Mastitis",
  "HS",
  "BQ",
  "PPR",
  "Bloat",
  "TickFever",
  "HeatStress",
  "Respiratory",
  "Healthy",
]);

async function callGeminiTriage(
  body: TriageRequestBody,
  apiKey: string
): Promise<AiTriageResponse | null> {
  const langName =
    body.language === "ta"
      ? "Tamil (தமிழ்)"
      : body.language === "te"
      ? "Telugu (తెలుగు)"
      : body.language === "hi"
      ? "Hindi (हिन्दी)"
      : "English";

  const promptText = `You are a veterinary triage assistant for PashuCare in India.
Animal: ${body.animal.name}, Species: ${body.animal.species}, Breed: ${body.animal.breed}, Age: ${body.animal.age}.
Observed Symptoms: ${body.symptoms.join(", ") || "None toggled (inspect attached photo)"}.
Farmer Notes: ${body.notes || "None"}.

Respond ONLY with valid JSON (no markdown fences) in this exact schema:
{
  "urgency": "Routine" | "Consult Vet Soon" | "Emergency",
  "primaryConditionKey": "FMD" | "Mastitis" | "HeatStress" | "HS" | "PPR" | "Fever" | "Bloat" | "Respiratory" | "TickFever",
  "conditions": [
    {
      "conditionKey": "FMD" | "Mastitis" | "HeatStress" | "HS" | "PPR" | "Fever" | "Bloat" | "Respiratory" | "TickFever",
      "name": "Condition name written in ${langName}",
      "confidence": "High" | "Moderate" | "Low",
      "guidance": "Brief 1-2 sentence practical care guidance in ${langName}"
    }
  ],
  "summary": "Concise 1-2 sentence clinical summary in ${langName}"
}
Provide 2 to 3 possible conditions sorted by likelihood. Keep guidance safe and preliminary.`;

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [{ text: promptText }];

  if (body.imageBase64 && body.imageBase64.includes(",")) {
    const [header, base64Data] = body.imageBase64.split(",");
    const mimeMatch = header.match(/data:(.*?);base64/);
    const mimeType = mimeMatch?.[1] || "image/jpeg";
    if (base64Data) {
      parts.push({ inlineData: { mimeType, data: base64Data } });
    }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) return null;

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned) as {
    urgency?: AiUrgencyLevel;
    primaryConditionKey?: DiseaseRecord["diseaseKey"];
    conditions?: AiConditionPrediction[];
    summary?: string;
  };

  if (!parsed.urgency || !Array.isArray(parsed.conditions) || parsed.conditions.length === 0) {
    return null;
  }

  const safeUrgency: AiUrgencyLevel =
    parsed.urgency === "Emergency" ||
    parsed.urgency === "Consult Vet Soon" ||
    parsed.urgency === "Routine"
      ? parsed.urgency
      : "Consult Vet Soon";

  const primaryKey: DiseaseRecord["diseaseKey"] =
    parsed.primaryConditionKey && VALID_CONDITION_KEYS.has(parsed.primaryConditionKey)
      ? parsed.primaryConditionKey
      : "Fever";

  return {
    source: "gemini",
    urgency: safeUrgency,
    mappedUrgency: mapAiUrgencyToPortal(safeUrgency),
    primaryConditionKey: primaryKey,
    conditions: parsed.conditions.slice(0, 3),
    summary: parsed.summary || "",
    photoAnalyzed: Boolean(body.imageBase64),
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TriageRequestBody;
    if (!body.animal || (!body.symptoms?.length && !body.imageBase64)) {
      return NextResponse.json(
        { error: "Animal and at least one symptom or photo are required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (apiKey) {
      try {
        const geminiResult = await callGeminiTriage(body, apiKey);
        if (geminiResult) {
          return NextResponse.json(geminiResult);
        }
      } catch {
        // Fall through to deterministic rule-based engine
      }
    }

    const fallbackResult = runRuleBasedTriage(body);
    return NextResponse.json(fallbackResult);
  } catch {
    return NextResponse.json(
      { error: "Failed to run AI triage." },
      { status: 500 }
    );
  }
}
