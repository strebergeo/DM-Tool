import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface NpcEnhancePayload {
  name?: string;
  race?: string;
  role?: string;
  gender?: string;
  age?: string;
  appearance?: string;
  clothing?: string;
  distinctiveFeature?: string;
  background?: string;
  personality?: string;
  artStyle?: string;
}

function cleanField(value: unknown, maxLen = 280): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

app.post('/api/npc-enhance', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as NpcEnhancePayload;
    const name = cleanField(body.name, 80);
    const race = cleanField(body.race, 80);
    const role = cleanField(body.role, 80);
    const gender = cleanField(body.gender, 40);
    const age = cleanField(body.age, 40);
    const appearance = cleanField(body.appearance, 400);
    const clothing = cleanField(body.clothing, 240);
    const distinctiveFeature = cleanField(body.distinctiveFeature, 200);
    const background = cleanField(body.background, 400);
    const personality = cleanField(body.personality, 240);
    const artStyle = cleanField(body.artStyle, 120) || 'Painterly dark fantasy character portrait';

    if (!race && !appearance && !background) {
      res.status(400).json({ error: 'Bitte mindestens Rasse, Aussehen oder Hintergrund angeben.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY ist nicht konfiguriert. Der lokale Prompt-Generator funktioniert weiterhin vollständig.',
      });
      return;
    }

    const prompt = [
      'Erstelle eine atmosphärische D&D-5e-Spielleiter-Ausarbeitung für diesen NSC und einen präzisen englischen Bildgenerierungs-Prompt.',
      `Name: ${name || 'Unbekannt'}`,
      `Rasse: ${race || 'Mensch'}`,
      `Rolle/Beruf: ${role || 'Abenteurer'}`,
      `Geschlecht/Alter: ${gender || 'Beliebig'}, ${age || 'Erwachsen'}`,
      `Aussehen: ${appearance}`,
      `Kleidung & Ausrüstung: ${clothing}`,
      `Besonderes Merkmal: ${distinctiveFeature}`,
      `Hintergrund: ${background}`,
      `Persönlichkeit: ${personality}`,
      `Gewünschter Bildstil: ${artStyle}`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'Du bist ein erfahrener deutscher D&D-5e-Spielleiter. Antworte strikt im vorgegebenen JSON-Schema. Die Spielleiter-Texte sind auf prägnantem Deutsch, der imagePrompt ist auf detailliertem Englisch für spätere KI-Bildgenerierung (Beleuchtung, Kameraausschnitt, Texturen, Kleidung, Rasse, Pose, Stil).',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            imagePrompt: {
              type: Type.STRING,
              description: 'Detailed English image generation prompt incorporating race, appearance, clothing, lighting, and art style.',
            },
            dialogueHook: {
              type: Type.STRING,
              description: 'Ein charakteristischer Begrüßungssatz des NSC auf Deutsch.',
            },
            secretHook: {
              type: Type.STRING,
              description: 'Ein konkreter Quest- oder Geheimnis-Aufhänger für die Spielrunde auf Deutsch.',
            },
            roleplayTip: {
              type: Type.STRING,
              description: 'Kurzer Hinweis zu Mimik, Stimme oder Tick für den Spielleiter auf Deutsch.',
            },
          },
          required: ['imagePrompt', 'dialogueHook', 'secretHook', 'roleplayTip'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText) as {
      imagePrompt: string;
      dialogueHook: string;
      secretHook: string;
      roleplayTip: string;
    };

    res.json(parsed);
  } catch (err) {
    console.error('Error in /api/npc-enhance:', err);
    res.status(500).json({
      error: 'Die KI-Verfeinerung konnte gerade nicht ausgeführt werden.',
    });
  }
});

