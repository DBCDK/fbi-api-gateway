import { resolveAccess } from "../utils/access";
import { isTypeRequested } from "../utils/graphQLQueryTools";

export const typeDef = `
enum AccessTypeCodeEnum {
  PHYSICAL
  ONLINE
  UNKNOWN
}
enum AccessUrlTypeEnum {
  IMAGE
  OTHER
  RESOURCE
  SAMPLE
  TABLE_OF_CONTENTS
  THUMBNAIL
}

enum LinkStatusEnum {
  BROKEN
  GONE
  INVALID
  OK
}

type AccessType {
  display: String!
  code: AccessTypeCodeEnum!
}
type Ereol {
  """
  The origin, e.g. "Ereolen" or "Ereolen Go"
  """
  origin: String!

      """
  The url where manifestation is located
  """
  url: String!

  """
  Is this a manifestation that always can be loaned on ereolen.dk even if you've run out of loans this month
  """
  canAlwaysBeLoaned: Boolean!

  """
  Notes for the resource
  """
  note: String
}
type AccessUrl {
  """
  The origin, e.g. "DBC Webarkiv"
  """
  origin: String!
  
  """
  Description/type of URL
  """
  urlText: String

  """
  The url where manifestation is located
  """
  url: String!

  """
  Proxy/login url for the resource when relevant.
  """
  proxyUrl: String
  
  """
  Notes for the resource
  """
  note: String
  
  """
  If the resource requires login
  """
  loginRequired: Boolean!

  """
  The type of content that can be found at this URL
  """
  type: AccessUrlTypeEnum
  
  """
  Status from linkcheck
  """
  status: LinkStatusEnum!
}
type InterLibraryLoan {
  """
  Is true when manifestation can be borrowed via ill
  """
  loanIsPossible: Boolean!
  """
  Is newly added - nice to know if there are no localizations
  """
  accessNew: Boolean!  
}
type InfomediaService {
  """
  Infomedia ID which can be used to fetch article through Infomedia Service
  """
  id: String!
}
type RetrieverService {
  """
  Retriever document ID which can be used to fetch article through Retriever Service
  """
  id: String!
}
type DigitalArticleService {
  """
  Issn which can be used to order article through Digital Article Service
  """
  issn: String!
}

type Publizon {
  """
  URL to the material on the public library's website, built from the agency's lookupUrl and the manifestation workId. Defaults to the logged-in user's municipality agency.
  """
  agencyUrl(agencyId: String): String

  """
  URL of the sample provided by Publizon (Pubhub), typically a preview
  of the e-book or audiobook content.
  """
  sample: String!

  """
  The file format of the Publizon resource (e.g., "epub", "mp3").
  """
  format: String

  """
  The file size of the resource in bytes, if available.
  """
  fileSizeInBytes: Int

  """
  The total duration of the resource in seconds, if available.
  """
  durationInSeconds: Int
}

union AccessUnion = AccessUrl | Ereol | InterLibraryLoan | InfomediaService | DigitalArticleService | Publizon | RetrieverService
`;

export const resolvers = {
  Manifestation: {
    async access(parent, args, context, info) {
      const includeInfomediaAccess = isTypeRequested(info, "InfomediaService");
      return resolveAccess(parent, context, { includeInfomediaAccess });
    },
  },

  Publizon: {
    async agencyUrl(parent, args, context, info) {
      const agencyId = args.agencyId || context?.user?.municipalityAgencyId;
      const id = parent?.workId;

      if (!agencyId) {
        return null;
      }

      const branch = (
        await context.datasources
          .getLoader("library")
          .load({ branchId: agencyId })
      )?.result?.[0];

      const url = branch?.lookupUrl?.replace("work-of:870970-basis:", "");

      if (!url || !url?.endsWith("/work/")) {
        return null;
      }

      return url + id;
    },
    async sample(parent, args, context, info) {
      const sample = await context.datasources
        .getLoader("wedobooksSamples")
        .load({ isbn: parent?.isbn });

      console.log("sample", sample);

      // Preserve the signed URL exactly as returned by the adapter.
      return sample?.sample_url || "";
    },

    async format(parent, args, context, info) {
      const sample = await context.datasources
        .getLoader("wedobooksSamples")
        .load({ isbn: parent?.isbn });

      return sample?.format ?? null;
    },

    fileSizeInBytes() {
      return null;
    },

    durationInSeconds() {
      return null;
    },
  },
};
