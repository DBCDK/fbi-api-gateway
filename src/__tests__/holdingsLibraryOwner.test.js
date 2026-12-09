import { resolveLibraryOwner } from "../utils/resolveLibraryOwner";

function createContext(load) {
  return {
    datasources: {
      getLoader: jest.fn(() => ({ load })),
    },
  };
}

test("resolves an agency before trying the same id as a branch", async () => {
  const agency = { hitcount: 2, result: [{ agencyId: "800010" }] };
  const load = jest.fn().mockResolvedValue(agency);

  await expect(
    resolveLibraryOwner("800010", createContext(load))
  ).resolves.toEqual({
    agency,
    branch: null,
  });
  expect(load).toHaveBeenCalledTimes(1);
  expect(load).toHaveBeenCalledWith({ agencyid: "800010", limit: 50 });
});

test("resolves a branch when no agency has the id", async () => {
  const branch = { branchId: "800015", agencyId: "800010" };
  const load = jest
    .fn()
    .mockResolvedValueOnce({ hitcount: 0, result: [] })
    .mockResolvedValueOnce({ hitcount: 1, result: [branch] });

  await expect(
    resolveLibraryOwner("800015", createContext(load))
  ).resolves.toEqual({
    agency: null,
    branch,
  });
  expect(load).toHaveBeenNthCalledWith(1, {
    agencyid: "800015",
    limit: 50,
  });
  expect(load).toHaveBeenNthCalledWith(2, {
    branchId: "800015",
    limit: 1,
  });
});

test("returns null for both fields when the id is unknown", async () => {
  const load = jest
    .fn()
    .mockResolvedValueOnce({ hitcount: 0, result: [] })
    .mockResolvedValueOnce({ hitcount: 0, result: [] });

  await expect(
    resolveLibraryOwner("unknown", createContext(load))
  ).resolves.toEqual({
    agency: null,
    branch: null,
  });
});
