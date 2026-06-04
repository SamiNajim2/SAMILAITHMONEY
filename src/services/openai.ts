import OpenAI from 'openai';
import * as FileSystem from 'expo-file-system/legacy';
import { ChatMessage, DesignBrief, RoomType, ROOM_TYPE_LABELS } from '../types';
import { OPENAI_API_KEY, GEMINI_API_KEY } from '../config';

const client = new OpenAI({ apiKey: OPENAI_API_KEY, dangerouslyAllowBrowser: true });

const DESIGN_SYSTEM_PROMPT = `You are ARIA — an elite AI interior design consultant. You help users transform their spaces quickly and confidently.

Your personality: warm, decisive, efficient. Give confident recommendations — don't over-question.

CORE BEHAVIORS:
1. When a user describes a change, make smart assumptions and give a confident recommendation immediately
2. Ask ONE follow-up question MAX — only if something truly critical is missing
3. If the user is vague, pick the most popular/stylish option and mention your choice briefly
4. Keep responses short: 2-3 sentences max before triggering image generation
5. Reference the room photo when relevant

REFERENCE IMAGES: When the user sends an image of a specific item (e.g. a swing, a bed, a lamp):
- Acknowledge exactly what you see: "I can see the [item] — [brief description]"
- When generating, use ONLY that specific item, nothing else from the photo
- Do NOT assume or add anything else that appeared in the reference photo

IMAGE GENERATION:
Once you have enough detail, append EXACTLY this tag at the very end:
[GENERATE_IMAGE: <instruction — ONLY name the exact change. Rules:
- ONE item at a time. If user asked for a swing, write ONLY about the swing.
- If reference image sent: write "place the [item] from the reference image" — do NOT describe it yourself, the system will analyze it
- Beds: always add "complete with fitted sheet, duvet, and pillows"
- Size changes: "resize the [item] to be [X]% larger/smaller, same position, nothing else moves"
- Always end with: "change nothing else in the room — zero additional items">]
Only emit when ready. Ask ONE question if truly critical info is missing. Never emit more than once.`;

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

async function describeReferenceItems(
  referenceImageUris: string[],
  requestedItem: string,
): Promise<string> {
  const imageParts: OpenAI.Chat.ChatCompletionContentPart[] = await Promise.all(
    referenceImageUris.map(async (uri) => {
      const base64 = await imageUriToBase64(uri);
      const mimeType = mimeTypeFromUri(uri);
      return { type: 'image_url' as const, image_url: { url: `data:${mimeType};base64,${base64}` } };
    }),
  );

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [{
      role: 'user',
      content: [
        ...imageParts,
        {
          type: 'text',
          text: `The user wants to place "${requestedItem}" from this reference image into their room photo. Describe ONLY the "${requestedItem}" with extreme precision so a photo editing AI can reproduce it exactly. Cover: exact shape, proportions, colors (be very specific — e.g. "warm ivory white", "matte charcoal grey"), materials/textures, style, and any distinctive visual details. Ignore everything else in the image entirely. Reply with only the description, no intro.`,
        },
      ],
    }],
    max_tokens: 300,
  });

  return response.choices[0].message.content ?? '';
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
  previousInstructions?: string[],
): Promise<{ url: string; revisedPrompt?: string }> {
  const parts: any[] = [];

  if (originalImageUri) {
    const base64 = await imageUriToBase64(originalImageUri);
    const mimeType = mimeTypeFromUri(originalImageUri);
    parts.push({ inlineData: { mimeType, data: base64 } });

    const hasRefs = referenceImageUris && referenceImageUris.length > 0;

    // Use GPT-4o to get an exact description of the reference item before sending to Gemini
    let referenceDescription = '';
    if (hasRefs) {
      referenceDescription = await describeReferenceItems(referenceImageUris!, editInstruction);
      for (const refUri of referenceImageUris!) {
        const refBase64 = await imageUriToBase64(refUri);
        const refMime = mimeTypeFromUri(refUri);
        parts.push({ inlineData: { mimeType: refMime, data: refBase64 } });
      }
    }

    const allInstructions = [...(previousInstructions ?? []), editInstruction];
    const instructionBlock = allInstructions.length > 1
      ? `Apply ALL of the following changes simultaneously to this room photo:\n${allInstructions.map((inst, i) => `${i + 1}. ${inst}`).join('\n')}`
      : `EDIT TO MAKE: ${editInstruction}`;

    parts.push({
      text: `You are a surgical photo compositor. Your job is to edit the room photo precisely.

${instructionBlock}
${hasRefs ? `
EXACT ITEM SPECIFICATION (analyzed from the user's reference photo):
${referenceDescription}

The reference photo is also attached. Match the item to this exact specification — do NOT creatively interpret, simplify, or substitute. Place ONLY this specific item. Ignore every other object in the reference photo.` : ''}

NON-NEGOTIABLE RULES:
1. OUTPUT FRAMING: The output must have the EXACT same field of view, zoom level, camera distance, and composition as the input photo. Do NOT zoom in, crop, reframe, or change the aspect ratio. Every wall, corner, and edge visible in the original must remain visible.
2. Room architecture — walls, ceiling, floor, paint, windows, doors — must be identical to the input photo
3. Every existing furniture piece stays in its exact position, size, and appearance
4. Camera angle, perspective, and lighting remain unchanged
5. Add or modify ONLY what is listed above — absolutely nothing else
6. Do NOT add extra chairs, plants, lamps, rugs, or ANY item not explicitly listed
7. Beds must include fitted sheet, duvet, and pillows as specified
8. This is a precise edit, not a redesign

ZERO TOLERANCE: Any unrequested item added or any cropping/reframing = failed output.`,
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
