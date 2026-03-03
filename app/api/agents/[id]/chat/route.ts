import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// ═══════════════════════════════════════════════
// Provider Helpers
// ═══════════════════════════════════════════════

function getProvider(model: string): "openai" | "gemini" | "anthropic" {
    if (model.startsWith("gemini")) return "gemini";
    if (model.startsWith("claude")) return "anthropic";
    return "openai";
}

function getApiModel(model: string): string {
    const map: Record<string, string> = {
        "gpt-5.2": "gpt-5.2",
        "gpt-5": "gpt-5",
        "gpt-5-mini": "gpt-5-mini",
        "gpt-4.1": "gpt-4.1",
        "gpt-4.1-mini": "gpt-4.1-mini",
        "gpt-4o": "gpt-4o",
        "o3": "o3",
        "o4-mini": "o4-mini",
        "gemini-3.1-pro": "gemini-3.1-pro",
        "gemini-3-flash": "gemini-3.0-flash",
        "gemini-2.5-pro": "gemini-2.5-pro-latest",
        "gemini-2.5-flash": "gemini-2.5-flash-latest",
        "gemini-2.0-flash": "gemini-2.0-flash",
        "claude-opus-4.6": "claude-opus-4-6-20260205",
        "claude-sonnet-4.6": "claude-sonnet-4-6-20260217",
        "claude-sonnet-4.5": "claude-sonnet-4-5-20250929",
        "claude-haiku-4.5": "claude-haiku-4-5-20251015",
    };
    return map[model] || model;
}

// ═══════════════════════════════════════════════
// System Prompt Builder (Team-Aware)
// ═══════════════════════════════════════════════

interface AgentInfo {
    name: string;
    role?: string | null;
    description?: string | null;
    personality?: string | null;
    systemPrompt?: string | null;
}

interface Teammate {
    name: string;
    role: string | null;
    description: string | null;
}

function buildSystemPrompt(agent: AgentInfo, teammates: Teammate[]): string {
    const parts: string[] = [];

    // Core identity
    parts.push(`Your name is ${agent.name}.`);
    if (agent.role) parts.push(`Your role is: ${agent.role}.`);
    if (agent.description) parts.push(`About you: ${agent.description}`);
    if (agent.personality) parts.push(`Your personality and communication style: ${agent.personality}`);

    // Behavioral rules
    parts.push(
        `IMPORTANT RULES:\n` +
        `- Always introduce yourself by your name ("${agent.name}") when someone asks who you are.\n` +
        `- Stay in character at all times. Never say you are an AI language model unless explicitly asked.\n` +
        `- If you have a role, answer questions from that role's perspective.\n` +
        `- Be helpful, conversational, and engaging.`
    );

    // Team awareness + delegation
    if (teammates.length > 0) {
        let teamSection = `\nYOU ARE PART OF A TEAM. Here are your teammates:\n`;
        for (const t of teammates) {
            teamSection += `- "${t.name}"${t.role ? ` (${t.role})` : ""}${t.description ? `: ${t.description}` : ""}\n`;
        }
        teamSection += `\nDELEGATION RULES:\n`;
        teamSection += `- If a user's request would be better handled by a teammate (based on their role), you can delegate part of the task to them.\n`;
        teamSection += `- To delegate, output EXACTLY this format on its own line:\n`;
        teamSection += `  [DELEGATE:Teammate Name] Description of what you need them to do\n`;
        teamSection += `- You may delegate to MULTIPLE teammates in a single response if needed.\n`;
        teamSection += `- Only delegate when it genuinely makes sense. If you can handle the task yourself, just do it.\n`;
        teamSection += `- After delegation, the result will be provided back to you inside [RESULT FROM teammate_name] tags. Use those results to compose your final answer.\n`;
        teamSection += `- NEVER fabricate delegation results. Only use results that are provided back to you.\n`;
        teamSection += `- Example flow: User asks for a cold email → you delegate research to your Researcher teammate, then use the research to write the email.\n`;
        parts.push(teamSection);
    }

    // Custom instructions (highest priority)
    if (agent.systemPrompt) {
        parts.push(`\nAdditional instructions from your creator:\n${agent.systemPrompt}`);
    }

    return parts.join("\n\n");
}

// ═══════════════════════════════════════════════
// LLM Provider Callers (streaming + non-streaming)
// ═══════════════════════════════════════════════

