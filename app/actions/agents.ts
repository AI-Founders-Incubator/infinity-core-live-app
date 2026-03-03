"use server";

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

export async function getAgents() {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    const agents = await prisma.aIAgent.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { messages: true, tasksSent: true, tasksReceived: true } },
        tasksSent: {
          select: { toAgent: { select: { name: true } } },
          where: { status: "COMPLETED" },
          distinct: ["toAgentId"],
        },
        tasksReceived: {
          select: { fromAgent: { select: { name: true } } },
          where: { status: "COMPLETED" },
          distinct: ["fromAgentId"],
        },
      },
    });

    const enriched = agents.map((agent) => {
      const collaboratorSet = new Set<string>();
      agent.tasksSent.forEach((t: any) => collaboratorSet.add(t.toAgent.name));
      agent.tasksReceived.forEach((t: any) => collaboratorSet.add(t.fromAgent.name));

      return {
        ...agent,
        stats: {
          totalMessages: agent._count.messages,
          totalRuns: Math.ceil(agent._count.messages / 2),
          tasksSent: agent._count.tasksSent,
          tasksReceived: agent._count.tasksReceived,
          collaborators: Array.from(collaboratorSet),
        },
      };
    });

    return { success: true, agents: enriched };
  } catch (error) {
    console.error("Error fetching agents:", error);
    return { success: false, error: "Failed to fetch agents" };
  }
}

export async function getAgent(id: string) {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    const agent = await prisma.aIAgent.findUnique({
      where: { id, userId: session.id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          take: 100,
        },
      },
    });
    if (!agent) return { success: false, error: "Agent not found" };
    return { success: true, agent };
  } catch (error) {
    console.error("Error fetching agent:", error);
    return { success: false, error: "Failed to fetch agent" };
  }
}

export async function createAgent(data: {
  name: string;
  role?: string;
  description?: string;
  systemPrompt?: string;
  model: string;
  apiKey?: string;
}) {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    const agent = await prisma.aIAgent.create({
      data: {
        ...data,
        userId: session.id,
      },
    });

    revalidatePath("/command-center");
    return { success: true, agent };
  } catch (error) {
    console.error("Error creating agent:", error);
    return { success: false, error: "Failed to create agent" };
  }
}

export async function updateAgent(
  id: string,
  data: {
    name?: string;
    role?: string;
    description?: string;
    personality?: string;
    greeting?: string;
    systemPrompt?: string;
    model?: string;
    temperature?: number;
    apiKey?: string;
    status?: "ACTIVE" | "PAUSED" | "ARCHIVED";
  }
) {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    const agent = await prisma.aIAgent.update({
      where: {
        id,
        userId: session.id,
      },
      data,
    });

    revalidatePath("/command-center");
    revalidatePath(`/command-center/${id}`);
    return { success: true, agent };
  } catch (error) {
    console.error("Error updating agent:", error);
    return { success: false, error: "Failed to update agent" };
  }
}

export async function deleteAgent(id: string) {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    await prisma.aIAgent.delete({
      where: {
        id,
        userId: session.id,
      },
    });

    revalidatePath("/command-center");
    return { success: true };
  } catch (error) {
    console.error("Error deleting agent:", error);
    return { success: false, error: "Failed to delete agent" };
  }
}

export async function clearAgentChat(agentId: string) {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    await prisma.agentMessage.deleteMany({
      where: {
        agentId,
        agent: { userId: session.id },
      },
    });

    revalidatePath(`/command-center/${agentId}`);
    return { success: true };
  } catch (error) {
    console.error("Error clearing chat:", error);
    return { success: false, error: "Failed to clear chat" };
  }
}

export async function getAgentTasks(agentId?: string) {
  const session = await getSession();
  if (!session?.id) {
    throw new Error("Unauthorized");
  }

  try {
    const where: any = { userId: session.id };
    if (agentId) {
      where.OR = [{ fromAgentId: agentId }, { toAgentId: agentId }];
    }

    const tasks = await prisma.agentTask.findMany({
      where,
      include: {
        fromAgent: { select: { id: true, name: true, role: true } },
        toAgent: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return { success: true, tasks };
  } catch (error) {
    console.error("Error fetching agent tasks:", error);
    return { success: false, error: "Failed to fetch tasks" };
  }
}