app.post('/api/dm-generate-monster', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as { prompt?: string };
    const promptText = cleanField(body.prompt, 400);

    if (!promptText) {
      res.status(400).json({ error: 'Bitte beschreibe das gewünschte Monster.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY ist nicht konfiguriert. Bitte prüfe Settings > Secrets.',
      });
      return;
    }

    const systemPrompt = [
      'Du bist ein erfahrener D&D 5e Spielleiter und Spieleentwickler. Erstelle ein vollständiges, regelkonformes D&D 5e Monster basierend auf der Beschreibung des Nutzers.',
      'Antworte ausschließlich im vorgegebenen JSON-Schema auf Deutsch (außer dem imagePrompt, welcher auf Detailliertem Englisch für externe Bildgeneratoren sein muss).',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Erstelle ein D&D 5e Monster für: "${promptText}"`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Name des Monsters auf Deutsch' },
            size: { type: Type.STRING, description: 'Winzig, Klein, Mittel, Groß, Riesig oder Gigantisch' },
            type: { type: Type.STRING, description: 'Kreaturentyp z.B. Untoter, Ungeheuer, Humanoid' },
            alignment: { type: Type.STRING, description: 'Gesinnung z.B. neutral böse' },
            ac: { type: Type.INTEGER, description: 'Rüstungsklasse (Zahl)' },
            acNote: { type: Type.STRING, description: 'Notiz zur RK z.B. natürliche Rüstung' },
            hp: { type: Type.INTEGER, description: 'Durchschnittliche Trefferpunkte (Zahl)' },
            hpFormula: { type: Type.STRING, description: 'TP-Formel z.B. 5W8+10' },
            speed: { type: Type.STRING, description: 'Bewegungsrate z.B. 9 m, Fliegen 12 m' },
            str: { type: Type.INTEGER, description: 'Stärke Wert 1-30' },
            dex: { type: Type.INTEGER, description: 'Geschicklichkeit Wert 1-30' },
            con: { type: Type.INTEGER, description: 'Konstitution Wert 1-30' },
            int: { type: Type.INTEGER, description: 'Intelligenz Wert 1-30' },
            wis: { type: Type.INTEGER, description: 'Weisheit Wert 1-30' },
            cha: { type: Type.INTEGER, description: 'Charisma Wert 1-30' },
            savingThrows: { type: Type.STRING, description: 'Rettungswürfe z.B. GES +4, WEI +2' },
            skills: { type: Type.STRING, description: 'Fertigkeiten z.B. Heimlichkeit +4, Wahrnehmung +3' },
            senses: { type: Type.STRING, description: 'Sinne z.B. Dunkelsicht 18 m, Passive Wahrnehmung 13' },
            languages: { type: Type.STRING, description: 'Sprachen z.B. Gemeinsprache, Tiefenr&uuml;ssisch' },
            cr: { type: Type.STRING, description: 'Herausforderungsgrad z.B. 2 oder 1/4' },
            xp: { type: Type.INTEGER, description: 'Erfahrungspunkte (Zahl)' },
            traits: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ['name', 'description'],
              },
            },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  attackBonus: { type: Type.INTEGER },
                  damageDice: { type: Type.STRING },
                  damageType: { type: Type.STRING },
                },
                required: ['name', 'description'],
              },
            },
            tactics: { type: Type.STRING, description: 'Taktik und Verhalten im Kampf' },
            imagePrompt: { type: Type.STRING, description: 'Detailed English image generation prompt for Midjourney/DALL-E.' },
          },
          required: [
            'name',
            'size',
            'type',
            'alignment',
            'ac',
            'hp',
            'hpFormula',
            'speed',
            'str',
            'dex',
            'con',
            'int',
            'wis',
            'cha',
            'senses',
            'languages',
            'cr',
            'xp',
            'traits',
            'actions',
            'imagePrompt',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Error in /api/dm-generate-monster:', err);
    res.status(500).json({ error: 'Das Monster konnte nicht erstellt werden.' });
  }
});

app.post('/api/dm-generate-spell', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as { prompt?: string };
    const promptText = cleanField(body.prompt, 400);

    if (!promptText) {
      res.status(400).json({ error: 'Bitte beschreibe den gewünschten Zauber.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY ist nicht konfiguriert. Bitte prüfe Settings > Secrets.',
      });
      return;
    }

    const systemPrompt = [
      'Du bist ein erfahrener D&D 5e Spielleiter und Spieleentwickler. Erstelle einen vollständigen, regelkonformen D&D 5e Zauber basierend auf der Beschreibung des Nutzers.',
      'Antworte ausschließlich im vorgegebenen JSON-Schema auf Deutsch (außer dem imagePrompt auf Englisch).',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Erstelle einen D&D 5e Zauber für: "${promptText}"`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Name des Zaubers auf Deutsch' },
            level: { type: Type.INTEGER, description: 'Grad des Zaubers 0 bis 9 (0 = Zaubertrick)' },
            school: {
              type: Type.STRING,
              description: 'Magieschule: Bannmagie, Beschwörung, Erkenntnismagie, Hervorrufung, Illusion, Nekromantie, Verzauberung oder Verwandlung',
            },
            castingTime: { type: Type.STRING, description: 'Zeitaufwand z.B. 1 Aktion oder 1 Bonusaktion' },
            range: { type: Type.STRING, description: 'Reichweite z.B. 18 m oder Berührung' },
            components: { type: Type.STRING, description: 'Komponenten z.B. V, G oder V, G, M' },
            material: { type: Type.STRING, description: 'Materialkomponente falls vorhanden' },
            duration: { type: Type.STRING, description: 'Wirkungsdauer z.B. Sofort oder 1 Minute' },
            concentration: { type: Type.BOOLEAN, description: 'Ob Konzentration erforderlich ist' },
            ritual: { type: Type.BOOLEAN, description: 'Ob als Ritual wirkbar' },
            classes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Klassen z.B. ["Magier", "Hexenmeister"]',
            },
            description: { type: Type.STRING, description: 'Vollständige Zauberbeschreibung und Wirkung' },
            higherLevels: { type: Type.STRING, description: 'Wirkung auf höheren Graden falls zutreffend' },
            diceFormula: { type: Type.STRING, description: 'Standard-Schadens oder Heilungsformel z.B. 3W6' },
            imagePrompt: { type: Type.STRING, description: 'Detailed English image generation prompt for Midjourney/DALL-E.' },
          },
          required: [
            'name',
            'level',
            'school',
            'castingTime',
            'range',
            'components',
            'duration',
            'concentration',
            'ritual',
            'classes',
            'description',
            'imagePrompt',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Error in /api/dm-generate-spell:', err);
    res.status(500).json({ error: 'Der Zauber konnte nicht erstellt werden.' });
  }
});

