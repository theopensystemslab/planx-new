# How to setup custom domains

## Context 🖼️

Teams can access PlanX via a custom subdomain on their own domain (e.g. `https://planningservices.medway.gov.uk/`).

Custom domains are served by a single **shared CloudFront distribution** ("shared CDN") backed by a single **DNS-validated ACM certificate** ("shared cert") that we provision. 

Because the shared cert is DNS-validated and managed by AWS, **it auto-renews** - there is no manual renewal (see [Appendix A](#appendix-a-automatic-certificate-renewal)). All a council's IT team ever has to do is add **two DNS records**, which they can add at the same time.

Related links:

- Public-facing [onboarding doc for councils](https://opensystemslab.notion.site/9-Set-up-custom-subdomains-3000ef5212cc43a5a88f46563142f82a) — an abbreviated explanation from their perspective.
- Internal [PlanX CRM on Notion](https://www.notion.so/opensystemslab/Plan-CRM-27c35d469ad1806c8f4dd95067ccf4ff) — tracks the `Auto-SSL` status per council.

> We assume a 1-to-1 relationship between councils and custom domains, and sometimes use the terms interchangeably. We also use "CDN" and "[CloudFront] distribution" interchangeably.

## The lifecycle 🔄

Every custom domain is defined in [`infrastructure/common/customDomains.ts`](../../infrastructure/common/customDomains.ts) - the single source of truth - with a `cloudFrontState` describing where it is in its lifecycle. 

```mermaid
graph
    Start((Start)) -->|New council| VO[validation-only]

    VO -->|Process A: Onboard| SF[shared-final]

    SF --> Done((Done))
```

### What each state actually means for the infrastructure

The state controls which certs and distributions each domain is wired into. The helpers in [`customDomains.ts`](../../infrastructure/common/customDomains.ts) (`getPendingDomains`, `getValidatedDomains`) turn the state into infra, so this table is the mental model to hold:

| State                    |       On **mining** cert?        | On **shared** cert? |    Alias on shared CDN?    | Live traffic served by               |
| ------------------------ | :------------------------------: | :-----------------: | :------------------------: | ------------------------------------ |
| `validation-only`        | ✅ (surfaces validation records) |          —          |             —              | not live yet                         |
| `shared-final`           |                —                 |         ✅          |             ✅             | shared CDN                           |

The **mining cert** (`sslCert-dns-mining`) is a throwaway cert that exists only to surface DNS validation records for domains that aren't yet on the shared cert. It is never attached to any CDN.

## The two DNS records 🧭

Every council adds two CNAME records. Send them both at once - they're independent, and both must stay in place forever.

| #   | Record         | Example name                              | Example target                          | Purpose                                                   | Live traffic? |
| --- | -------------- | ----------------------------------------- | --------------------------------------- | --------------------------------------------------------- | ------------- |
| 1   | **Validation** | `_abc123.planningservices.council.gov.uk` | `_def456.acm-validations.aws`           | Proves ownership so ACM can issue and auto-renew the cert | ❌ Never      |
| 2   | **Routing**    | `planningservices.council.gov.uk`         | `d1234abcd.cloudfront.net` (shared CDN) | Points live traffic at the CDN                            | ✅ Yes        |

### Verifying the records

Always verify by querying each of the council's authoritative nameservers directly, never a single public resolver like `dig @1.1.1.1`:

- **Nameservers don't always agree.** A council's zone is usually served by several nameservers, and one may be missing a record or still serving an old value (e.g. if it was updated by hand or isn't syncing from the primary NS). A public resolver only shows whichever answer it happened to get, so it can look fine while a share of real users get a broken one - a site that's **intermittently unreachable** (see [Troubleshooting](#site-intermittently-unreachable-after-go-live)).
- **No caching.** Authoritative answers are always fresh, so there's no stale `NXDOMAIN` to wait out after the council adds a record.

Run this for both records:

```sh
ZONE=council.gov.uk
for NAME in planningservices.$ZONE _abc123.planningservices.$ZONE; do
  for ns in $(dig +short NS "$ZONE"); do
    echo "$NAME @ $ns -> $(dig @"$ns" +norec +short "$NAME" CNAME)"
  done
done

# Every nameserver must return the same expected target for each record.
# An empty or different line means that nameserver needs fixing.
```

## Deploy layers & ordering 🚦

| Layer              | How it deploys                                                                       | Notes                                                          |
| ------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| **`certificates`** | Manually — `pulumi up --refresh --stack production` (see `infrastructure/README.md`) | Provisions the mining and shared certs                         |
| **`application`**  | By CI on merge to `main` / on a `production` rollout                                 | Attaches the shared cert to the shared CDN and manages aliases |

**Ordering:** deploy `certificates` **before** `application` - the application layer imports the shared cert ARN via a Pulumi stack reference, so the cert must exist first.

## How to onboard a new council

**Path: `validation-only → shared-final`.** The council has no existing custom domain.

### 1. Add the domain to the source of truth

Pull latest `main`, branch, and add an entry to [`customDomains.ts`](../../infrastructure/common/customDomains.ts):

```ts
{
  name: "a-new-council",              // must match teams.slug in the db
  domain: "planningservices.a-new-council.gov.uk",
  cloudFrontState: "validation-only",
},
```

Set the council's `Auto-SSL` to **In progress** in the [CRM](https://www.notion.so/opensystemslab/Plan-CRM-27c35d469ad1806c8f4dd95067ccf4ff). Commit, and open a PR so the source of truth on `main` stays accurate (get it merged once the entry is stable).

### 2. Deploy `certificates` to mint the validation record

```sh
cd infrastructure/certificates
pulumi up --refresh --stack production
```

This adds the domain to the mining cert as an SAN; ACM generates the CNAME the council must add to prove ownership.

### 3. Send the council both DNS records

Read the validation record:

```sh
pulumi stack output pendingCouncilDnsRecords --stack production --json | grep -i -C 2 "{COUNCIL}"
```

Get the shared CDN domain for the routing record:

```sh
cd ../application
pulumi stack output customDomainsCdnDomainName --stack production   # e.g. d1234abcd.cloudfront.net
```

Send the council both CNAMEs together.

| Type  | Name                                            | Target                        |
| ----- | ----------------------------------------------- | ----------------------------- |
| CNAME | `_abc123.planningservices.a-new-council.gov.uk` | `_def456.acm-validations.aws` |
| CNAME | `planningservices.a-new-council.gov.uk`         | `d1234abcd.cloudfront.net`    |

### 4. Wait for the validation record, then verify it

Wait for the council to confirm. Then verify both records are actually live (don't rely on the ACM console alone - see [Troubleshooting](#troubleshooting)). Councils commonly add one record and forget the other - a missing routing record surfaces later as an SSL error / site-not-loading, so check both now before proceeding, using the [record check](#verifying-the-records).

In the [ACM console](https://us-east-1.console.aws.amazon.com/acm/certificates/list) (region **us-east-1**), the domain on the mining cert should flip from `Pending validation` to `Success`.

> ⏳ Mining certs give up after ~72h of failing to validate and go to `Failed`; a `Failed` cert won't update no matter what the council does. Re-run `certificates` (step 2) to recreate it and restart the clock.
>
> Note: when a cert fails, Pulumi loses track of it, so clean it up manually.

### 5. Advance to `shared-final` and provision the shared cert

Update the entry:

```diff
- cloudFrontState: "validation-only",
+ cloudFrontState: "shared-final",
```

Deploy `certificates` again (as in step 2). This removes the domain from the mining cert and adds it to the shared cert (creating a **new** shared cert; the old one is retained because the shared CDN still relies on it for now).

The `cloudFrontState` values affect provisioning in both the `certificates` and `application` layer. Make the change locally (don't merge yet), deploy `certificates` to provision the new cert, verify it issued correctly (step 6), _then_ merge and deploy application (step 7).

### 6. Verify the new shared cert has issued

```sh
cd infrastructure/certificates
pulumi stack output customDomainsCertArn --stack production   # arn:aws:acm:us-east-1:…/<uuid>
aws acm describe-certificate --region us-east-1 --certificate-arn <arn> \
  --query 'Certificate.{Status:Status,SANs:SubjectAlternativeNames}'
```

Expect `Status: ISSUED` and the new domain present in `SANs`. It will show as **not in use** (not yet attached to a CDN) - that's expected.

> This step **fails to issue** if the council we're onboarding hasn't validated, _or_ if any other council already on the shared CDN has since removed their validation record. If it won't issue, identify the unvalidated domain via the cert's `DomainValidationOptions` and chase that council.

### 7. Deploy `application` to attach the cert

Merge your PR to `main` and roll out to `production`. This attaches the new shared cert to the shared CDN (creating the shared CDN first if it somehow doesn't exist yet). Once the council's routing record (sent in step 3) has propagated, live traffic now flows to the shared CDN.

### 8. Add application-level config

In the same PR or a follow-up:

1. **Frontend route detection** - add the domain to `PREVIEW_ONLY_DOMAINS` in [`apps/editor.planx.uk/src/utils/routeUtils/utils.ts`](../../apps/editor.planx.uk/src/utils/routeUtils/utils.ts).
2. **Error reporting** - add a `case` for the domain in `getEnvForAllowedHosts()` in [`apps/editor.planx.uk/src/airbrake.ts`](../../apps/editor.planx.uk/src/airbrake.ts), mapping to `"production"`.
3. **Database** - set `team.domain` to the domain in the Hasura production console (enables payment links and save-and-return URLs to use the custom domain).

### 9. Clean up & finish

- **Old shared cert** - Delete it manually in the [ACM console](https://us-east-1.console.aws.amazon.com/acm/certificates/list?region=us-east-1) (harmless to leave, but they accumulate). Look for an older cert with the same common name to the newly updated one, it will be missing the newly added domain and will _not_ be 'in use'. 
- **Monitoring** - Clone an existing `custom-domains-production` monitor for this domain (preserves Slack SSL-expiry alerts). Login is in the 1Password 'PlanX' vault.
- **CRM** - add the domain under `Custom Subdomain` and set `Auto-SSL` to **Done**.

## Troubleshooting

### Which distribution currently owns an alias?

```sh
aws cloudfront list-distributions \
  --query "DistributionList.Items[?contains(Aliases.Items, 'planningservices.council.gov.uk')].{Id:Id,Status:Status,Aliases:Aliases.Items}"
```

### `pulumi preview` on `certificates` proposes deletes

If a preview wants to **delete** `sslCert-custom-domains` or `sslCert-dns-mining` (rather than replace/update them), Pulumi thinks the desired domain set is empty or wrong - almost always the **wrong stack** or **wrong AWS credentials**. A correct run _adds_ SANs and _replaces_ certs; the SAN count never shrinks unexpectedly. Stop and check your context.

### `dig` still shows `NXDOMAIN` after the council added the record

This is due to DNS negative-caching. The zone's SOA sets a negative-cache TTL (often 30 min), so a resolver that already saw `NXDOMAIN` keeps serving it. Use the [record check](#verifying-the-records) instead - it queries the council's nameservers directly, so it bypasses caches. If it still shows nothing, the record isn't there yet (or not on every nameserver).

If the validation record name looks wrong, re-pull the expected value with `pulumi stack output pendingCouncilDnsRecords --stack production --json` (the ACM validation name is a stable hash of the domain, so it shouldn't change between cert recreations).

### Site intermittently unreachable after go-live

Symptoms: users report the site "can't be reached" or the DNS doesn't resolve, while it loads fine for you; UptimeRobot report intermittent downtime. Our CDN is serving fine - it's a DNS problem.

Cause: one of the council's authoritative nameservers is serving a missing or stale routing record (e.g. still pointing at a torn-down legacy CDN). Resolvers that happen to ask that nameserver cache the bad answer for the record's TTL, then may pick a healthy nameserver next time - hence the intermittency.

Diagnose with the [record check](#verifying-the-records) - the odd one out is the culprit. 

Fix: send the council's IT team the output, and ask them to correct that nameserver. There's nothing to fix on our side - a deleted CloudFront domain name can't be reclaimed. Outages will clear within one TTL of their fix being applied.

## Appendix A. Automatic certificate renewal

DNS-validated ACM certificates are managed entirely by AWS and **renew automatically** as long as the validation CNAME record remains in the council's DNS. There is no need for any manual intervention once the `shared-final` state has been achieved.

If you must do the latter, you can find the old howto [here](https://github.com/theopensystemslab/planx-new/blob/356d052450ff24485a90df45b2741614418ccc38/doc/how-to/how-to-setup-custom-subdomains.md).

## Appendix B. CloudFront routing

There are some nuances to the way that CloudFront works which are useful to understand when reasoning about it, not all of which are immediately obvious from the [AWS docs](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html):

- Aliases (read: domains) are unique across CloudFront distributions globally. That is, no two distributions can be associated with the same alias. Attempting to do so throws a `CNAMEAlreadyExists` error.
- CloudFront domain names in the same AWS account are essentially interchangeable. They act as 'gateways' to the CloudFront network, but the request is handled based on the given `Host`, rather than the specific domain the request is made to.

Some corollaries relevant to our scenario follow:

- We have to move our custom domain manually between two already existing CloudFront distributions, rather than adding the alias to the shared CDN while it's still on the legacy CDN. That is, if we are creating the shared CDN for the first time, we have to spin it up as 'empty' first, rather than provisioning it immediately with the alias.
- While both CDNs are up, the council's DNS `CNAME` record can point at _either_ of them, as long as both are attached to a certificate which includes the custom domain in question. CloudFront will serve the request regardless. That is, once the correct certs are in place, the order in which the alias is moved and the DNS record is replaced is unimportant!
