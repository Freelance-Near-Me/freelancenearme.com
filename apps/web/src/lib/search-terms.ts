export function searchTerms(input: unknown) {
  if (typeof input !== "string") return [];
  return [...new Set(input.trim().slice(0,100).split(/\s+/)
    .filter(word => word && !/^(in|near|for|the)$/i.test(word))
    .map(word => word.replace(/[\\%_]/g, "\\$&")))].slice(0,8);
}
