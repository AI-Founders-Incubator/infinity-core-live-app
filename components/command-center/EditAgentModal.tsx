"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { updateAgent } from "@/app/actions/agents";
import { toast } from "@/hooks/use-toast";
import { Eye, EyeOff } from "lucide-react";

interface EditAgentModalProps {
    agent: any;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditAgentModal({ agent, open, onOpenChange }: EditAgentModalProps) {
    const [isPending, startTransition] = useTransition();
    const [showApiKey, setShowApiKey] = useState(false);
    const [temperature, setTemperature] = useState(agent.temperature ?? 0.7);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const data: Record<string, any> = {};

        const stringFields = ["name", "role", "description", "personality", "greeting", "systemPrompt", "model", "apiKey"];
        for (const field of stringFields) {
            const value = formData.get(field) as string;
            if (value !== undefined && value !== null) {
                data[field] = value;
            }
        }
        data.temperature = temperature;

        startTransition(async () => {
            const res = await updateAgent(agent.id, data);
            if (res?.success) {
                toast({ title: "Agent updated successfully" });
                onOpenChange(false);
            } else {
                toast({ title: "Failed to update agent", variant: "destructive" });
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit Agent: {agent.name}</DialogTitle>
                    <DialogDescription>
                        Customize your agent&apos;s identity, personality, and behavior.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        {/* ── Identity ── */}
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Identity</p>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-name">Agent Name</Label>
                            <Input id="edit-name" name="name" defaultValue={agent.name} required />
                            <p className="text-xs text-muted-foreground">The agent will introduce itself with this name.</p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-role">Role</Label>
                            <Input
                                id="edit-role"
                                name="role"
                                defaultValue={agent.role || ""}
                                placeholder="e.g. Sales Development Rep, Customer Support Agent"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-personality">Personality</Label>
                            <Input
                                id="edit-personality"
                                name="personality"
                                defaultValue={agent.personality || ""}
                                placeholder="e.g. Friendly and professional, Witty but concise"
                            />
                            <p className="text-xs text-muted-foreground">Defines the tone and communication style.</p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-greeting">Welcome Message</Label>
                            <Textarea
                                id="edit-greeting"
                                name="greeting"
                                defaultValue={agent.greeting || ""}
                                placeholder="Hey! I'm your sales assistant. How can I help you today?"
                                className="resize-none"
                            />
                            <p className="text-xs text-muted-foreground">Shown when a new chat starts (before any messages).</p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-description">Description</Label>
                            <Textarea
                                id="edit-description"
                                name="description"
                                defaultValue={agent.description || ""}
                                placeholder="This agent handles inbound sales leads and books demos."
                                className="resize-none"
                            />
                        </div>

                        {/* ── Instructions ── */}
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-2">Instructions</p>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-systemPrompt">System Prompt</Label>
                            <Textarea
                                id="edit-systemPrompt"
                                name="systemPrompt"
                                defaultValue={agent.systemPrompt || ""}
                                placeholder="You are a helpful assistant that specializes in..."
                                className="h-32 resize-none"
                            />
                            <p className="text-xs text-muted-foreground">Custom instructions appended to the agent&apos;s core identity.</p>
                        </div>

                        {/* ── Model & Config ── */}
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mt-2">Model &amp; Configuration</p>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-model">LLM Model</Label>
                            <Select name="model" defaultValue={agent.model}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a model" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="gpt-5.2">GPT-5.2 (Flagship)</SelectItem>
                                    <SelectItem value="gpt-5">GPT-5</SelectItem>
                                    <SelectItem value="gpt-5-mini">GPT-5 Mini</SelectItem>
                                    <SelectItem value="gpt-4.1">GPT-4.1</SelectItem>
                                    <SelectItem value="gpt-4.1-mini">GPT-4.1 Mini</SelectItem>
                                    <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                                    <SelectItem value="o3">o3 (Reasoning)</SelectItem>
                                    <SelectItem value="o4-mini">o4-mini (Fast Reasoning)</SelectItem>
                                    <SelectItem value="gemini-3.1-pro">Gemini 3.1 Pro</SelectItem>
                                    <SelectItem value="gemini-3-flash">Gemini 3 Flash</SelectItem>
                                    <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                                    <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                                    <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash</SelectItem>
                                    <SelectItem value="claude-opus-4.6">Claude Opus 4.6</SelectItem>
                                    <SelectItem value="claude-sonnet-4.6">Claude Sonnet 4.6</SelectItem>
                                    <SelectItem value="claude-sonnet-4.5">Claude Sonnet 4.5</SelectItem>
                                    <SelectItem value="claude-haiku-4.5">Claude Haiku 4.5 (Fast)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label>Temperature: {temperature.toFixed(1)}</Label>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={temperature}
                                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                className="w-full accent-primary cursor-pointer"
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Precise (0.0)</span>
                                <span>Balanced (0.5)</span>
                                <span>Creative (1.0)</span>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-apiKey">API Key</Label>
                            <div className="relative">
                                <Input
                                    id="edit-apiKey"
                                    name="apiKey"
                                    type={showApiKey ? "text" : "password"}
                                    defaultValue={agent.apiKey || ""}
                                    placeholder="sk-... or AIza... or sk-ant-..."
                                    className="pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            <p className="text-xs text-muted-foreground">Your OpenAI, Google AI, or Anthropic key.</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
