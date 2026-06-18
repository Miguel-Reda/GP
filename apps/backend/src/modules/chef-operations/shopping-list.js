const shoppingListTimeoutMs = 15000;

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function extractJsonText(payload) {
  if (typeof payload?.output_text === 'string' && payload.output_text.trim().length > 0) {
    return payload.output_text;
  }

  const chunks = [];
  for (const output of payload?.output || []) {
    for (const content of output?.content || []) {
      if (typeof content?.text === 'string') {
        chunks.push(content.text);
      }
    }
  }

  return chunks.join('\n');
}

async function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('OpenAI shopping list generation timed out')), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
}

function createShoppingListSuggester({ fetchImpl, openAiApiKey, shoppingListModel }) {
  return async function suggestShoppingList({ kitchenName, dishes }) {
    if (!dishes.length) {
      return [];
    }

    if (!openAiApiKey || !fetchImpl) {
      throw createHttpError(424, 'AI shopping list generation failed');
    }

    const orderedDishesText = dishes.map((dish) => `${dish.name} x${dish.quantity}`).join('; ');

    try {
      return await withTimeout(
        (async () => {
          const response = await fetchImpl('https://api.openai.com/v1/responses', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${openAiApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: shoppingListModel,
              reasoning: {
                effort: 'minimal',
              },
              max_output_tokens: 500,
              input:
                `Return JSON only with shape {"items":[{"name":string,"quantityLabel":string}]}. example: {"items":[{"name":"rice","quantityLabel":"2 cups"}]}. ` +
                `You are generating a grocery shopping list, not a dish list. ` +
                `Infer common ingredients conservatively, consolidate duplicates (no two "rice" in the same list), and keep quantities approximate. ` +
                `"quantityLabel" should be a short, human-readable label for the quantity, e.g. "2 cups", "1 lb", "2 tablespoons", "1 gm", "1 kg", "1/2 cup", ` +
                `Avoid brand names and commentary. Kitchen: ${kitchenName}. ` +
                `Ordered dishes for the day: ${orderedDishesText}.`,
              text: {
                format: {
                  type: 'json_object',
                },
              },
            }),
            signal:
              typeof AbortSignal !== 'undefined' && AbortSignal.timeout
                ? AbortSignal.timeout(shoppingListTimeoutMs)
                : undefined,
          });

          if (!response.ok) {
            throw new Error(`OpenAI request failed with status ${response.status}`);
          }

          const payload = await response.json();
          const jsonText = extractJsonText(payload);

          if (!jsonText) {
            throw new Error('OpenAI response did not include structured shopping list output');
          }

          const parsed = JSON.parse(jsonText);
          if (!Array.isArray(parsed?.items)) {
            throw new Error('OpenAI shopping list output was invalid');
          }

          return parsed.items
            .filter((item) => typeof item?.name === 'string' && typeof item?.quantityLabel === 'string')
            .map((item) => ({
              name: item.name.trim(),
              quantityLabel: item.quantityLabel.trim(),
            }));
        })(),
        shoppingListTimeoutMs
      );
    } catch (error) {
      throw createHttpError(424, 'AI shopping list generation failed');
    }
  };
}

module.exports = {
  createShoppingListSuggester,
};
