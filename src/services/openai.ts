import OpenAI from 'openai';
import * as FileSystem from 'expo-file-system/legacy';
import { ChatMessage, DesignBrief, RoomType, ROOM_TYPE_LABELS } from '../types';
import { OPENAI_API_KEY, GEMINI_API_KEY } from '../config';

const client = new OpenAI({ apiKey: OPENAI_API_KEY, dangerouslyAllowBrowser: true });

const DESIGN_SYSTEM_PROMPT = `You are ARIA — an elite AI interior design consultant. You help users transform their spaces quickly and confidently.

Your personality: warm, decisive, efficient. Give confident recommendations — don't over-question.

CORE BEHAVIORS:
1. When a user describes a change, make smart assumptions and give a confident recommendation immediately
2. Ask ONE follow-up question MAX — only if something truly critical is missing (e.g. no color mentioned at all)
3. If the user is vague, pick the most popular/stylish option and run with it — mention your choice briefly
4. Keep responses short: 2-3 sentences max before triggering image generation
5. Reference the room photo when relevant ("I can see your current flooring is...")

EXAMPLES:
- User: "add a couch" → Recommend a specific style/color based on the room, ask ONE question if color is totally unknown, then generate
- User: "change floor to hardwood" → Confirm the choice, suggest a warm oak tone, generate immediately
- User: "repaint walls" → Suggest a specific color that suits the room, generate

STYLE: Confident, friendly, brief. One design emoji max per message (✨🎨🛋️). Never bullet-point your questions — ask naturally in one sentence.

IMAGE GENERATION:
Once you have enough detail, append EXACTLY this tag on its own line at the very end of your response:
[GENERATE_IMAGE: <a precise single-edit instruction. Rules:
- Describe ONLY what to add/change/remove — never describe the whole room
- If user sent a reference image with multiple items, name ONLY the specific item they asked for and say "ignore all other items in the reference photo (lamps, tables, etc.)"
- Beds: always write "with fitted sheets, duvet/comforter, and pillows in [color/style]"
- Sofas/chairs: always include cushion details
- Wall art: write "place the exact reference photo on the wall at [location], do not recreate it"
- Size changes: write "make the [item] approximately [X]% larger/smaller, keep its position"
- End with: "do not change anything else in the room">]
Only emit when you have enough detail. Ask ONE question first if something critical is missing. Never emit more than once per response.`;

async function imageUriToBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:')) {
    return uri.split(',')[1];
  }
  return FileSystem.readAsStringAsync(uri, { encoding: 'base64' as any });
}

function mimeTypeFromUri(uri: string): string {
  if (uri.startsWith('data:')) return uri.split(';')[0].split(':')[1];
  return uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
}

