import DataLoader from "dataloader";
import { load } from "../wedobooksSamples.datasource";
import { resolvers } from "../../../schema/access";

jest.mock("../../../utils/access", () => ({ resolveAccess: jest.fn() }));

jest.mock("../../../config", () => ({
  __esModule: true,
  default: {
    ...jest.requireActual("../../../config").default,
    datasources: {
      ...jest.requireActual("../../../config").default.datasources,
      wedobooks: { url: "https://adapter.example/", ttl: 5, prefix: "samples" },
    },
  },
}));

const isbn = "9788711623671";

function createContext(status, body) {
  const context = {
    accessToken: "test-token",
    fetch: jest.fn().mockResolvedValue({ status, body }),
  };
  const loader = new DataLoader(
    (keys) => Promise.all(keys.map((key) => load(key, context))),
    { cacheKeyFn: JSON.stringify }
  );
  context.datasources = {
    getLoader: jest.fn(() => loader),
  };
  return context;
}

test("shares the sample request and preserves signed URLs and API format", async () => {
  const sampleUrl =
    "https://samples.qa.example/download.bin?signature=a%2Bb%2Fc&expires=123";
  const context = createContext(200, {
    material_id: isbn,
    sample_url: sampleUrl,
    format: "epub",
  });

  expect(
    await Promise.all([
      resolvers.Publizon.sample({ isbn }, {}, context),
      resolvers.Publizon.format({ isbn }, {}, context),
    ])
  ).toEqual([sampleUrl, "epub"]);
  expect(context.datasources.getLoader).toHaveBeenCalledWith(
    "wedobooksSamples"
  );
  expect(context.fetch).toHaveBeenCalledTimes(1);
  expect(context.fetch).toHaveBeenCalledWith(
    `https://adapter.example/v1/samples/${isbn}`,
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test-token",
      },
      allowedErrorStatusCodes: [404],
    }
  );
});

test("returns the existing empty sample fallback when the sample is missing", async () => {
  const context = createContext(404, { message: "Sample not available" });

  expect(await resolvers.Publizon.sample({ isbn }, {}, context)).toBe("");
  expect(await resolvers.Publizon.format({ isbn }, {}, context)).toBeNull();
});

test("returns null metadata without fetching product details", () => {
  const context = createContext(200, {});

  expect(resolvers.Publizon.fileSizeInBytes({ isbn }, {}, context)).toBeNull();
  expect(
    resolvers.Publizon.durationInSeconds({ isbn }, {}, context)
  ).toBeNull();
  expect(context.datasources.getLoader).not.toHaveBeenCalled();
  expect(context.fetch).not.toHaveBeenCalled();
});

test("does not request a sample without an ISBN", async () => {
  const context = createContext(200, {});

  expect(await load({}, context)).toBeNull();
  expect(context.fetch).not.toHaveBeenCalled();
});