interface DmChatTurnPayload {
  role?: unknown;
  text?: unknown;
}

interface DmChatPayload {
  messages?: unknown;
  campaignContext?: unknown;
}

app.post('/api/dm-chat', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as DmChatPayload;
    const rawMessages = Array.isArray(body.messages)
      ? (body.messages as DmChatTurnPayload[])
      : [];

    const cleanedMessages = rawMessages
      .filter(
        (m) =>
          (m?.role === 'user' || m?.role === 'model') &&
          typeof m?.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-24)
      .map((m) => ({
        role: m.role as 'user' | 'model',
        text: (m.text as string).trim().slice(0, 4000),
      }));

    const latest = cleanedMessages[cleanedMessages.length - 1];
    if (!latest || latest.role !== 'user') {
      res.status(400).json({ error: 'Bitte eine gültige Frage eingeben.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY ist nicht konfiguriert. Bitte prüfe deinen API-Schlüssel in Settings > Secrets.',
      });
      return;
    }

    const campaignContext = cleanField(body.campaignContext, 2500);
    const systemInstruction = [
      'Du bist ein erfahrener, hilfsbereiter deutscher Dungeons & Dragons 5e Spielleiter-Assistent (DM-Assistent) im Tool „Meisterschirm“.',
      'Beantworte Regelfragen präzise nach D&D 5e (RAW & praxisnahe Spielleiter-Tipps), hilf beim Prüfen von Zaubern, Zuständen, Begegnungen, NSCs und Improvisation.',
      'Formatiere Antworten übersichtlich mit kurzen Absätzen, Aufzählungen und fettgedruckten Schlüsselbegriffen. Antworte auf Deutsch, sofern nicht ausdrücklich anders gewünscht.',
      campaignContext
        ? `Aktueller Kampagnen-Kontext (nur nutzen, wenn für die Frage relevant):\n${campaignContext}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const priorTurns = cleanedMessages.slice(0, -1);
    const history = priorTurns.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const chat = ai.chats.create({
      model: 'gemini-4-hydrogen',
      config: { systemInstruction },
      history,
    });

    const stream = await chat.sendMessageStream({ message: latest.text });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    for await (const chunk of stream) {
      const text = chunk.text ?? '';
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: unknown) {
    console.error('Error in /api/dm-chat:', err);
    const status =
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;

    let message = 'Die Gemini-Anfrage konnte nicht verarbeitet werden.';
    if (status === 400 || status === 403) {
      message =
        'Der Gemini-API-Schlüssel ist ungültig oder hat keine Berechtigung (bitte in Settings > Secrets prüfen).';
    } else if (status === 429) {
      message =
        'Das Anfrage-Kontingent für die Gemini-API ist aktuell erschöpft. Bitte kurz warten und erneut versuchen.';
    }

    if (!res.headersSent) {
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    } else {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  }
});

app.post('/api/openai-chat', async (req: Request, res: Response) => {
  try {
    const { apiKey, messages, model = 'gpt-4o-mini' } = req.body || {};
    const key = (apiKey || process.env.OPENAI_API_KEY)?.trim();
    if (!key) {
      res.status(401).json({ error: 'Bitte gib deinen OpenAI API-Schlüssel an oder nutze den kostenlosen Modus.' });
      return;
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'Du bist ein erfahrener, hilfsbereiter deutscher Dungeons & Dragons 5e Spielleiter-Assistent im Tool Meisterschirm.',
          },
          ...(Array.isArray(messages) ? messages : []),
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      res.status(response.status).json({ error: `OpenAI API Fehler: ${errText}` });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const reader = response.body?.getReader();
    if (!reader) {
      res.status(500).json({ error: 'Keine Antwort von OpenAI Stream.' });
      return;
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const dataStr = trimmed.slice(5).trim();
        if (dataStr === '[DONE]') {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          continue;
        }
        try {
          const json = JSON.parse(dataStr);
          const text = json.choices?.[0]?.delta?.content || '';
          if (text) {
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        } catch {
          // ignore
        }
      }
    }
    res.end();
  } catch (err: any) {
    console.error('Error in /api/openai-chat:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err?.message || 'OpenAI Chat Fehler' });
    }
  }
});

app.post('/api/openai-generate-monster', async (req: Request, res: Response) => {
  try {
    const { apiKey, prompt, model = 'gpt-4o-mini' } = req.body || {};
    const key = (apiKey || process.env.OPENAI_API_KEY)?.trim();
    if (!key) {
      res.status(401).json({ error: 'Bitte gib deinen OpenAI API-Schlüssel an.' });
      return;
    }

    const promptText = cleanField(prompt, 400);
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'Du bist ein D&D 5e Experte. Antworte als JSON-Objekt mit den Feldern: name, size, type, alignment, ac (Zahl), acNote, hp (Zahl), hpFormula, speed, str (Zahl), dex (Zahl), con (Zahl), int (Zahl), wis (Zahl), cha (Zahl), savingThrows, skills, senses, languages, cr, xp (Zahl), traits (Array von {name, description}), actions (Array von {name, description, attackBonus, damageDice, damageType}), tactics, imagePrompt.',
          },
          { role: 'user', content: `Erstelle ein D&D 5e Monster für: "${promptText}". Alle Texte auf Deutsch außer imagePrompt auf Englisch.` },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      res.status(response.status).json({ error: `OpenAI API Fehler: ${errText}` });
      return;
    }

    const json = await response.json();
    const content = json.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    res.json(parsed);
  } catch (err: any) {
    console.error('Error in /api/openai-generate-monster:', err);
    res.status(500).json({ error: err?.message || 'Monster-Generierung fehlgeschlagen.' });
  }
});

app.post('/api/openai-generate-spell', async (req: Request, res: Response) => {
  try {
    const { apiKey, prompt, model = 'gpt-4o-mini' } = req.body || {};
    const key = (apiKey || process.env.OPENAI_API_KEY)?.trim();
    if (!key) {
      res.status(401).json({ error: 'Bitte gib deinen OpenAI API-Schlüssel an.' });
      return;
    }

    const promptText = cleanField(prompt, 400);
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'Du bist ein D&D 5e Experte. Antworte als JSON-Objekt mit den Feldern: name, level (Zahl), school, castingTime, range, components, material, duration, concentration (Boolean), ritual (Boolean), classes (Array von Strings), description, higherLevels, diceFormula, imagePrompt.',
          },
          { role: 'user', content: `Erstelle einen D&D 5e Zauber für: "${promptText}". Alle Texte auf Deutsch außer imagePrompt auf Englisch.` },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      res.status(response.status).json({ error: `OpenAI API Fehler: ${errText}` });
      return;
    }

    const json = await response.json();
    const content = json.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    res.json(parsed);
  } catch (err: any) {
    console.error('Error in /api/openai-generate-spell:', err);
    res.status(500).json({ error: err?.message || 'Zauber-Generierung fehlgeschlagen.' });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: disableHmr
        ? [
            {
              name: 'disable-vite-client-ws',
              transform(code: string, id: string) {
                if (id.includes('vite/dist/client/client.mjs')) {
                  return code
                    .replace(
                      'transport.connect(createHMRHandler(handleMessage));',
                      '/* HMR disabled: skip WebSocket connection */'
                    )
                    .replace(
                      'else throw new SendBeforeConnectError("send was called before connect");',
                      'else return;'
                    )
                    .replace(
                      'else throw new SendBeforeConnectError("invoke was called before connect");',
                      'else return;'
                    )
                    .replace(
                      'ws.send(JSON.stringify(data));',
                      'if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));'
                    );
                }
              },
            },
          ]
        : [],
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: disableHmr ? false : {},
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Dungeon Tool server listening on http://localhost:${PORT}`);
  });
}

startServer();
