import config from "../../config";

const { url, ttl, prefix, teamLabel } = config.datasources.wedobooks;

export async function load({ isbn }, context) {
  if (!isbn) return null;

  let end = url.length;
  while (end > 0 && url[end - 1] === "/") end--;

  const res = await context.fetch(
    `${url.slice(0, end)}/v1/samples/${encodeURIComponent(isbn)}`,
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${context.accessToken}`,
      },
      allowedErrorStatusCodes: [404],
    }
  );

  return res.status === 200 ? res.body : null;
}

export const options = {
  redis: {
    prefix,
    ttl,
  },
};

export { teamLabel };
