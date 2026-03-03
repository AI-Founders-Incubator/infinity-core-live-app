import { getAgents } from "@/app/actions/agents";
import { AgentList } from "@/components/command-center/AgentList";
import { CreateAgentModal } from "@/components/command-center/CreateAgentModal";
import { TaskActivityFeed } from "@/components/command-center/TaskActivityFeed";

export default async function CommandCenterPage() {
    const { agents } = await getAgents();

    return (
        <div className="flex flex-col gap-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
                    <p className="text-muted-foreground mt-1">
                        Build and manage your AI Agents team.
                    </p>
                </div>
                <CreateAgentModal />
            </div>

            <AgentList agents={agents || []} />

            {/* Team Activity */}
            {(agents || []).length > 1 && (
                <div>
                    <h2 className="text-lg font-semibold mb-3">Team Activity</h2>
                    <p className="text-sm text-muted-foreground mb-4">
                        Recent task delegations between your agents.
                    </p>
                    <TaskActivityFeed />
                </div>
            )}
        </div>
    );
}
