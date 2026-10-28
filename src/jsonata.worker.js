import jsonata from "jsonata";

self.onmessage = async (e) => {
  const { jsonString, expression, requestId } = e.data;
  try {
    const data = JSON.parse(jsonString);
    const query = jsonata(expression);
    const result = await query.evaluate(data);
    self.postMessage({
      requestId,
      success: true,
      result: JSON.stringify(result, null, 2) ?? "undefined",
    });
  } catch (err) {
    self.postMessage({
      requestId,
      success: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
