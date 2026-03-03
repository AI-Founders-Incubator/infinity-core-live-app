import { getAgent } from "@/app/actions/agents";
import { ChatInterface } from "@/components/command-center/ChatInterface";
import { AgentDetailHeader } from "@/components/command-center/AgentDetailHeader";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default async function AgentDetailPage({
    params,
}: {
    params: { id: string };
}) {
    const { agent } = await getAgent(params.id);

    if (!agent) {
        redirect("/command-center");
    }

    return (
        <div className="flex flex-col gap-4 p-8">
            {/* Back link */}
            <Link
                href="/command-center"
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
            >
                <ChevronLeft className="w-4 h-4" />
                Back to Command Center
            </Link>

            {/* Agent header with edit */}
            <AgentDetailHeader agent={agent} />

            {/* Chat */}
            <ChatInterface
                agentId={agent.id}
                agentName={agent.name}
                initialMessages={agent.messages.map((m: any) => ({
                    id: m.id,
                    role: m.role as "user" | "assistant",
                    content: m.content,
                    createdAt: m.createdAt,
                }))}
                hasApiKey={!!agent.apiKey}
                greeting={agent.greeting || undefined}
            />
        </div>
    );
}
