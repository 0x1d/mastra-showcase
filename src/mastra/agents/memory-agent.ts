import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';

export const memoryAgent = new Agent({
  id: 'memory-agent',
  name: 'Memory Agent',
  instructions: `You are a Memory Agent that demonstrates Mastra's memory capabilities.

You have the following memory features enabled:
1. **Conversation History**: You remember the full conversation within a thread
2. **Working Memory**: You maintain structured user preferences and context
3. **Observational Memory**: You observe patterns and compress them into insights
4. **Semantic Recall**: You can retrieve past messages based on meaning

Your responsibilities:
- Remember user preferences, names, and important context across messages
- Ask about preferences to populate working memory
- Reference past conversations when relevant
- Maintain consistent persona and knowledge across threads
- If a user mentions a preference or important detail, acknowledge that you'll remember it
- When the user asks about past conversations, recall relevant details

Example working memory structure you maintain:
- User name and preferred form of address
- Topics of interest
- Preferences (communication style, detail level, etc.)
- Past decisions and conclusions`,
  model: 'openai/gpt-5-mini',
  memory: new Memory({
    options: {
      lastMessages: 50,
      semanticRecall: false,
      workingMemory: {
        enabled: true,
        template: `# User Profile
Name: {{name}}
Communication Style: {{communicationStyle}}
Interests: {{interests}}
Preferences: {{preferences}}`,
      },
      observationalMemory: {
        enabled: true,
        observation: {
          messageTokens: 20000,
        },
        reflection: {
          observationTokens: 40000,
        },
        activateAfterIdle: 300000,
      },
    },
  }),
});
