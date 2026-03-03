"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, Trash2, Bot, User } from "lucide-react";
import { clearAgentChat } from "@/app/actions/agents";
import { toast } from "@/hooks/use-toast";

interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt?: string;
}

interface ChatInterfaceProps {
    agentId: string;
    agentName: string;
    initialMessages: Message[];
    hasApiKey: boolean;
    greeting?: string;
}

export function ChatInterface({
    agentId,
    agentName,
    initialMessages,
    hasApiKey,
    greeting,
}: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [input, setInput] = useState("");
    const [isStreaming, setIsStreaming] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async () => {
        const trimmed = input.trim();
        if (!trimmed || isStreaming) return;

        if (!hasApiKey) {
            toast({
                title: "No API key",
                description: "Edit this agent's settings and add your API key first.",
                variant: "destructive",
            });
            return;
        }

        // Add user message optimistically
        const userMsg: Message = {
            id: `temp-${Date.now()}`,
            role: "user",
            content: trimmed,
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setIsStreaming(true);

        // Create placeholder for assistant response
        const assistantId = `temp-assistant-${Date.now()}`;
        setMessages((prev) => [
            ...prev,
            { id: assistantId, role: "assistant", content: "" },
        ]);

        try {
            const response = await fetch(`/api/agents/${agentId}/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: trimmed }),
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || "Failed to get response");
            }

            // Stream the response
            const reader = response.body?.getReader();
            if (!reader) throw new Error("No response stream");

            const decoder = new TextDecoder();
            let fullContent = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value, { stream: true });
                fullContent += chunk;

                setMessages((prev) =>
                    prev.map((msg) =>
                        msg.id === assistantId ? { ...msg, content: fullContent } : msg
                    )
                );
            }
        } catch (error: any) {
            console.error("Chat error:", error);
            // Remove empty assistant message and show error
            setMessages((prev) => prev.filter((m) => m.id !== assistantId));
            toast({
                title: "Error",
                description: error.message || "Failed to get response from agent",
                variant: "destructive",
            });
        } finally {
            setIsStreaming(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleClearChat = async () => {
        const res = await clearAgentChat(agentId);
        if (res?.success) {
            setMessages([]);
            toast({ title: "Chat cleared" });
        } else {
            toast({ title: "Failed to clear chat", variant: "destructive" });
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-220px)] bg-background border rounded-lg">
            {/* Chat Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b">
                <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-primary" />
                    <span className="font-medium">Chat with {agentName}</span>
                    <span className="text-xs text-muted-foreground">
                        ({messages.length} messages)
                    </span>
                </div>
                {messages.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={handleClearChat}>
                        <Trash2 className="w-4 h-4 mr-1" />
                        Clear
                    </Button>
                )}
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Welcome greeting when no messages */}
                {messages.length === 0 && greeting && (
                    <div className="flex gap-3 justify-start">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
                            <Bot className="w-4 h-4 text-primary" />
                        </div>
                        <div className="max-w-[80%] rounded-2xl px-4 py-3 bg-muted">
                            <p className="text-sm whitespace-pre-wrap leading-relaxed">{greeting}</p>
                        </div>
                    </div>
                )}

                {messages.length === 0 && !greeting && (
                    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                        <Bot className="w-12 h-12 mb-4 opacity-20" />
                        <p className="text-lg font-medium mb-1">Start a conversation</p>
                        <p className="text-sm max-w-sm">
                            {hasApiKey
                                ? `Send a message to ${agentName} to get started.`
                                : `Add an API key in agent settings to start chatting.`}
                        </p>
                    </div>
                )}

                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"
                            }`}
                    >
                        {msg.role === "assistant" && (
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
                                <Bot className="w-4 h-4 text-primary" />
                            </div>
                        )}
                        <div
                            className={`max-w-[80%] rounded-2xl px-4 py-3 ${msg.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                                }`}
                        >
                            <p className="text-sm whitespace-pre-wrap leading-relaxed">
                                {msg.content}
                                {isStreaming &&
                                    msg.role === "assistant" &&
                                    msg.content === "" && (
                                        <Loader2 className="w-4 h-4 animate-spin inline-block" />
                                    )}
                            </p>
                        </div>
                        {msg.role === "user" && (
                            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 mt-1">
                                <User className="w-4 h-4 text-primary-foreground" />
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Input */}
            <div className="p-4 border-t">
                <div className="flex gap-2">
                    <Textarea
                        ref={textareaRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={
                            hasApiKey
                                ? "Type a message... (Enter to send, Shift+Enter for new line)"
                                : "Add an API key in settings to chat..."
                        }
                        disabled={!hasApiKey || isStreaming}
                        className="min-h-[44px] max-h-[120px] resize-none"
                        rows={1}
                    />
                    <Button
                        onClick={handleSend}
                        disabled={!input.trim() || isStreaming || !hasApiKey}
                        size="icon"
                        className="h-[44px] w-[44px] shrink-0"
                    >
                        {isStreaming ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
