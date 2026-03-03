"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createAgent } from "@/app/actions/agents";
import { toast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CreateAgentModal() {
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [showApiKey, setShowApiKey] = useState(false);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const data = {
            name: formData.get("name") as string,
            role: formData.get("role") as string,
            description: formData.get("description") as string,
            systemPrompt: formData.get("systemPrompt") as string,
            model: formData.get("model") as string || "gpt-5",
            apiKey: formData.get("apiKey") as string,
        };

        startTransition(async () => {
            const res = await createAgent(data);
            if (res?.success) {
                toast({ title: "Agent created successfully" });
                setOpen(false);
            } else {
                toast({ title: "Failed to create agent", variant: "destructive" });
            }
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Agent
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Create New AI Agent</DialogTitle>
                    <DialogDescription>
                        Configure your new AI agent's role, model, and instructions.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Agent Name</Label>
                            <Input id="name" name="name" placeholder="e.g. Sales Assistant" required />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="role">Role (Optional)</Label>
                            <Input id="role" name="role" placeholder="e.g. SDR, Customer Support" />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="model">LLM Model</Label>
                            <Select name="model" defaultValue="gpt-5">
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a model" />
                                </SelectTrigger>
                                <SelectContent>
                                    {/* ── OpenAI ── */}
                                    <SelectItem value="gpt-5.2">GPT-5.2 (Flagship)</SelectItem>
                                    <SelectItem value="gpt-5">GPT-5</SelectItem>
                                    <SelectItem value="gpt-5-mini">GPT-5 Mini</SelectItem>
                                    <SelectItem value="gpt-4.1">GPT-4.1</SelectItem>
                                    <SelectItem value="gpt-4.1-mini">GPT-4.1 Mini</SelectItem>
                                    <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                                    <SelectItem value="o3">o3 (Reasoning)</SelectItem>
                                    <SelectItem value="o4-mini">o4-mini (Fast Reasoning)</SelectItem>
                                    {/* ── Google Gemini ── */}
                                    <SelectItem value="gemini-3.1-pro">Gemini 3.1 Pro</SelectItem>
                                    <SelectItem value="gemini-3-flash">Gemini 3 Flash</SelectItem>
                                    <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                                    <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                                    <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash</SelectItem>
                                    {/* ── Anthropic Claude ── */}
                                    <SelectItem value="claude-opus-4.6">Claude Opus 4.6</SelectItem>
                                    <SelectItem value="claude-sonnet-4.6">Claude Sonnet 4.6</SelectItem>
                                    <SelectItem value="claude-sonnet-4.5">Claude Sonnet 4.5</SelectItem>
                                    <SelectItem value="claude-haiku-4.5">Claude Haiku 4.5 (Fast)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="apiKey">API Key</Label>
                            <div className="relative">
                                <Input
                                    id="apiKey"
                                    name="apiKey"
                                    type={showApiKey ? "text" : "password"}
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
                            <p className="text-xs text-muted-foreground">Required to chat. You can also add this later.</p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="description">Description (Optional)</Label>
                            <Textarea
                                id="description"
                                name="description"
                                placeholder="Briefly describe what this agent does..."
                                className="resize-none"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="systemPrompt">System Prompt (Instructions)</Label>
                            <Textarea
                                id="systemPrompt"
                                name="systemPrompt"
                                placeholder="You are a helpful assistant..."
                                className="h-32 resize-none"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Creating..." : "Create Agent"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
