import { AgentCard } from "./AgentCard";

export function AgentList({ agents }: { agents: any[] }) {
    if (!agents || agents.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center rounded-lg border border-dashed bg-muted/20">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                    <span className="text-2xl">🤖</span>
                </div>
                <h3 className="text-xl font-semibold mb-2">No AI Agents yet</h3>
                <p className="text-muted-foreground max-w-sm">
                    Create your first AI agent to start automating your workflows and tasks.
                </p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent: any) => (
                <AgentCard key={agent.id} agent={agent} />
            ))}
        </div>
    );
}
