import { parseGraphqlQuery } from "../parseGraphqlQuery";

describe("parseGraphqlQuery", () => {
  test("parses a query into an AST", () => {
    const document = parseGraphqlQuery("{ work { workId } }");

    expect(document.kind).toBe("Document");
    expect(document.definitions).toHaveLength(1);
  });

  test("returns the same AST for the same query string", () => {
    const query = "query CacheHit { work { workId } }";

    const first = parseGraphqlQuery(query);
    const second = parseGraphqlQuery(query);

    expect(second).toBe(first);
  });

  test("throws on invalid GraphQL and does not cache the failure", () => {
    const query = "query {";

    expect(() => parseGraphqlQuery(query)).toThrow();
    expect(() => parseGraphqlQuery(query)).toThrow();
  });

  test("keeps a recently used query and evicts the least recently used", () => {
    const keptQuery = "query LruKeep { work { workId } }";
    const evictedQuery = "query LruEvict { work { workId } }";
    const keptDocument = parseGraphqlQuery(keptQuery);
    const evictedDocument = parseGraphqlQuery(evictedQuery);

    parseGraphqlQuery(keptQuery);

    for (let i = 0; i < 999; i++) {
      parseGraphqlQuery(`query LruFill${i} { work { workId } }`);
    }

    expect(parseGraphqlQuery(keptQuery)).toBe(keptDocument);
    expect(parseGraphqlQuery(evictedQuery)).not.toBe(evictedDocument);
  });
});
