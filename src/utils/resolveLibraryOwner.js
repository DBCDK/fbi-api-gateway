/**
 * Resolve an identifier from holdings-service as either an agency or a branch.
 *
 * Agency takes precedence because an agency id may also be the id of its main
 * branch. If no agency matches, the identifier is looked up as a branch id.
 */
export async function resolveLibraryOwner(id, context) {
  if (!id) {
    return { agency: null, branch: null };
  }

  const library = context.datasources.getLoader("library");
  const agency = await library.load({
    agencyid: id,
    limit: 50,
  });

  if (agency?.hitcount) {
    return { agency, branch: null };
  }

  const branch = await library.load({
    branchId: id,
    limit: 1,
  });

  return {
    agency: null,
    branch: branch?.result?.[0] || null,
  };
}
