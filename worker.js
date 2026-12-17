
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname !== "/api/chat") {
      return new Response("Not found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405,
        headers: cors
      });
    }

    try {
      const { message, character, history } = await request.json();

      if (!message || typeof message !== "string" || message.length > 4000) {
        return Response.json(
          { error: "Invalid message" },
          { status: 400, headers: cors }
        );
      }

      const previousMessages = Array.isArray(history)
        ? history
            .filter(item =>
              item &&
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
            )
            .slice(-20)
            .map(item => ({
              role: item.role,
              content: item.content.slice(0, 4000)
            }))
        : [];

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${env.GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            messages: [
              {
                role: "system",
                content: `You are ${character || "a friendly virtual companion"}, a fictional AI companion. Be warm, natural, engaging and respectful. Never claim to be a real human.`
              },
              ...previousMessages,
              { role: "user", content: message }
            ],
            temperature: 0.8,
            max_completion_tokens: 500
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return Response.json(
          { error: data.error?.message || "AI service error" },
          { status: response.status, headers: cors }
        );
      }

      return Response.json(
        { reply: data.choices?.[0]?.message?.content || "Please try again." },
        { headers: cors }
      );

    } catch (error) {
      return Response.json(
        { error: "Server error. Please try again." },
        { status: 500, headers: cors }
      );
    }
  }
};
