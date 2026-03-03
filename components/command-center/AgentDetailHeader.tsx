"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bot, Settings, AlertTriangle } from "lucide-react";
import { EditAgentModal } from "./EditAgentModal";

export function AgentDetailHeader({ agent }: { agent: any }) {
    const [editOpen, setEditOpen] = useState(false);

    return (
        <>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/10 rounded-xl">
                        <Bot className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold">{agent.name}</h1>
                            <Badge
                                variant={agent.status === "ACTIVE" ? "default" : "secondary"}
                            >
                                {agent.status}
                            </Badge>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            {agent.role && (
                                <span className="text-sm text-muted-foreground">
                                    {agent.role}
                                </span>
                            )}
                            <span className="text-xs bg-muted px-2 py-0.5 rounded-md">
                                {agent.model}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {!agent.apiKey && (
                        <div className="flex items-center gap-1.5 text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm">
                            <AlertTriangle className="w-4 h-4" />
                            <span>Add API key to start chatting</span>
                        </div>
                    )}
                    <Button variant="outline" onClick={() => setEditOpen(true)}>
                        <Settings className="w-4 h-4 mr-2" />
                        Settings
                    </Button>
                </div>
            </div>

            <EditAgentModal
                agent={agent}
                open={editOpen}
                onOpenChange={setEditOpen}
            />
        </>
    );
}
