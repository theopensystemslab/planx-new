import type { CustomDomain } from "./types";

// source of truth for custom domains, provisioned across the certificates and application layers
export const getCustomDomains = (env: string): CustomDomain[] =>
  env === "production"
    ? [
        {
          name: "buckinghamshire",
          domain: "planningservices.buckinghamshire.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "southwark",
          domain: "planningservices.southwark.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "lambeth",
          domain: "planningservices.lambeth.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "doncaster",
          domain: "planningservices.doncaster.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "medway",
          domain: "planningservices.medway.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "stalbans",
          domain: "planningservices.stalbans.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "camden",
          domain: "planningservices.camden.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "barnet",
          domain: "planningservices.barnet.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "tewkesbury",
          domain: "planningservices.tewkesbury.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "westberks",
          domain: "planningservices.westberks.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "gateshead",
          domain: "planningservices.gateshead.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "gloucester",
          domain: "planningservices.gloucester.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "epsom-and-ewell",
          domain: "planningservices.epsom-ewell.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "newcastle",
          domain: "planningservices.newcastle.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "barking-and-dagenham",
          domain: "planningservices.lbbd.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "south-gloucestershire",
          domain: "planningservices.southglos.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "birmingham",
          domain: "planningservices.birmingham.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "horsham",
          domain: "planningservices.horsham.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "canterbury",
          domain: "planningservices.canterbury.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "northumberland",
          domain: "planningservices.northumberland.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "coventry",
          domain: "planningservices.coventry.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "stockport-metropolitan",
          domain: "planningservices.stockport.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "east-riding-of-yorkshire",
          domain: "planningservices.eastriding.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "south-staffordshire",
          domain: "planningservices.sstaffs.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "kingston",
          domain: "planningservices.kingston.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "stoke",
          domain: "planningservices.stoke.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "greater-cambridge-shared-planning",
          domain: "planningservices.greatercambridgeplanning.org",
          cloudFrontState: "shared-final",
        },
        {
          name: "maidstone",
          domain: "planningservices.maidstone.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "adur-worthing",
          domain: "planx.adur-worthing.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "swale",
          domain: "planningservices.swale.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "north-tyneside",
          domain: "planningservices.northtyneside.gov.uk",
          cloudFrontState: "shared-final",
        },
        {
          name: "kensington-and-chelsea",
          domain: "findoutplanning.rbkc.gov.uk",
          cloudFrontState: "validation-only",
        },
        {
          name: "liverpool",
          domain: "planningservices.liverpool.gov.uk",
          cloudFrontState: "validation-only",
        },
        {
          name: "brent",
          domain: "planningservices.brent.gov.uk",
          cloudFrontState: "validation-only",
        },
      ]
    : [
        // we keep one custom domain on staging to function as a canary (monitored by UptimeRobot)
        {
          name: "test-new",
          domain: "planningservices.planx.in",
          cloudFrontState: "shared-final",
        },
      ];

// get domains for which we maintain a dedicated per-domain CloudFront distribution + imported cert
export const getLegacyDomains = (customDomains: CustomDomain[]) =>
  customDomains.filter((cd) =>
    ["legacy-with-validation", "cutover-ongoing"].includes(cd.cloudFrontState),
  );

// get domains to be added to 'mining' cert (which surfaces DNS validation records to send to council)
export const getPendingDomains = (customDomains: CustomDomain[]) =>
  customDomains.filter((cd) =>
    ["validation-only", "legacy-with-validation"].includes(cd.cloudFrontState),
  );

// get domains ready for DNS validation, for which we maintain a shared CDN + in-house cert
export const getValidatedDomains = (customDomains: CustomDomain[]) =>
  customDomains.filter((cd) =>
    ["cutover-ongoing", "shared-final"].includes(cd.cloudFrontState),
  );