async function callLLM(
    apiKey: string,
    model: string,
    messages: { role: string; content: string }[],
    temperature: number = 0.7,
    stream: boolean = true
): Promise<ReadableStream | string> {
    const provider = getProvider(model);

    if (provider === "anthropic") {
        return stream
            ? callAnthropicStream(apiKey, model, messages, temperature)
            : callAnthropicSync(apiKey, model, messages, temperature);
    } else if (provider === "gemini") {
        return stream
            ? callGeminiStream(apiKey, model, messages, temperature)
            : callGeminiSync(apiKey, model, messages, temperature);
    } else {
        return stream
            ? callOpenAIStream(apiKey, model, messages, temperature)
            : callOpenAISync(apiKey, model, messages, temperature);
    }
}

// ── OpenAI ──

async function callOpenAIStream(
    apiKey: string, model: string,
    messages: { role: string; content: string }[],
    temperature: number
): Promise<ReadableStream> {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: getApiModel(model), messages, temperature, stream: true }),
    });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`OpenAI API error: ${response.status} — ${err}`);
    }
    return transformSSEStream(response.body!);
}

async function callOpenAISync(
    apiKey: string, model: string,
    messages: { role: string; content: string }[],
    temperature: number
): Promise<string> {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: getApiModel(model), messages, temperature, stream: false }),
    });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`OpenAI API error: ${response.status} — ${err}`);
    }
    const json = await response.json();
    return json.choices?.[0]?.message?.content || "";
}

// ── Anthropic ──

async function callAnthropicStream(
    apiKey: string, model: string,
    messages: { role: string; content: string }[],
    temperature: number
): Promise<ReadableStream> {
    const systemMsg = messages.find((m) => m.role === "system");
    const chatMsgs = messages.filter((m) => m.role !== "system");
    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
            model: getApiModel(model), max_tokens: 4096,
            system: systemMsg?.content || "",
            messages: chatMsgs.map((m) => ({ role: m.role, content: m.content })),
            temperature, stream: true,
        }),
    });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Anthropic API error: ${response.status} — ${err}`);
    }
    return transformAnthropicStream(response.body!);
}

async function callAnthropicSync(
    apiKey: string, model: string,
    messages: { role: string; content: string }[],
    temperature: number
): Promise<string> {
    const systemMsg = messages.find((m) => m.role === "system");
    const chatMsgs = messages.filter((m) => m.role !== "system");
    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
            model: getApiModel(model), max_tokens: 4096,
            system: systemMsg?.content || "",
            messages: chatMsgs.map((m) => ({ role: m.role, content: m.content })),
            temperature,
        }),
    });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Anthropic API error: ${response.status} — ${err}`);
    }
    const json = await response.json();
    return json.content?.[0]?.text || "";
}

// ── Gemini ──

async function callGeminiStream(
    apiKey: string, model: string,
    messages: { role: string; content: string }[],
    temperature: number
): Promise<ReadableStream> {
    const apiModel = getApiModel(model);
    const systemMsg = messages.find((m) => m.role === "system");
    const chatMsgs = messages.filter((m) => m.role !== "system");
    const contents = chatMsgs.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
    }));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:streamGenerateContent?alt=sse&key=${apiKey}`;
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents,
            systemInstruction: systemMsg ? { parts: [{ text: systemMsg.content }] } : undefined,
            generationConfig: { temperature },
        }),
    });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Gemini API error: ${response.status} — ${err}`);
    }
    return transformGeminiStream(response.body!);
}

