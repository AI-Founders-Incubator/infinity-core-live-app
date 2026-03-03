"use client";

import { useEffect, useState, useTransition } from "react";
import { getAgentTasks } from "@/app/actions/agents";
import { ArrowRight, CheckCircle2, XCircle, Loader2, GitBranch } from "lucide-react";

interface Task {
    id: string;
    taskContent: string;
    result: string | null;
    status: string;
    createdAt: string;
    completedAt: string | null;
    fromAgent: { id: string; name: string; role: string | null };
    toAgent: { id: string; name: string; role: string | null };
}

export function TaskActivityFeed() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadTasks();
    }, []);

    const loadTasks = async () => {
        setLoading(true);
        const res = await getAgentTasks();
        if (res?.success && res.tasks) {
            setTasks(res.tasks as any);
        }
        setLoading(false);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Loading team activity...
            </div>
        );
    }

    if (tasks.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <GitBranch className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p className="text-sm font-medium">No team activity yet</p>
                <p className="text-xs mt-1">
                    When agents delegate tasks to each other, they&apos;ll appear here.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {tasks.map((task) => (
                <div
                    key={task.id}
                    className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
                >
                    {/* Status icon */}
                    <div className="mt-1">
                        {task.status === "COMPLETED" ? (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : task.status === "FAILED" ? (
                            <XCircle className="w-5 h-5 text-red-500" />
                        ) : (
                            <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium truncate">{task.fromAgent.name}</span>
                            <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                            <span className="font-medium truncate">{task.toAgent.name}</span>
                            <span className={`text-xs px-1.5 py-0.5 rounded-full shrink-0 ${task.status === "COMPLETED"
                                    ? "bg-green-50 text-green-600"
                                    : task.status === "FAILED"
                                        ? "bg-red-50 text-red-600"
                                        : "bg-amber-50 text-amber-600"
                                }`}>
                                {task.status}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {task.taskContent}
                        </p>
                        {task.result && task.status === "COMPLETED" && (
                            <details className="mt-2">
                                <summary className="text-xs text-primary cursor-pointer hover:underline">
                                    View result
                                </summary>
                                <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap bg-muted p-2 rounded max-h-40 overflow-y-auto">
                                    {task.result}
                                </p>
                            </details>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                            {new Date(task.createdAt).toLocaleString()}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}