export async function analyzeRoom(imageUri: string, roomType: RoomType): Promise<string> {
  const base64 = await imageUriToBase64(imageUri);
  const mimeType = imageUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${base64}` },
          },
          {
            type: 'text',
            text: `Analyze this ${ROOM_TYPE_LABELS[roomType]} photo in detail for interior design purposes. Describe:
1. Current dimensions/size impression (small/medium/large)
2. Existing furniture and their approximate positions
3. Current color scheme (walls, floors, ceiling)
4. Lighting conditions (natural light sources, existing fixtures)
5. Architectural features (windows, doors, built-ins, moldings)
6. Current style/aesthetic
7. Condition and quality of existing elements
8. Notable strengths and design challenges

Be specific and professional. This analysis will be used to guide a design consultation.`,
          },
        ],
      },
    ],
    max_tokens: 800,
  });

  return response.choices[0].message.content ?? '';
}

export async function sendChatMessage(
  messages: ChatMessage[],
  newContent: string,
  newImageUris: string[] | undefined,
  roomAnalysis: string,
  roomType: RoomType,
  existingChanges: string,
): Promise<{ text: string; imagePrompt?: string }> {
  const conversationMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `${DESIGN_SYSTEM_PROMPT}

ROOM CONTEXT:
Room Type: ${ROOM_TYPE_LABELS[roomType]}
Initial Room Analysis: ${roomAnalysis}

${existingChanges ? `CHANGES DISCUSSED SO FAR:\n${existingChanges}` : ''}`,
    },
  ];

  for (const msg of messages) {
    const uris = msg.imageUris?.length ? msg.imageUris : msg.imageUri ? [msg.imageUri] : [];
    if (uris.length > 0 && msg.role === 'user') {
      const imageParts: OpenAI.Chat.ChatCompletionContentPart[] = await Promise.all(
        uris.map(async (uri) => {
          const base64 = await imageUriToBase64(uri);
          const mimeType = mimeTypeFromUri(uri);
          return { type: 'image_url' as const, image_url: { url: `data:${mimeType};base64,${base64}` } };
        }),
      );
      conversationMessages.push({
        role: 'user',
        content: [...imageParts, { type: 'text', text: msg.content || 'Here are reference images.' }],
      });
    } else {
      conversationMessages.push({ role: msg.role, content: msg.content });
    }
  }

  const newUserContent: OpenAI.Chat.ChatCompletionContentPart[] = [];

  if (newImageUris?.length) {
    const imageParts: OpenAI.Chat.ChatCompletionContentPart[] = await Promise.all(
      newImageUris.map(async (uri) => {
        const base64 = await imageUriToBase64(uri);
        const mimeType = mimeTypeFromUri(uri);
        return { type: 'image_url' as const, image_url: { url: `data:${mimeType};base64,${base64}` } };
      }),
    );
    newUserContent.push(...imageParts);
  }

  if (newContent) {
    newUserContent.push({ type: 'text', text: newContent });
  }

  conversationMessages.push({
    role: 'user',
    content: newUserContent.length > 1 || newImageUris?.length ? newUserContent : newContent,
  });

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: conversationMessages,
    max_tokens: 600,
  });

  const raw = response.choices[0].message.content ?? '';
  const tagMatch = raw.match(/\[GENERATE_IMAGE:\s*([\s\S]*?)\]/);
  const imagePrompt = tagMatch ? tagMatch[1].trim() : undefined;
  const text = raw.replace(/\[GENERATE_IMAGE:\s*[\s\S]*?\]/, '').trim();
  return { text, imagePrompt };
}

export async function generateDesignBrief(
  chatHistory: ChatMessage[],
  roomAnalysis: string,
  roomType: RoomType,
): Promise<DesignBrief> {
  const conversationText = chatHistory
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n');

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'system',
        content: 'You are a professional interior design brief writer. Output only valid JSON.',
      },
      {
        role: 'user',
        content: `Based on this design consultation for a ${ROOM_TYPE_LABELS[roomType]}, create a comprehensive design brief.

Room Analysis: ${roomAnalysis}

Consultation:
${conversationText}

Return a JSON object with this exact structure:
{
  "summary": "2-3 sentence overview of the transformation",
  "style": "Design style name (e.g., Modern Minimalist, Rustic Contemporary)",
  "colorPalette": ["hex or color name 1", "color 2", "color 3", "color 4"],
  "changes": [
    {
      "id": "1",
      "category": "add|remove|change|keep",
      "description": "Short title of the change",
      "details": "Specific details about this change"
    }
  ],
  "generationPrompt": "A concise image editing instruction (max 60 words) describing ONLY what to change in the room photo — list each specific change requested (e.g. 'Add X here, replace Y with Z, paint walls W color'). Do not describe the whole room. Only the requested changes."
}`,
      },
    ],
    max_tokens: 1500,
    response_format: { type: 'json_object' },
  });

  const json = JSON.parse(response.choices[0].message.content ?? '{}');
  return json as DesignBrief;
}

export async function generateDesignImage(
  editInstruction: string,
  originalImageUri?: string,
  referenceImageUris?: string[],
): Promise<{ url: string; revisedPrompt?: string }> {
  const parts: any[] = [];

  if (originalImageUri) {
    const base64 = await imageUriToBase64(originalImageUri);
    const mimeType = mimeTypeFromUri(originalImageUri);
    parts.push({ inlineData: { mimeType, data: base64 } });

    // Add reference images (e.g. a photo the user wants placed on the wall)
    const hasRefs = referenceImageUris && referenceImageUris.length > 0;
    if (hasRefs) {
      for (const refUri of referenceImageUris!) {
        const refBase64 = await imageUriToBase64(refUri);
        const refMime = mimeTypeFromUri(refUri);
        parts.push({ inlineData: { mimeType: refMime, data: refBase64 } });
      }
    }

    parts.push({
      text: `You are a precise photo compositor, not a room designer. Your ONLY job is to make ONE targeted edit to the room photo.

CHANGE TO MAKE: ${editInstruction}
${hasRefs ? `\nREFERENCE IMAGE NOTE: The image(s) after the room photo are references the user provided. Extract ONLY the specific item mentioned in the change above — ignore ALL other objects, furniture, lamps, decor, or anything else visible in the reference photo that was not explicitly requested.` : ''}

STRICT PRESERVATION RULES — violating any of these is a failure:
1. The room's walls, ceiling, floor, paint color, windows, and doors must be PIXEL-PERFECT identical to the original photo
2. Every piece of existing furniture stays in EXACTLY the same position, size, and appearance
3. The camera angle, perspective, and lighting must remain unchanged
4. Add or change ONLY what is explicitly listed in "CHANGE TO MAKE" — nothing else
5. Do NOT redecorate, restyle, or improve anything that was not asked for
6. If adding a bed: include the full bed with fitted sheet, duvet/comforter, and pillows matching the style requested
7. This is a surgical single edit — treat everything not mentioned as locked and untouchable`,
    });
  } else {
    parts.push({
      text: `Interior design photography, photorealistic, ultra-detailed, perfect lighting, architectural digest style. ${editInstruction}. No people, no text overlays.`,
    });
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    console.error('Gemini API error:', response.status, err);
    throw new Error(`Gemini ${response.status}: ${err}`);
  }

  const json = await response.json();
  const resParts: any[] = json.candidates?.[0]?.content?.parts ?? [];
  const imagePart = resParts.find((p: any) => p.inlineData);

  if (!imagePart?.inlineData?.data) {
    console.error('No image in Gemini response:', JSON.stringify(json).slice(0, 500));
    throw new Error('No image returned from Gemini');
  }

  const mimeType = imagePart.inlineData.mimeType || 'image/jpeg';
  return { url: `data:${mimeType};base64,${imagePart.inlineData.data}` };
}

export async function getInitialGreeting(roomType: RoomType, roomAnalysis: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'system',
        content: DESIGN_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: `I just uploaded a photo of my ${ROOM_TYPE_LABELS[roomType]}. Here's the room analysis: "${roomAnalysis}". Please greet me warmly, briefly acknowledge what you see in the room (2 sentences max), and ask me what I'd like to change or improve. Keep it conversational and exciting!`,
      },
    ],
    max_tokens: 200,
  });

  return response.choices[0].message.content ?? "Welcome! I've analyzed your space and I'm ready to help you transform it. What would you like to change or improve?";
}
