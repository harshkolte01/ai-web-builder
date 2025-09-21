import { logger, task, wait } from "@trigger.dev/sdk/v3";

export const helloWorldTask = task({
  id: "hello-world",
  maxDuration: 300,
  run: async (payload: { value: string }, { ctx }) => {
    logger.log("Starting content summarization task", { payload, ctx });

    try {
      // Use the AI API with environment variables
      const response = await fetch(`${process.env.AI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.AI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'provider-7/claude-sonnet-4-20250514',
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that summarizes content concisely.'
            },
            {
              role: 'user',
              content: `Please summarize the following content: ${payload.value}`
            }
          ],
          max_tokens: 150,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`AI API request failed: ${response.status} ${response.statusText}`);
      }

      const aiResult = await response.json();
      const summary = aiResult.choices?.[0]?.message?.content || "No summary available";

      logger.log("AI summarization completed", { summary });

      await wait.for({ seconds: 2 }); // Reduced wait time

      return {
        success: true,
        message: "Content summarized successfully",
        summary: summary,
        originalInput: payload.value,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      logger.error("Error in summarization task", { error });
      
      return {
        success: false,
        message: "Failed to summarize content",
        error: error instanceof Error ? error.message : "Unknown error",
        originalInput: payload.value,
        timestamp: new Date().toISOString(),
      };
    }
  },
});
