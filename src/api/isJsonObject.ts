// Every route answers with a JSON object. Axios gives a body that is not JSON, such as a web page, as text.
export const isJsonObject = (body: unknown) =>
  typeof body === 'object' && body !== null && !Array.isArray(body);
