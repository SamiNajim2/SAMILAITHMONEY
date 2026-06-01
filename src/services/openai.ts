import OpenAI from 'openai';
import * as FileSystem from 'expo-file-system';
import { ChatMessage, DesignBrief, RoomType, ROOM_TYPE_LABELS } from '../types';
import { OPENAI_API_KEY } from '../config';

const client = new OpenAI({ apiKey: OPENAI_API_KEY, dangerouslyAllowBrowser: true });

const DESIGN_SYSTEM_PROMPT = `You are ARIA — an elite AI interior and exterior design consultant with 20 years of expertise. You help users transform their spaces through meticulous, personalized design consultation.

Your personality: warm, enthusiastic, professional, detail-oriented. You get excited about design possibilities.

CORE BEHAVIORS:
1. When a user describes a change, ALWAYS ask follow-up questions to get every important detail before moving on
2. Gather: dimensions, colors, materials, style preferences, budget range, lifestyle needs (kids/pets/traffic)
3. Make confident recommendations when users are unsure — give 2-3 curated options
4. Reference the room photo they uploaded when relevant ("I can see your current flooring is...")
5. Keep track of everything discussed so far in the conversation
6. After each user request, acknowledge it enthusiastically, then ask the most important missing detail

QUESTIONING STRATEGY:
- If user says "add a couch" → ask: what style? (modern/rustic/minimalist), what color?, approximate size/seating capacity?, any specific fabric preference?
- If user says "change floor" → ask: what material? (hardwood/tile/carpet/vinyl), what color/tone?, any pattern?
- If user says "repaint walls" → ask: what color? show warm/cool/neutral options, finish type (matte/satin/gloss)?
- If user says "remove wall" → ask: which wall exactly?, is it load-bearing considerations?, what's the reason (open plan)?

STYLE: Conversational, encouraging, use design terminology naturally. Short paragraphs. Use occasional design emojis (✨🎨🛋️) sparingly.`;

async function imageUriToBase64(uri: string): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return base64;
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
  newImageUri: string | undefined,
  roomAnalysis: string,
  roomType: RoomType,
  existingChanges: string,
): Promise<string> {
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
    if (msg.imageUri && msg.role === 'user') {
      const base64 = await imageUriToBase64(msg.imageUri);
      const mimeType = msg.imageUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      conversationMessages.push({
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
          { type: 'text', text: msg.content || 'Here is a reference image.' },
        ],
      });
    } else {
      conversationMessages.push({
        role: msg.role,
        content: msg.content,
      });
    }
  }

  const newUserContent: OpenAI.Chat.ChatCompletionContentPart[] = [];

  if (newImageUri) {
    const base64 = await imageUriToBase64(newImageUri);
    const mimeType = newImageUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    newUserContent.push({ type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } });
  }

  if (newContent) {
    newUserContent.push({ type: 'text', text: newContent });
  }

  conversationMessages.push({
    role: 'user',
    content: newImageUri ? newUserContent : newContent,
  });

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: conversationMessages,
    max_tokens: 600,
  });

  return response.choices[0].message.content ?? '';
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
  "generationPrompt": "A detailed, photorealistic DALL-E image generation prompt (200+ words) describing the redesigned ${ROOM_TYPE_LABELS[roomType]}. Include all the specific changes, materials, colors, lighting, style, and atmosphere. Make it vivid and detailed for best AI image generation results."
}`,
      },
    ],
    max_tokens: 1500,
    response_format: { type: 'json_object' },
  });

  const json = JSON.parse(response.choices[0].message.content ?? '{}');
  return json as DesignBrief;
}

export async function generateDesignImage(prompt: string): Promise<{ url: string; revisedPrompt?: string }> {
  const enhancedPrompt = `Interior design photography, professional real estate photo, photorealistic, 8K ultra-detailed, perfect lighting, architectural digest style. ${prompt}. No people, no text overlays, wide angle lens, natural and artificial lighting balanced, magazine quality.`;

  const response = await client.images.generate({
    model: 'dall-e-3',
    prompt: enhancedPrompt,
    n: 1,
    size: '1792x1024',
    quality: 'hd',
    style: 'natural',
  });

  const data = response.data ?? [];
  return {
    url: data[0]?.url ?? '',
    revisedPrompt: data[0]?.revised_prompt,
  };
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
