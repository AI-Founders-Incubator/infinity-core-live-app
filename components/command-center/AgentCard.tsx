"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bot, Settings, Trash2, Play, Pause, MessageSquare, Zap, GitBranch, Users } from "lucide-react";
import { deleteAgent, updateAgent } from "@/app/actions/agents";
import { useTransition, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { EditAgentModal } from "./EditAgentModal";
import Link from "next/link";

export function AgentCard({ agent }: { agent: any }) {
    const [isPending, startTransition] = useTransition();
    const [editOpen, setEditOpen] = useState(false);
    const stats = agent.stats;

    const handleDelete = () => {
        startTransition(async () => {
            const res = await deleteAgent(agent.id);
            if (res?.success) {
                toast({ title: "Agent deleted" });
            } else {
                toast({ title: "Failed to delete agent", variant: "destructive" });
            }
        });
    };

    const handleToggleStatus = () => {
        const newStatus = agent.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
        startTransition(async () => {
            const res = await updateAgent(agent.id, { status: newStatus });
            if (res?.success) {
                toast({ title: `Agent ${newStatus.toLowerCase()}` });
            } else {
                toast({ title: "Failed to update status", variant: "destructive" });
            }
        });
    };

    return (
        <>
            <Card className="flex flex-col justify-between">
                <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                        <Link href={`/command-center/${agent.id}`} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                <Bot className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <CardTitle className="text-lg">{agent.name}</CardTitle>
                                {agent.role && <CardDescription>{agent.role}</CardDescription>}
                            </div>
                        </Link>
                        <Badge variant={agent.status === "ACTIVE" ? "default" : "secondary"}>
                            {agent.status}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="flex-1">
                    <p className="text-sm text-muted-foreground line-clamp-3">
                        {agent.description || "No description provided."}
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium bg-muted px-2 py-1 rounded-md">{agent.model}</span>
                        {agent.apiKey ? (
                            <span className="text-green-600 bg-green-50 px-2 py-1 rounded-md">Key ✓</span>
                        ) : (
                            <span className="text-amber-600 bg-amber-50 px-2 py-1 rounded-md">No Key</span>
                        )}
                    </div>

                    {/* Stats */}
                    {stats && (
                        <div className="mt-4 pt-3 border-t space-y-2">
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <div className="flex items-center gap-1" title="Chat runs">
                                    <Zap className="w-3.5 h-3.5" />
                                    <span className="font-medium text-foreground">{stats.totalRuns}</span> runs
                                </div>
                                <div className="flex items-center gap-1" title="Messages">
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span className="font-medium text-foreground">{stats.totalMessages}</span> msgs
                                </div>
                                {(stats.tasksSent > 0 || stats.tasksReceived > 0) && (
                                    <div className="flex items-center gap-1" title="Tasks delegated">
                                        <GitBranch className="w-3.5 h-3.5" />
                                        <span className="font-medium text-foreground">
                                            {stats.tasksSent + stats.tasksReceived}
                                        </span> tasks
                                    </div>
                                )}
                            </div>
                            {stats.collaborators.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                    {stats.collaborators.map((name: string) => (
                                        <span
                                            key={name}
                                            className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full"
                                        >
                                            {name}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>

                <CardFooter className="pt-4 border-t flex justify-between gap-2">
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleToggleStatus}
                            disabled={isPending}
                        >
                            {agent.status === "ACTIVE" ? <Pause className="w-4 h-4 mr-1" /> : <Play className="w-4 h-4 mr-1" />}
                            {agent.status === "ACTIVE" ? "Pause" : "Start"}
                        </Button>
                        <Link href={`/command-center/${agent.id}`}>
                            <Button variant="outline" size="sm">
                                <MessageSquare className="w-4 h-4 mr-1" />
                                Chat
                            </Button>
                        </Link>
                    </div>

                    <div className="flex gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            disabled={isPending}
                            onClick={() => setEditOpen(true)}
                        >
                            <Settings className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleDelete}
                            disabled={isPending}
                            className="hover:text-destructive"
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </div>
                </CardFooter>
            </Card>

            <EditAgentModal
                agent={agent}
                open={editOpen}
                onOpenChange={setEditOpen}
            />
        </>
    );
}
