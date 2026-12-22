import { parse } from "graphql";

const MAX_CACHE_SIZE = 1000;
const cache = new Map();

/**
 * Parse a GraphQL query string into an AST.
 * Results are cached in a simple in-memory LRU keyed by the query string.
 *
 * @param {string} query
 * @returns {import("graphql").DocumentNode}
 */
export function parseGraphqlQuery(query) {
  const cached = cache.get(query);
  if (cached) {
    // Map keeps insertion order. Delete + set moves the query to the end,
    // so it counts as most recently used. The oldest entry stays first.
    cache.delete(query);
    cache.set(query, cached);
    return cached;
  }

  const document = parse(query);
  cache.set(query, document);

  if (cache.size > MAX_CACHE_SIZE) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }

  return document;
}