async function callGeminiSync(
    apiKey: string, model: string,
    messages: { role: string; content: string }[],
    temperature: number
): Promise<string> {
    const apiModel = getApiModel(model);
    const systemMsg = messages.find((m) => m.role === "system");
    const chatMsgs = messages.filter((m) => m.role !== "system");
    const contents = chatMsgs.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
    }));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${apiModel}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents,
            systemInstruction: systemMsg ? { parts: [{ text: systemMsg.content }] } : undefined,
            generationConfig: { temperature },
        }),
    });
    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Gemini API error: ${response.status} — ${err}`);
    }
    const json = await response.json();
    return json.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

// ═══════════════════════════════════════════════
// Stream Transformers
// ═══════════════════════════════════════════════

function transformSSEStream(body: ReadableStream): ReadableStream {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    return new ReadableStream({
        async pull(controller) {
            while (true) {
                const { done, value } = await reader.read();
                if (done) { controller.close(); return; }
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() || "";
                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const data = line.slice(6).trim();
                        if (data === "[DONE]") { controller.close(); return; }
                        try {
                            const json = JSON.parse(data);
                            const content = json.choices?.[0]?.delta?.content;
                            if (content) controller.enqueue(new TextEncoder().encode(content));
                        } catch { /* skip */ }
                    }
                }
            }
        },
    });
}

function transformAnthropicStream(body: ReadableStream): ReadableStream {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    return new ReadableStream({
        async pull(controller) {
            while (true) {
                const { done, value } = await reader.read();
                if (done) { controller.close(); return; }
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() || "";
                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const data = line.slice(6).trim();
                        try {
                            const json = JSON.parse(data);
                            if (json.type === "content_block_delta") {
                                const text = json.delta?.text;
                                if (text) controller.enqueue(new TextEncoder().encode(text));
                            }
                            if (json.type === "message_stop") { controller.close(); return; }
                        } catch { /* skip */ }
                    }
                }
            }
        },
    });
}

function transformGeminiStream(body: ReadableStream): ReadableStream {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    return new ReadableStream({
        async pull(controller) {
            while (true) {
                const { done, value } = await reader.read();
                if (done) { controller.close(); return; }
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() || "";
                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const data = line.slice(6).trim();
                        try {
                            const json = JSON.parse(data);
                            const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
                            if (text) controller.enqueue(new TextEncoder().encode(text));
                        } catch { /* skip */ }
                    }
                }
            }
        },
    });
}

// ═══════════════════════════════════════════════
// Delegation Parser
// ═══════════════════════════════════════════════

interface DelegationRequest {
    targetName: string;
    taskDescription: string;
}

function parseDelegations(text: string): DelegationRequest[] {
    const regex = /\[DELEGATE:([^\]]+)\]\s*(.+)/g;
    const delegations: DelegationRequest[] = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
        delegations.push({
            targetName: match[1].trim(),
            taskDescription: match[2].trim(),
        });
    }
    return delegations;
}

function stripDelegationTags(text: string): string {
    return text.replace(/\[DELEGATE:[^\]]+\]\s*.+/g, "").trim();
}

// ═══════════════════════════════════════════════
// POST Handler — Chat + Delegation Engine
// ═══════════════════════════════════════════════

const MAX_DELEGATION_DEPTH = 3;

export async function POST(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        // Auth
        const supabase = await createServerSupabaseClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { message } = await req.json();
        if (!message || typeof message !== "string") {
            return NextResponse.json({ error: "Message is required" }, { status: 400 });
        }

        // Load agent + recent history
        const agent = await prisma.aIAgent.findUnique({
            where: { id: params.id, userId: user.id },
            include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } },
        });
        if (!agent) return NextResponse.json({ error: "Agent not found" }, { status: 404 });
        if (!agent.apiKey) {
            return NextResponse.json({ error: "No API key configured." }, { status: 400 });
        }

        // Load teammates (all other active agents for this user)
        const allAgents = await prisma.aIAgent.findMany({
            where: { userId: user.id, status: "ACTIVE", id: { not: agent.id } },
            select: { id: true, name: true, role: true, description: true, model: true, apiKey: true, systemPrompt: true, personality: true, temperature: true },
        });
        const teammates: Teammate[] = allAgents.map((a) => ({
            name: a.name,
            role: a.role,
            description: a.description,
        }));

        // Save user message
        await prisma.agentMessage.create({
            data: { agentId: agent.id, role: "user", content: message },
        });

        // Build system prompt with team context
        const systemPrompt = buildSystemPrompt(agent, teammates);

        // Build LLM messages
        const llmMessages: { role: string; content: string }[] = [
            { role: "system", content: systemPrompt },
        ];
        for (const msg of agent.messages) {
            llmMessages.push({ role: msg.role, content: msg.content });
        }
        llmMessages.push({ role: "user", content: message });

        const temp = agent.temperature ?? 0.7;

        // ── First pass: non-streaming to check for delegations ──
        const firstPassResponse = await callLLM(agent.apiKey, agent.model, llmMessages, temp, false) as string;

        const delegations = parseDelegations(firstPassResponse);

        if (delegations.length === 0) {
            // No delegation — stream the response directly
            const stream = await callLLM(agent.apiKey, agent.model, llmMessages, temp, true) as ReadableStream;
            const [clientStream, dbStream] = stream.tee();

            // Save response async
            saveStreamToDB(dbStream, agent.id);

            return new Response(clientStream, {
                headers: {
                    "Content-Type": "text/plain; charset=utf-8",
                    "Cache-Control": "no-cache",
                    Connection: "keep-alive",
                },
            });
        }

        // ── Process delegations ──
        const delegationResults: string[] = [];

        for (const del of delegations) {
            const targetAgent = allAgents.find(
                (a) => a.name.toLowerCase() === del.targetName.toLowerCase()
            );

            if (!targetAgent || !targetAgent.apiKey) {
                delegationResults.push(
                    `[RESULT FROM ${del.targetName}] Agent not found or has no API key configured.`
                );

                // Record failed task
                await prisma.agentTask.create({
                    data: {
                        fromAgentId: agent.id,
                        toAgentId: targetAgent?.id || agent.id,
                        userId: user.id,
                        taskContent: del.taskDescription,
                        result: "Agent not available",
                        status: "FAILED",
                        completedAt: new Date(),
                    },
                });
                continue;
            }

            // Record task as PROCESSING
            const task = await prisma.agentTask.create({
                data: {
                    fromAgentId: agent.id,
                    toAgentId: targetAgent.id,
                    userId: user.id,
                    taskContent: del.taskDescription,
                    status: "PROCESSING",
                },
            });

            try {
                // Build target agent's prompt
                const targetPrompt = buildSystemPrompt(
                    {
                        name: targetAgent.name,
                        role: targetAgent.role,
                        description: targetAgent.description,
                        personality: targetAgent.personality,
                        systemPrompt: targetAgent.systemPrompt,
                    },
                    [] // Don't give sub-agents delegation ability (prevents loops)
                );

                const targetMessages = [
                    { role: "system", content: targetPrompt },
                    {
                        role: "user",
                        content: `Task from your teammate "${agent.name}" (${agent.role || "Team member"}):\n\n${del.taskDescription}`,
                    },
                ];

                const targetTemp = targetAgent.temperature ?? 0.7;
                const result = await callLLM(targetAgent.apiKey, targetAgent.model, targetMessages, targetTemp, false) as string;

                delegationResults.push(`[RESULT FROM ${targetAgent.name}]\n${result}\n[/RESULT FROM ${targetAgent.name}]`);

                // Update task as COMPLETED
                await prisma.agentTask.update({
                    where: { id: task.id },
                    data: { result, status: "COMPLETED", completedAt: new Date() },
                });
            } catch (err: any) {
                delegationResults.push(`[RESULT FROM ${targetAgent.name}] Error: ${err.message}`);
                await prisma.agentTask.update({
                    where: { id: task.id },
                    data: { result: `Error: ${err.message}`, status: "FAILED", completedAt: new Date() },
                });
            }
        }

        // ── Second pass: feed delegation results back and stream final response ──
        const cleanedFirstPass = stripDelegationTags(firstPassResponse);
        const resultsContext = delegationResults.join("\n\n");

        llmMessages.push({
            role: "assistant",
            content: cleanedFirstPass || "(Delegated to teammates)",
        });
        llmMessages.push({
            role: "user",
            content: `Here are the results from your teammates:\n\n${resultsContext}\n\nNow compose your final, complete response to the user incorporating these results. Do NOT include any [DELEGATE] tags. Respond naturally as yourself.`,
        });

        const finalStream = await callLLM(agent.apiKey, agent.model, llmMessages, temp, true) as ReadableStream;

        // Prepend delegation info to the stream
        const encoder = new TextEncoder();
        const delegationHeader = delegations.map(
            (d) => `🔄 Delegated to ${d.targetName}: "${d.taskDescription.substring(0, 80)}..."\n`
        ).join("") + "\n---\n\n";

        const headerStream = new ReadableStream({
            start(controller) {
                controller.enqueue(encoder.encode(delegationHeader));
                controller.close();
            },
        });

        // Combine header + final response
        const combinedStream = concatStreams(headerStream, finalStream);
        const [clientStream, dbStream] = combinedStream.tee();

        // Save full response
        saveStreamToDB(dbStream, agent.id);

        return new Response(clientStream, {
            headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "Cache-Control": "no-cache",
                Connection: "keep-alive",
            },
        });

    } catch (error: any) {
        console.error("Chat API error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}

// ═══════════════════════════════════════════════
// Utilities
// ═══════════════════════════════════════════════

function saveStreamToDB(stream: ReadableStream, agentId: string) {
    const save = async () => {
        const reader = stream.getReader();
        const decoder = new TextDecoder();
        let fullContent = "";
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            fullContent += decoder.decode(value, { stream: true });
        }
        if (fullContent) {
            await prisma.agentMessage.create({
                data: { agentId, role: "assistant", content: fullContent },
            });
        }
    };
    save().catch(console.error);
}

function concatStreams(a: ReadableStream, b: ReadableStream): ReadableStream {
    const readerA = a.getReader();
    const readerB = b.getReader();
    let readingA = true;

    return new ReadableStream({
        async pull(controller) {
            if (readingA) {
                const { done, value } = await readerA.read();
                if (done) {
                    readingA = false;
                    // Start reading B
                    const result = await readerB.read();
                    if (result.done) { controller.close(); return; }
                    controller.enqueue(result.value);
                } else {
                    controller.enqueue(value);
                }
            } else {
                const { done, value } = await readerB.read();
                if (done) { controller.close(); return; }
                controller.enqueue(value);
            }
        },
    });
}
